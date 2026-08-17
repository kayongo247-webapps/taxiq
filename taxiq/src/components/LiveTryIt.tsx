'use client';
import React, { useMemo, useState } from 'react';
import { BeakerIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { useRateSet } from '@/lib/rates/useRateSet';
import {
  computePAYE,
  computeVAT,
  computeCIT,
  rateStamp,
  formatRate,
  type VatDirection,
  type CitRegime,
} from '@/lib/rates';

/**
 * The interactive half of a tutorial's "Example Scenarios" tab.
 *
 * The static scenarios below this panel are frozen input→output tables you read.
 * This one you OPERATE: change the number, watch the same tested engine the real
 * calculator uses (lib/rates) recompute live. It is deliberately the SAME
 * functions — computePAYE / computeVAT / computeCIT — so a learner sees the
 * exact figures the tool would produce, band by band, not a simplified mock.
 *
 * Rates come from useRateSet(), so the stamp under each result is honest about
 * whether the figures are the live API set or the bundled fallback.
 */

/** What a tutorial declares to embed a live calculator. Discriminated by kind. */
export type InteractiveTryIt =
  | { kind: 'paye'; initialGross: number }
  | { kind: 'vat'; initialAmount: number; initialDirection: VatDirection }
  | { kind: 'cit'; initialProfit: number; initialRegime: CitRegime };

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const parseAmount = (raw: string) => Math.max(0, parseFloat(raw.replace(/,/g, '')) || 0);

const CIT_REGIME_LABELS: Record<CitRegime, string> = {
  standard: 'Standard company (28%)',
  sme: 'Small business (SME rate)',
  newly_listed_40: 'Newly listed — ≥40% public',
  newly_listed_30: 'Newly listed — ≥30% public',
  microfinance: 'Microfinance institution',
  sez: 'Special Economic Zone',
};

/** A labelled output figure. `highlight` styles the headline result. */
function Figure({
  label,
  value,
  highlight = false,
  muted = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        highlight ? 'bg-primary/8 rounded-lg px-3 py-2' : 'px-1'
      }`}
    >
      <span
        className={`text-xs ${highlight ? 'text-foreground font-medium' : 'text-muted-foreground'}`}
      >
        {label}
      </span>
      <span
        className={`font-mono tabular-nums font-bold ${
          highlight
            ? 'text-primary text-base'
            : muted
              ? 'text-muted-foreground text-sm'
              : 'text-foreground text-sm'
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export default function LiveTryIt({ spec }: { spec: InteractiveTryIt }) {
  const { rateSet, source } = useRateSet('RW');

  // Money input as a raw string; the engine gets a parsed integer.
  const [amount, setAmount] = useState(
    String(
      spec.kind === 'paye'
        ? spec.initialGross
        : spec.kind === 'vat'
          ? spec.initialAmount
          : spec.initialProfit
    )
  );
  const [vatDirection, setVatDirection] = useState<VatDirection>(
    spec.kind === 'vat' ? spec.initialDirection : 'exclusive'
  );
  const [citRegime, setCitRegime] = useState<CitRegime>(
    spec.kind === 'cit' ? spec.initialRegime : 'standard'
  );

  const n = parseAmount(amount);

  const reset = () => {
    setAmount(
      String(
        spec.kind === 'paye'
          ? spec.initialGross
          : spec.kind === 'vat'
            ? spec.initialAmount
            : spec.initialProfit
      )
    );
    if (spec.kind === 'vat') setVatDirection(spec.initialDirection);
    if (spec.kind === 'cit') setCitRegime(spec.initialRegime);
  };

  // computeCIT can throw when a regime's rate is not in the set; guard it so a
  // concessionary rate the fallback lacks shows a message, not a broken panel.
  const cit = useMemo(() => {
    if (spec.kind !== 'cit') return null;
    try {
      return { result: computeCIT(n, citRegime, rateSet), error: null as string | null };
    } catch {
      return { result: null, error: 'That rate is not available in the current rate set.' };
    }
  }, [spec.kind, n, citRegime, rateSet]);

  const paye = useMemo(
    () => (spec.kind === 'paye' ? computePAYE(n, rateSet) : null),
    [spec.kind, n, rateSet]
  );
  const vat = useMemo(
    () => (spec.kind === 'vat' ? computeVAT(n, vatDirection, rateSet) : null),
    [spec.kind, n, vatDirection, rateSet]
  );

  const inputLabel =
    spec.kind === 'paye'
      ? 'Gross monthly salary'
      : spec.kind === 'vat'
        ? vatDirection === 'exclusive'
          ? 'Amount before VAT'
          : 'Amount including VAT'
        : 'Annual taxable profit';

  return (
    <div className="bg-gradient-to-b from-primary/[0.04] to-transparent border border-primary/20 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary/12 flex items-center justify-center">
            <BeakerIcon className="w-4 h-4 text-primary" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-display font-bold text-foreground leading-none">
              Try it yourself
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Change the number — this runs the real calculator.
            </p>
          </div>
        </div>
        <button
          onClick={reset}
          className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowPathIcon className="w-3.5 h-3.5" aria-hidden="true" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* ── Inputs ────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          <div>
            <label
              htmlFor="tryit-amount"
              className="block text-xs font-medium text-muted-foreground mb-1.5"
            >
              {inputLabel}
            </label>
            <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2.5 focus-within:border-primary transition-colors">
              <span className="text-xs font-mono text-muted-foreground">RWF</span>
              <input
                id="tryit-amount"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1 bg-transparent outline-none font-mono tabular-nums text-sm text-foreground w-full"
                aria-label={inputLabel}
              />
            </div>
          </div>

          {spec.kind === 'vat' && (
            <div className="flex gap-2">
              {(['exclusive', 'inclusive'] as VatDirection[]).map((d) => (
                <button
                  key={d}
                  onClick={() => setVatDirection(d)}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    vatDirection === d
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {d === 'exclusive' ? 'Add VAT' : 'Extract VAT'}
                </button>
              ))}
            </div>
          )}

          {spec.kind === 'cit' && (
            <div>
              <label
                htmlFor="tryit-regime"
                className="block text-xs font-medium text-muted-foreground mb-1.5"
              >
                Regime
              </label>
              <select
                id="tryit-regime"
                value={citRegime}
                onChange={(e) => setCitRegime(e.target.value as CitRegime)}
                className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary transition-colors"
              >
                {(Object.keys(CIT_REGIME_LABELS) as CitRegime[]).map((r) => (
                  <option key={r} value={r}>
                    {CIT_REGIME_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* ── Live results ──────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-xl p-4 flex flex-col gap-1.5">
          {paye && (
            <>
              <Figure label="Taxable base" value={fmt(paye.taxableBase)} muted />
              <Figure label="PAYE due" value={`${fmt(paye.total)} RWF`} highlight />
              <Figure label="Effective rate" value={formatRate(paye.effectiveRate)} muted />
              <div className="border-t border-border/60 mt-1.5 pt-2 flex flex-col gap-1">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-0.5">
                  Band by band
                </p>
                {paye.bands.map((b, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-muted-foreground">
                      {b.range} @ {formatRate(b.rate)}
                    </span>
                    <span className="font-mono tabular-nums text-foreground">{fmt(b.tax)}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {vat && (
            <>
              <Figure label="Net (before VAT)" value={fmt(vat.net)} muted />
              <Figure
                label={`VAT @ ${formatRate(vat.rate)}`}
                value={`${fmt(vat.vat)} RWF`}
                highlight
              />
              <Figure label="Gross (with VAT)" value={fmt(vat.gross)} />
            </>
          )}

          {cit &&
            (cit.error ? (
              <p className="text-xs text-warning py-2">{cit.error}</p>
            ) : (
              cit.result && (
                <>
                  <Figure label={`Rate applied`} value={formatRate(cit.result.rate)} muted />
                  <Figure label="CIT due" value={`${fmt(cit.result.tax)} RWF`} highlight />
                  <Figure label="After-tax profit" value={fmt(cit.result.afterTaxProfit)} />
                  {cit.result.rateUnverified && (
                    <p className="text-[11px] text-warning mt-1">
                      This concessionary rate is not yet verified against a confirmed source.
                    </p>
                  )}
                </>
              )
            ))}
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground mt-3 text-right">
        {rateStamp(rateSet)}
        {source === 'fallback' && ' · offline copy'}
      </p>
    </div>
  );
}
