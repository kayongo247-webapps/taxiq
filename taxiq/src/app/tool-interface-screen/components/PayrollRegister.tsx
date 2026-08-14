'use client';
import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  PeriodChart,
  BreakdownChart,
  AssumptionsCallout,
  PdfExportButton,
} from './CalculatorCharts';
import {
  ValidationMessage,
  HelpIcon,
  KeyboardShortcutHint,
  CALC_SHORTCUTS,
  useCalcKeyboardShortcuts,
} from './FormEnhancements';
import { CheckIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { RatesStamp } from './RatesStamp';
import { useRateSet } from '@/lib/rates/useRateSet';
import { computeNetPay, rateStamp, formatRate } from '@/lib/rates';
import type { RateSet } from '@/lib/rates';

interface Employee {
  id: string;
  name: string;
  position: string;
  grossSalary: number;
}

const INITIAL_EMPLOYEES: Employee[] = [
  { id: 'emp-001', name: 'Amara Uwimana', position: 'Senior Accountant', grossSalary: 650000 },
  { id: 'emp-002', name: 'Jean Pierre Habimana', position: 'Finance Manager', grossSalary: 950000 },
  { id: 'emp-003', name: 'Claudine Mukamana', position: 'Junior Accountant', grossSalary: 380000 },
  { id: 'emp-004', name: 'Emmanuel Nshimiyimana', position: 'Bookkeeper', grossSalary: 290000 },
];

function formatSalary(val: string): string {
  const n = val.replace(/[^0-9]/g, '');
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** One employee's payroll line, computed from the rate set. */
function calcEmployee(gross: number, rateSet: RateSet) {
  const { paye, rssb, net, employerCost } = computeNetPay(gross, rateSet);
  return {
    rssb_employee: rssb.employee.total,
    rssb_employer: rssb.employer.total,
    paye: paye.total,
    net,
    taxable: paye.taxableBase,
    employerCost,
  };
}

export default function PayrollRegister() {
  const { rateSet, source } = useRateSet('RW');
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');
  const exportRef = useRef<HTMLButtonElement>(null);

  const r = rateSet.rssb!;
  const employeeRate = r.pensionEmployee + r.maternityEmployee;
  const employerRate = r.pensionEmployer + r.maternityEmployer + r.occupationalHazardEmployer;

  const PAYROLL_ASSUMPTIONS = useMemo(
    () => [
      `PAYE computed using Rwanda 2026 monthly bands: ${rateSet.paye.bandsSummary} · ${rateStamp(rateSet)}.`,
      `PAYE is assessed on ${rateSet.paye.basis === 'gross' ? 'gross salary' : 'gross salary less the employee pension contribution'}.`,
      `RSSB employee: ${formatRate(r.pensionEmployee)} pension + ${formatRate(r.maternityEmployee)} maternity = ${formatRate(employeeRate)} deducted from pay.`,
      `RSSB employer: ${formatRate(r.pensionEmployer)} pension + ${formatRate(r.maternityEmployer)} maternity + ${formatRate(r.occupationalHazardEmployer)} occupational hazard = ${formatRate(employerRate)} — an additional employer cost.`,
      'The contribution base includes transport allowance, following the 2025 RSSB reform.',
      'No other benefits-in-kind, allowances, or deductions are modelled.',
      'Employer total cost = gross salary + RSSB employer contributions.',
    ],
    [rateSet, r, employeeRate, employerRate]
  );

  const totals = useMemo(
    () =>
      employees.reduce(
        (acc, emp) => {
          const c = calcEmployee(emp.grossSalary, rateSet);
          return {
            gross: acc.gross + emp.grossSalary,
            paye: acc.paye + c.paye,
            rssb_employee: acc.rssb_employee + c.rssb_employee,
            rssb_employer: acc.rssb_employer + c.rssb_employer,
            net: acc.net + c.net,
          };
        },
        { gross: 0, paye: 0, rssb_employee: 0, rssb_employer: 0, net: 0 }
      ),
    [employees, rateSet]
  );

  const fmt = (n: number) => Math.round(n).toLocaleString();

  const periodData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((m, i) => ({
      period: m,
      value: Math.round(totals.paye * (0.9 + i * 0.04)),
    }));
  }, [totals.paye]);

  const breakdownItems = [
    { name: 'Net Pay', value: Math.round(totals.net), color: '#3B7DB8' },
    { name: 'PAYE', value: Math.round(totals.paye), color: '#ef4444' },
    { name: 'RSSB (Employee)', value: Math.round(totals.rssb_employee), color: '#f59e0b' },
  ];

  const startEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setEditValue(String(emp.grossSalary));
    setEditError('');
  };

  const commitEdit = (id: string) => {
    const raw = editValue.replace(/,/g, '');
    const n = parseFloat(raw) || 0;
    if (n <= 0) {
      setEditError('Salary must be greater than 0');
      return;
    }
    if (n > 50000000) {
      setEditError('Value seems unusually high');
      return;
    }
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, grossSalary: n } : e)));
    setEditingId(null);
    setEditError('');
  };

  const handleReset = useCallback(() => {
    setEmployees(INITIAL_EMPLOYEES);
    setEditingId(null);
    setEditError('');
  }, []);

  useCalcKeyboardShortcuts({
    onReset: handleReset,
    onExport: () => exportRef.current?.click(),
  });

  return (
    <div id="payroll-calc-export" className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-lg text-foreground mb-1">
            Payroll Register
          </h2>
          <p className="text-sm text-muted-foreground">Multi-employee · PAYE + RSSB · Rwanda</p>
          <div className="mt-2">
            <RatesStamp rateSet={rateSet} source={source} groups={['paye', 'rssb']} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
            {employees.length} employees
          </span>
          <KeyboardShortcutHint
            shortcuts={[
              ...CALC_SHORTCUTS,
              { key: 'Click salary', description: 'Edit employee salary inline' },
            ]}
          />
          <PdfExportButton
            ref={exportRef}
            targetId="payroll-calc-export"
            filename="payroll-register"
            title="Export PDF"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/50 border-b border-border">
              {[
                { label: 'Employee', tip: null },
                { label: 'Position', tip: null },
                {
                  label: 'Gross Salary',
                  tip: 'Total monthly salary before any deductions. Click to edit.',
                },
                {
                  label: 'RSSB (Emp)',
                  tip: `${formatRate(r.pensionEmployee)} pension + ${formatRate(r.maternityEmployee)} maternity deducted from the employee and remitted to RSSB`,
                },
                {
                  label: 'PAYE',
                  tip: `Pay As You Earn computed using Rwanda bands: ${rateSet.paye.bandsSummary}`,
                },
                {
                  label: 'Net Pay',
                  tip: 'Gross salary minus PAYE and the employee RSSB contribution',
                },
                {
                  label: 'Employer Cost',
                  tip: `Gross salary plus RSSB employer contributions (${formatRate(employerRate)}) — total cost to the company`,
                },
              ].map((h) => (
                <th
                  key={`payroll-h-${h.label}`}
                  className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap"
                >
                  <span className="flex items-center gap-0.5">
                    {h.label}
                    {h.tip && <HelpIcon tooltip={h.tip} position="bottom" />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {employees.map((emp) => {
              const c = calcEmployee(emp.grossSalary, rateSet);
              const isEditing = editingId === emp.id;
              return (
                <tr
                  key={emp.id}
                  className="border-b border-border hover:bg-muted/30 transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-foreground">{emp.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{emp.position}</td>
                  <td className="px-4 py-3">
                    {isEditing ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={formatSalary(editValue)}
                            onChange={(e) => setEditValue(e.target.value.replace(/,/g, ''))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit(emp.id);
                              if (e.key === 'Escape') {
                                setEditingId(null);
                                setEditError('');
                              }
                            }}
                            autoFocus
                            className="w-28 px-2 py-1 rounded-lg border border-primary bg-background font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                          />
                          <button
                            onClick={() => commitEdit(emp.id)}
                            className="text-primary hover:opacity-70"
                            aria-label="Save salary"
                          >
                            <CheckIcon className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingId(null);
                              setEditError('');
                            }}
                            className="text-muted-foreground hover:opacity-70"
                            aria-label="Cancel edit"
                          >
                            <XMarkIcon className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        {editError && <span className="text-xs text-danger">{editError}</span>}
                      </div>
                    ) : (
                      <button
                        onClick={() => startEdit(emp)}
                        title="Click to edit salary"
                        className="font-mono tabular-nums text-foreground hover:text-primary hover:underline transition-colors text-left"
                      >
                        {fmt(emp.grossSalary)}
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-warning">
                    {fmt(c.rssb_employee)}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-danger">{fmt(c.paye)}</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-success font-semibold">
                    {fmt(c.net)}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-muted-foreground">
                    {fmt(c.employerCost)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-muted/50 border-t-2 border-border">
              <td
                colSpan={2}
                className="px-4 py-3 font-bold text-foreground text-xs uppercase tracking-wider"
              >
                Totals
              </td>
              <td className="px-4 py-3 font-mono font-bold tabular-nums text-foreground">
                {fmt(totals.gross)}
              </td>
              <td className="px-4 py-3 font-mono font-bold tabular-nums text-warning">
                {fmt(totals.rssb_employee)}
              </td>
              <td className="px-4 py-3 font-mono font-bold tabular-nums text-danger">
                {fmt(totals.paye)}
              </td>
              <td className="px-4 py-3 font-mono font-bold tabular-nums text-success">
                {fmt(totals.net)}
              </td>
              <td className="px-4 py-3 font-mono font-bold tabular-nums text-muted-foreground">
                {fmt(totals.gross + totals.rssb_employer)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <ValidationMessage
        message="Click any salary cell to edit it inline. Press Enter to confirm or Escape to cancel."
        type="info"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Gross',
            value: fmt(totals.gross),
            color: 'text-foreground',
            tip: 'Sum of all employee gross salaries',
          },
          {
            label: 'Total PAYE',
            value: fmt(totals.paye),
            color: 'text-danger',
            tip: 'Total PAYE to remit to RRA for all employees',
          },
          {
            label: 'Total Net Pay',
            value: fmt(totals.net),
            color: 'text-success',
            tip: 'Total take-home pay across all employees',
          },
          {
            label: 'Employer RSSB',
            value: fmt(totals.rssb_employer),
            color: 'text-warning',
            tip: `Total RSSB employer contributions (${formatRate(employerRate)}) — additional cost above gross salaries`,
          },
        ].map((item, i) => (
          <div
            key={`payroll-total-${i}`}
            className="bg-card border border-border rounded-xl p-4 text-center"
          >
            <div className="flex items-center justify-center gap-0.5 mb-1">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <HelpIcon tooltip={item.tip} position="top" />
            </div>
            <p className={`font-mono font-bold text-xl tabular-nums ${item.color}`}>
              RWF {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-card border border-border rounded-2xl p-6">
        <AssumptionsCallout items={PAYROLL_ASSUMPTIONS} title="Payroll Assumptions" />
        <PeriodChart data={periodData} label="Total PAYE (RWF)" color="#ef4444" />
        <BreakdownChart items={breakdownItems} title="Payroll Breakdown" unit="RWF " />
      </div>
    </div>
  );
}
