-- 023_payments_hardening.sql
--
-- Phase 7 adversarial review. Closes one confirmed money defect found by
-- attacking the Phase 7 implementation: a user could hold MORE THAN ONE pending
-- payment for the same pack at once, and if both were approved they were charged
-- twice for a single entitlement.
--
-- Found by firing two /api/payments/initiate calls concurrently: both inserted a
-- pending row. The application-level "do you already own this?" check cannot
-- close it, because at that moment neither payment has succeeded yet — the race
-- is between two rows that are both legitimately pending. So the guarantee has
-- to come from the database.


-- ─── 1. Collapse existing duplicate pending rows ────────────────────────────
--
-- Must run BEFORE the unique index, or the ALTER fails on legacy data. These are
-- abandoned pendings (including ones created by the attack suite). Expiring them
-- is safe and correct: an unapproved prompt that we are about to forbid from
-- co-existing should be closed, not deleted — the audit trail stays intact.
--
-- Keeps the NEWEST pending row per (user, target) and expires the rest, because
-- the newest is the one whose handset prompt the user may still be looking at.
UPDATE payments p
  JOIN (
    SELECT user_id, COALESCE(tool_code, plan_code) AS target, MAX(id) AS keep_id
      FROM payments
     WHERE status = 'pending'
     GROUP BY user_id, target
    HAVING COUNT(*) > 1
  ) dup
    ON dup.user_id = p.user_id
   AND dup.target  = COALESCE(p.tool_code, p.plan_code)
   SET p.status = 'expired',
       p.settled_at = NOW(),
       p.failure_reason = 'Superseded by a newer payment attempt for the same item.'
 WHERE p.status = 'pending'
   AND p.id <> dup.keep_id;


-- ─── 2. One pending payment per user per item, enforced by the database ─────
--
-- MySQL has no partial indexes, so the "only while pending" condition is carried
-- by a generated column: it holds the target while the row is pending and NULL
-- once the row reaches any terminal state. Because MySQL treats NULLs as
-- DISTINCT in a unique index, terminal rows never collide — a user can retry
-- after a failure or expiry, and can accumulate unlimited purchase history, but
-- cannot have two live prompts for the same item.
--
-- VIRTUAL, not STORED: it is derived on read and indexed, costing no row space,
-- and it must never drift from the columns it is computed from.
--
-- COALESCE(tool_code, plan_code) covers subscriptions too, where tool_code is
-- NULL — otherwise the constraint would silently not apply to them.
ALTER TABLE payments
  ADD COLUMN pending_target VARCHAR(64)
    GENERATED ALWAYS AS (IF(status = 'pending', COALESCE(tool_code, plan_code), NULL)) VIRTUAL
    COMMENT 'Target while pending, NULL when terminal. Exists only to carry uq_payment_one_pending',
  ADD UNIQUE KEY uq_payment_one_pending (user_id, pending_target);
