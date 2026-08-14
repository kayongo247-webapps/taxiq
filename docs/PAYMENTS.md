# Payments — provider decision and integration contract

Date: 2026-08-05 · Phase 7 · Status: **decision final; two commercial terms
unverified and flagged below**

Read `CLAUDE.md` first — it holds the money rules this document is constrained
by (integer RWF only; pack prices 1,000 / 2,000 / 2,500 / 3,000; payment state
comes from the provider webhook only, and webhooks must be idempotent).

---

## 0. What I could and could not verify

Same convention as `ARCHITECTURE.md`: I separate what a vendor's documentation
*states* from what I inferred. Two of the four comparison axes the brief asked
for — settlement and fees — are **not publicly documented by the provider I am
recommending**, and I am not going to invent numbers for them.

| Axis | Paypack | Flutterwave | K-Pay |
|---|---|---|---|
| Webhook signature | **VERIFIED** — documented algorithm | **VERIFIED** — documented header | **UNVERIFIED** — not public |
| Sandbox | **VERIFIED** — documented modes | **VERIFIED** — test keys | **UNVERIFIED** |
| Settlement timing | **UNVERIFIED** — not published | **VERIFIED** — 24h local | **UNVERIFIED** |
| Fee schedule | **PARTIAL** — per-txn `fee` returned, schedule unpublished | **PARTIAL** — `app_fee` in payload, RWF schedule unpublished | **UNVERIFIED** |
| Onboarding | Self-service | Self-service | **Requires a sales conversation** |

---

## 1. Comparison

### Settlement

- **Flutterwave** is the only one that publishes a figure: local settlements
  within 24 hours. That is a genuine advantage and the strongest single argument
  in its favour.
- **Paypack** does not publish settlement timing. It returns a `fee` on each
  transaction lookup, so the economics are knowable *per transaction at runtime*
  but not plannable in advance.
- **K-Pay** publishes neither, and requires contacting them for credentials
  before you can read anything technical.

### Webhook reliability

This is where the providers genuinely differ, and it decided the choice.

**Paypack** signs each callback with `x-paypack-signature`: a base64-encoded
HMAC-SHA256 digest **of the raw request body**, keyed by the webhook secret.
That binds the signature to the specific payload.

**Flutterwave** uses a `verif-hash` header compared against a secret hash
configured in the dashboard. That is a **static shared secret echoed in a
header** — it authenticates *the sender*, but it does not bind to the payload.
Consequences that matter for a payments endpoint:

- it cannot detect a tampered body, because the header value is identical for
  every request regardless of content;
- it is trivially replayable by anyone who has ever observed one valid request;
- requirement (h) asks me to prove a *tampered signature* is rejected. Under a
  static-secret scheme, "tampered body + correct static header" passes signature
  verification and has to be caught by amount-checking alone. Under a
  per-payload HMAC it fails at the signature layer, which is where it should
  fail.

Neither provider documents **retry behaviour on delivery failure**. I treat
that as "no retries guaranteed" and design accordingly — see §3.

### Sandbox quality

- **Paypack** has explicit `Development` and `Production` webhook modes, with an
  `X-Webhook-Mode` request header, and the mode must match between the API
  request and the dashboard configuration for a callback to fire. That is a
  clean, documented separation.
- **Flutterwave** has test keys and a documented test flow.
- **K-Pay** — cannot evaluate without credentials.

### Fees

Nobody publishes an RWF schedule. Paypack returns a `fee` field per
transaction; Flutterwave returns `app_fee` in the webhook payload. Both are
therefore auditable after the fact. **This is a commercial question to settle
before launch, not a technical one, and it is not resolved by this document.**

---

## 2. Decision: **Paypack**

Behind a swappable interface (`lib/payments/provider.ts`), so this is reversible.

Reasons, strongest first:

1. **Per-payload HMAC webhook signatures.** For a money endpoint, a signature
   bound to the body is materially stronger than a static shared secret. See
   above.
2. **Rwanda-native and RWF-native.** Our money rule is integer RWF everywhere.
   A pan-African processor that natively thinks in multiple currencies invites
   conversion and float bugs at exactly the boundary where we least want them.
   Paypack transacts in RWF as its base case.
3. **A native `Idempotency-Key` request header** (max length 32), which the
   idempotency requirement in (c) can use directly rather than emulate.
4. **Documented sandbox modes**, which requirement (h) needs.
5. **Self-service onboarding.** K-Pay requires a sales conversation before you
   can even read the API surface, which blocks development today.

### The honest case against this choice

- **Settlement timing is unpublished**, while Flutterwave commits to 24h. If
  cash-flow timing turns out to matter more than webhook cryptography, that
  argument flips the decision. Confirm before launch.
- **Fee schedule is unpublished.** Same.
- **Concentration risk.** Paypack is a much smaller company than Flutterwave.
  This is precisely why the provider interface exists and why no Paypack type
  leaks past `lib/payments/providers/`.
- **Undocumented retry behaviour** means the webhook cannot be the only path to
  settlement. Handled in §3, but it is extra machinery Flutterwave might not
  have needed.

**Verdict: Paypack, at moderate confidence, on security and locality — with
settlement and fees as open commercial items that could legitimately reverse
it.** The interface makes reversal a day of work, not a rewrite.

---

## 3. Integration contract (as documented by Paypack, 2026-08-05)

| Concern | Contract |
|---|---|
| Auth | `POST {BASE}/auth/agents/authorize` with `{client_id, client_secret}` → `{access, refresh, expires}`. Access token ~15 min. |
| Refresh | `GET {BASE}/auth/agents/refresh/{refresh_token}` |
| Charge | `POST {BASE}/transactions/cashin` with `{amount, number}` → `{ref, status:"pending", kind:"CASHIN", amount, created_at}` |
| Status | `GET {BASE}/transactions/find/{ref}` → adds `client`, `fee`, `merchant`, `timestamp` |
| Headers | `Authorization: Bearer <access>`, `Content-Type`, `Accept`; optional `Idempotency-Key` (≤32 chars), `X-Webhook-Mode` |
| Webhook event | `kind: "transaction:processed"`, `{event_id, created_at, data:{ref, kind, fee, merchant, client, amount, provider, status:"successful\|failed", created_at, processed_at}}` |
| Webhook signature | `x-paypack-signature` = base64(HMAC-SHA256(rawBody, webhookSecret)) |
| Webhook modes | `Development` / `Production`, must match the request's `X-Webhook-Mode` |

### Two consequences of this contract that shaped the design

**(a) `cashin` accepts no metadata field.** There is nowhere to attach our own
payment id to the provider request. The *only* join key between our pending row
and the provider's callback is the `ref` that `cashin` returns. So there is a
window between "cashin returned a ref" and "we committed that ref" during which
a callback can arrive for a `ref` we do not yet recognise.

Therefore the webhook handler **always** persists the raw event (keyed by the
unique `event_id`) and returns 200, even when it cannot match a payment row.
Matching then happens either in the handler (row already present) or later,
during a status poll, which sweeps unmatched events for that `ref`. The system
is correct under any arrival order — see the state machine in
`taxiq/src/lib/payments/payments.ts`.

**(b) Retry behaviour is undocumented, so the webhook cannot be load-bearing
alone.** If a callback lands mid-redeploy there is no process listening, and we
cannot assume redelivery. The status-poll path therefore independently calls
`GET /transactions/find/{ref}` and can settle a payment having never seen a
webhook at all. The webhook is the *fast* path; the poll is the *authoritative
safety net*. This is what makes the "payment succeeds during a deploy" case in
(h) survivable.

Neither of these is a Paypack defect — a metadata field and documented retries
would each have removed one piece of machinery, and are worth asking them for.

---

## 4. Required environment variables

Documented in `.env.example`. Secrets live only in hPanel env vars.

| Variable | Purpose |
|---|---|
| `TAXIQ_PAYMENTS_MODE` | `sandbox` \| `live`. `sandbox` selects the in-process fake provider; no network, no money. Defaults to `sandbox` — fail closed. |
| `PAYPACK_BASE_URL` | API base, e.g. `https://payments.paypack.rw/api` |
| `PAYPACK_CLIENT_ID` | Application client id |
| `PAYPACK_CLIENT_SECRET` | Application client secret. Shown once by Paypack at creation. |
| `PAYPACK_WEBHOOK_SECRET` | HMAC key for `x-paypack-signature` verification |
| `PAYPACK_WEBHOOK_MODE` | `Development` \| `Production`; must match the dashboard |

`TAXIQ_PAYMENTS_MODE` defaulting to `sandbox` is deliberate. A missing or
fat-fingered value must never silently start charging real phones.

---

## 5. Money invariants this integration must not break

1. **Integer RWF only.** `amount_rwf INT UNSIGNED` in the schema; no float
   arithmetic anywhere on a money path. Paypack's `amount` is validated as an
   integer on arrival and compared with `===`.
2. **Never trust a client-declared amount.** The amount is read from the
   `tools` table server-side at initiation, stored on the pending row, and the
   webhook's `data.amount` is compared against that stored value. A mismatch
   fails the payment closed and does not grant entitlement.
3. **Never trust a client "paid" flag.** Entitlement is derived only from
   `tool_entitlements` / `subscriptions`, written only by the webhook or poll
   settlement path, inside a transaction.
4. **Every money mutation inside a transaction.** Payment status transition,
   entitlement grant, invoice write, and document row all commit together or
   not at all.
5. **Idempotent by construction.** `payment_events` has
   `UNIQUE (provider, provider_event_id)`; `payments` has
   `UNIQUE (provider, provider_ref)`. A duplicate callback hits a unique
   violation, is recognised as already-processed, and returns 200 having
   changed nothing.

---

## Sources

- [Paypack — Authentication](https://docs.paypack.rw/quickstart/authentication)
- [Paypack — API reference](https://docs.paypack.rw/quickstart/api-reference)
- [Paypack — Webhooks](https://docs.paypack.rw/quickstart/webhooks)
- [Paypack — Getting started](https://docs.paypack.rw/overview/getting-started)
- [Flutterwave — Mobile money (Rwanda)](https://developer.flutterwave.com/v3.0/docs/rwanda)
- [Flutterwave — Pay with mobile money](https://flutterwave.com/rw/support/payment-methods/pay-with-mobile-money)
- [K-Pay — API documentation](https://kpay.rw/docs/)
- [K-Pay — Developer portal](https://developers.kpay.africa/)
