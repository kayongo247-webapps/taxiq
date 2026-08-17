import { TutorialData } from '@/components/TutorialModal';

export const PAYE_TUTORIAL: TutorialData = {
  toolName: 'PAYE Calculator',
  toolIcon: 'UsersIcon',
  tagline: 'Rwanda 2026 progressive tax bands · RRA-compliant',
  legalBasis:
    'Law No. 016/2005 of 18/08/2005 on Direct Taxes on Income (as amended); RRA PAYE Regulations 2026; RSSB Law No. 45/2010',
  assumptions: [
    'Rates are based on Rwanda Revenue Authority (RRA) 2026 PAYE bands (RW-2026.1).',
    'RSSB pension is 6% of gross salary from the employee, 6% from the employer.',
    'PAYE is calculated on gross salary directly — the current rate set does not reduce the taxable base by the RSSB deduction first.',
    'PAYE is calculated on a monthly basis; annual figures are divided by 12.',
    'No other deductions (pension, medical) are assumed unless specified.',
    'Maternity contribution (0.3% each side) and the employer-only 2% occupational hazard contribution are included in RSSB and employer cost, but do not affect the PAYE calculation.',
  ],
  formulas: [
    {
      name: 'PAYE Band 1 (0–60,000 RWF)',
      expression: 'Tax₁ = 0%',
      note: 'Nil band — no tax on the first 60,000 RWF',
    },
    {
      name: 'PAYE Band 2 (60,001–100,000 RWF)',
      expression: 'Tax₂ = (min(Gross, 100,000) − 60,000) × 10%',
    },
    {
      name: 'PAYE Band 3 (100,001–200,000 RWF)',
      expression: 'Tax₃ = (min(Gross, 200,000) − 100,000) × 20%',
    },
    { name: 'PAYE Band 4 (200,001+ RWF)', expression: 'Tax₄ = max(0, Gross − 200,000) × 30%' },
    { name: 'Total PAYE', expression: 'PAYE = Tax₁ + Tax₂ + Tax₃ + Tax₄' },
    {
      name: 'RSSB Employee Deduction',
      expression: 'RSSB_Employee = Gross × 6.3%',
      note: '6% pension + 0.3% maternity',
    },
    { name: 'Net Take-Home Pay', expression: 'Net = Gross − PAYE − RSSB_Employee' },
    {
      name: 'Employer Total Cost',
      expression: 'Employer_Cost = Gross + (Gross × 8.3%)',
      note: '6% pension + 0.3% maternity + 2% occupational hazard, employer side',
    },
  ],
  steps: [
    {
      title: 'Enter the Gross Salary',
      description:
        "Input the employee's gross monthly salary in RWF before any deductions. This is the total cost to the employee before tax and social contributions.",
      tip: 'If you have an annual salary, switch the toggle to "Annual" and the calculator will automatically convert to monthly.',
    },
    {
      title: 'Apply Progressive Tax Bands',
      description:
        'Rwanda uses four progressive PAYE bands on gross salary. The first 60,000 RWF is tax-free. Income from 60,001–100,000 RWF is taxed at 10%, 100,001–200,000 RWF at 20%, and anything above 200,000 RWF at 30%.',
      formula: 'PAYE = 0% on first 60K + 10% on 60K–100K + 20% on 100K–200K + 30% on 200K+',
      tip: 'Only the portion of income in each band is taxed at that rate — not the entire salary.',
    },
    {
      title: 'Calculate RSSB Deduction',
      description:
        'The Rwanda Social Security Board (RSSB) employee pension contribution is deducted at 6% of gross salary, plus 0.3% maternity — 6.3% total. This comes off net pay, not off the PAYE calculation.',
      formula: 'RSSB_Employee = Gross × 6.3%',
      tip: 'The employer matches the 6% pension and 0.3% maternity, and additionally pays a 2% occupational hazard contribution — this is shown in the employer cost section.',
    },
    {
      title: 'Calculate Net Take-Home Pay',
      description:
        'Net pay is the amount the employee actually receives after PAYE and the RSSB employee contribution are subtracted from gross salary.',
      formula: 'Net = Gross − PAYE − RSSB_Employee',
    },
    {
      title: 'Review Employer Total Cost',
      description:
        "The employer's total cost includes the gross salary plus the employer's RSSB contributions — 6% pension, 0.3% maternity, and 2% occupational hazard, 8.3% in total. This is the true cost of employment to the business.",
      formula: 'Employer Cost = Gross + (Gross × 8.3%)',
      tip: 'Use this figure for budgeting headcount costs in your financial model.',
    },
  ],
  scenarios: [
    {
      title: 'Junior Accountant',
      description:
        'A junior accountant earning RWF 380,000/month — typical entry-level finance role in Kigali.',
      inputs: [
        { label: 'Gross Monthly Salary', value: 'RWF 380,000' },
        { label: 'Period', value: 'Monthly' },
      ],
      outputs: [
        { label: 'PAYE', value: 'RWF 78,000' },
        { label: 'RSSB Employee (6.3%)', value: 'RWF 23,940' },
        { label: 'Net Take-Home', value: 'RWF 278,060', highlight: true },
        { label: 'Employer RSSB (8.3%)', value: 'RWF 31,540' },
        { label: 'Employer Total Cost', value: 'RWF 411,540' },
      ],
      note: 'Effective PAYE rate ≈ 20.5% of gross. Employer pays an additional RWF 31,540 in RSSB on top of gross.',
    },
    {
      title: 'Finance Manager',
      description:
        'A senior finance manager earning RWF 950,000/month — mid-to-senior level professional.',
      inputs: [
        { label: 'Gross Monthly Salary', value: 'RWF 950,000' },
        { label: 'Period', value: 'Monthly' },
      ],
      outputs: [
        { label: 'PAYE', value: 'RWF 249,000' },
        { label: 'RSSB Employee (6.3%)', value: 'RWF 59,850' },
        { label: 'Net Take-Home', value: 'RWF 641,150', highlight: true },
        { label: 'Employer RSSB (8.3%)', value: 'RWF 78,850' },
        { label: 'Employer Total Cost', value: 'RWF 1,028,850' },
      ],
      note: 'Most of the salary falls in the 30% band. Effective rate ≈ 26.2% of gross.',
    },
    {
      title: 'Minimum Wage Worker',
      description:
        'An employee earning RWF 30,000/month — falls entirely within the nil-rate band.',
      inputs: [
        { label: 'Gross Monthly Salary', value: 'RWF 30,000' },
        { label: 'Period', value: 'Monthly' },
      ],
      outputs: [
        { label: 'PAYE', value: 'RWF 0' },
        { label: 'RSSB Employee (6.3%)', value: 'RWF 1,890' },
        { label: 'Net Take-Home', value: 'RWF 28,110', highlight: true },
      ],
      note: 'Gross falls below the 60,000 RWF nil-rate threshold — no PAYE is due, though RSSB still applies.',
    },
  ],
  references: [
    'Rwanda Revenue Authority (RRA) — PAYE Guide 2026',
    'Law No. 016/2005 on Direct Taxes on Income (as amended)',
    'RSSB Law No. 45/2010 — Social Security Contributions',
    'RRA Official Website: www.rra.gov.rw',
  ],
  interactive: { kind: 'paye', initialGross: 350000 },
};

export const VAT_TUTORIAL: TutorialData = {
  toolName: 'VAT Calculator',
  toolIcon: 'ReceiptPercentIcon',
  tagline: 'Rwanda standard rate 18% · EBM compliance',
  legalBasis:
    'Law No. 37/2012 of 09/11/2012 on Value Added Tax (as amended); RRA VAT Regulations; EBM Regulations 2013',
  assumptions: [
    'Standard VAT rate is 18% as set by RRA for Rwanda.',
    'Zero-rated supplies (exports, basic foodstuffs) are not modelled in this calculator.',
    'Exempt supplies (financial services, medical) are excluded.',
    'EBM (Electronic Billing Machine) is required for all registered VAT taxpayers.',
    'VAT registration threshold is RWF 20 million annual turnover.',
    'Input VAT credit is available on qualifying business purchases.',
  ],
  formulas: [
    {
      name: 'VAT on Exclusive Amount',
      expression: 'VAT = Net_Amount × 18%',
      note: 'When amount entered excludes VAT',
    },
    { name: 'Gross Amount (VAT Exclusive)', expression: 'Gross = Net + VAT = Net × 1.18' },
    {
      name: 'VAT from Inclusive Amount',
      expression: 'VAT = Gross − (Gross ÷ 1.18)',
      note: 'When amount entered includes VAT',
    },
    { name: 'Net Amount (VAT Inclusive)', expression: 'Net = Gross ÷ 1.18' },
    {
      name: 'Effective VAT Rate',
      expression: 'Effective_Rate = (VAT ÷ Net) × 100%',
      note: 'Always 18% for standard-rated supplies',
    },
  ],
  steps: [
    {
      title: 'Choose VAT Direction',
      description:
        'Select whether your amount is VAT-exclusive (you want to add VAT on top) or VAT-inclusive (you want to extract the VAT from a total that already includes it).',
      tip: 'Invoices to customers are usually VAT-exclusive — you add 18% on top. When you receive a VAT-inclusive receipt, use inclusive mode to find the VAT component.',
    },
    {
      title: 'Enter the Amount',
      description:
        'For VAT-exclusive: enter the net amount before VAT. For VAT-inclusive: enter the total amount that already includes VAT.',
    },
    {
      title: 'Calculate VAT Amount',
      description:
        'The calculator applies the 18% standard rate. For exclusive amounts: VAT = Amount × 18%. For inclusive amounts: VAT = Amount − (Amount ÷ 1.18).',
      formula: 'VAT_Exclusive: VAT = Net × 18% | VAT_Inclusive: VAT = Gross − (Gross ÷ 1.18)',
    },
    {
      title: 'Identify Amount to Remit to RRA',
      description:
        'The VAT amount shown is what you must remit to RRA (minus any input VAT credits from your purchases). File monthly VAT returns by the 15th of the following month.',
      tip: 'Output VAT (collected from customers) minus Input VAT (paid on purchases) = Net VAT payable to RRA.',
    },
    {
      title: 'Issue EBM Invoice',
      description:
        'All VAT-registered businesses must issue Electronic Billing Machine (EBM) invoices for every transaction. Failure to use EBM attracts penalties.',
      tip: 'EBM invoices are required for both B2B and B2C transactions. Keep records for 10 years.',
    },
  ],
  scenarios: [
    {
      title: 'Consulting Invoice',
      description:
        'An accounting firm issues a consulting invoice of RWF 500,000 net — needs to add VAT.',
      inputs: [
        { label: 'Net Amount (excl. VAT)', value: 'RWF 500,000' },
        { label: 'Direction', value: 'VAT Exclusive' },
      ],
      outputs: [
        { label: 'Net Amount', value: 'RWF 500,000' },
        { label: 'VAT (18%)', value: 'RWF 90,000' },
        { label: 'Total Invoice Amount', value: 'RWF 590,000', highlight: true },
        { label: 'VAT to Remit to RRA', value: 'RWF 90,000' },
      ],
      note: 'The client pays RWF 590,000. The firm remits RWF 90,000 to RRA (less any input VAT credits).',
    },
    {
      title: 'Extracting VAT from Receipt',
      description:
        'A business receives a supplier invoice for RWF 236,000 inclusive of VAT — needs to find the VAT component for input credit.',
      inputs: [
        { label: 'Gross Amount (incl. VAT)', value: 'RWF 236,000' },
        { label: 'Direction', value: 'VAT Inclusive' },
      ],
      outputs: [
        { label: 'Net Amount (excl. VAT)', value: 'RWF 200,000' },
        { label: 'VAT Component (18%)', value: 'RWF 36,000', highlight: true },
        { label: 'Gross Amount', value: 'RWF 236,000' },
      ],
      note: 'The business can claim RWF 36,000 as input VAT credit on their monthly VAT return.',
    },
  ],
  references: [
    'Rwanda Revenue Authority — VAT Guide 2026',
    'Law No. 37/2012 on Value Added Tax (as amended)',
    'RRA EBM Regulations 2013',
    'RRA Official Website: www.rra.gov.rw',
  ],
  interactive: { kind: 'vat', initialAmount: 118000, initialDirection: 'inclusive' },
};

export const CIT_TUTORIAL: TutorialData = {
  toolName: 'CIT Calculator',
  toolIcon: 'BuildingOffice2Icon',
  tagline: 'Corporate Income Tax · Law 051/2023 · Rwanda',
  legalBasis: 'Law No. 051/2023 of 20/09/2023 on Direct Taxes on Income; RRA CIT Regulations 2026',
  assumptions: [
    'Standard CIT rate is 28% for companies with annual turnover ≥ RWF 400 million.',
    'SME rate of 20% applies to companies with annual turnover < RWF 400 million.',
    'Preferential rate of 15% applies to companies in Special Economic Zones (not modelled here).',
    'Taxable profit is net profit after all allowable deductions per RRA rules.',
    'Quarterly provisional CIT payments are required (25% each quarter).',
    'Final CIT return is due 3 months after the fiscal year-end.',
    'Capital gains on immovable property are subject to separate treatment.',
  ],
  formulas: [
    {
      name: 'CIT Rate Determination',
      expression: 'Rate = (Turnover < 400M) ? 20% : 28%',
      note: 'SME threshold is RWF 400 million annual turnover',
    },
    { name: 'CIT Payable', expression: 'CIT = max(0, Taxable_Profit × Rate)' },
    { name: 'After-Tax Profit', expression: 'After_Tax = Taxable_Profit − CIT' },
    { name: 'Effective CIT Rate', expression: 'Effective_Rate = (CIT ÷ Taxable_Profit) × 100%' },
    {
      name: 'Quarterly Provisional Payment',
      expression: 'Quarterly = CIT_Prior_Year × 25%',
      note: 'Based on prior year CIT liability',
    },
  ],
  steps: [
    {
      title: 'Determine Taxable Profit',
      description:
        'Enter the net taxable profit after all allowable deductions. This is accounting profit adjusted for non-deductible expenses (entertainment, fines) and adding back disallowed items.',
      tip: 'Common adjustments: add back depreciation (use RRA capital allowances instead), add back non-deductible expenses, deduct exempt income.',
    },
    {
      title: 'Enter Annual Turnover',
      description:
        "Enter the company's total annual turnover (gross revenue). This determines whether the SME rate (20%) or standard rate (28%) applies.",
      formula: 'SME Rate (20%) if Turnover < RWF 400,000,000',
    },
    {
      title: 'Determine Applicable Rate',
      description:
        'The calculator automatically applies the correct rate. Companies with turnover under RWF 400 million qualify for the 20% SME rate. Others pay 28%.',
      tip: 'You can manually force the SME rate using the toggle — useful for planning scenarios.',
    },
    {
      title: 'Calculate CIT Payable',
      description:
        'CIT is calculated as taxable profit multiplied by the applicable rate. The result is the annual CIT liability.',
      formula: 'CIT = Taxable_Profit × Rate (20% or 28%)',
    },
    {
      title: 'Plan Quarterly Payments',
      description:
        "CIT is paid in four quarterly instalments of 25% each, based on the prior year's CIT liability. The final balance is settled with the annual return.",
      tip: 'Quarterly payments are due on the last day of the 3rd, 6th, 9th, and 12th months of the fiscal year.',
    },
  ],
  scenarios: [
    {
      title: 'SME Company',
      description:
        'A small accounting firm with RWF 5M taxable profit and RWF 150M turnover — qualifies for SME rate.',
      inputs: [
        { label: 'Taxable Profit', value: 'RWF 5,000,000' },
        { label: 'Annual Turnover', value: 'RWF 150,000,000' },
      ],
      outputs: [
        { label: 'CIT Rate Applied', value: '20% (SME)' },
        { label: 'CIT Payable', value: 'RWF 1,000,000', highlight: true },
        { label: 'After-Tax Profit', value: 'RWF 4,000,000' },
        { label: 'Quarterly Payment', value: 'RWF 250,000' },
      ],
      note: 'Turnover below RWF 400M threshold — SME rate of 20% applies, saving RWF 400,000 vs standard rate.',
    },
    {
      title: 'Large Corporation',
      description:
        'A large company with RWF 50M taxable profit and RWF 800M turnover — standard rate applies.',
      inputs: [
        { label: 'Taxable Profit', value: 'RWF 50,000,000' },
        { label: 'Annual Turnover', value: 'RWF 800,000,000' },
      ],
      outputs: [
        { label: 'CIT Rate Applied', value: '28% (Standard)' },
        { label: 'CIT Payable', value: 'RWF 14,000,000', highlight: true },
        { label: 'After-Tax Profit', value: 'RWF 36,000,000' },
        { label: 'Quarterly Payment', value: 'RWF 3,500,000' },
      ],
      note: 'Turnover exceeds RWF 400M — standard 28% rate applies. Effective rate = 28% of taxable profit.',
    },
  ],
  references: [
    'Law No. 051/2023 on Direct Taxes on Income',
    'Rwanda Revenue Authority — CIT Guide 2026',
    'RRA Capital Allowances Schedule 2026',
    'RRA Official Website: www.rra.gov.rw',
  ],
  interactive: { kind: 'cit', initialProfit: 10000000, initialRegime: 'standard' },
};

export const WHT_TUTORIAL: TutorialData = {
  toolName: 'WHT Calculator',
  toolIcon: 'GlobeAltIcon',
  tagline: 'Withholding Tax · Rwanda rates 2026',
  legalBasis:
    'Law No. 016/2005 on Direct Taxes on Income (as amended); Rwanda Double Taxation Agreements (DTAs); RRA WHT Regulations 2026',
  assumptions: [
    'Standard WHT rate is 15% for most payment types in Rwanda.',
    'DTA (Double Taxation Agreement) rate of 10% applies where a valid treaty exists and the recipient qualifies.',
    'WHT must be remitted to RRA by the 15th of the following month.',
    'Non-resident recipients may claim treaty benefits by providing a tax residency certificate.',
    'WHT is a final tax for non-residents; residents may credit it against their annual tax liability.',
    'Payments to resident individuals for services below RWF 50,000 may be exempt.',
  ],
  formulas: [
    {
      name: 'WHT Rate Selection',
      expression: 'Rate = (DTA_Applies) ? Treaty_Rate : Standard_Rate',
      note: 'Standard rate is 15%; DTA rate typically 10%',
    },
    { name: 'WHT Amount', expression: 'WHT = Gross_Payment × Rate' },
    { name: 'Net Payment to Recipient', expression: 'Net = Gross − WHT' },
    {
      name: 'Gross-Up (if net agreed)',
      expression: 'Gross = Net ÷ (1 − Rate)',
      note: 'Use when contract specifies net payment',
    },
  ],
  steps: [
    {
      title: 'Enter Gross Payment Amount',
      description:
        'Enter the total gross amount of the payment before WHT deduction. This is the amount agreed in the contract or invoice.',
    },
    {
      title: 'Select Payment Type',
      description:
        'Choose the type of payment: services, dividends, interest, rent, royalties, management fees, or contractor payments. Each type has a standard rate (most are 15% in Rwanda).',
      tip: 'Management fees and technical services paid to non-residents are common WHT triggers for Rwandan companies.',
    },
    {
      title: 'Check DTA Treaty Status',
      description:
        'If the recipient is resident in a country that has a Double Taxation Agreement (DTA) with Rwanda, toggle the DTA switch. This may reduce the rate to 10%.',
      tip: 'Rwanda has DTAs with Belgium, Mauritius, Morocco, South Africa, and others. Always verify the specific treaty rate for the payment type.',
    },
    {
      title: 'Calculate WHT and Net Payment',
      description:
        'The calculator shows the WHT amount to deduct and the net amount to pay the recipient.',
      formula: 'WHT = Gross × Rate | Net = Gross − WHT',
    },
    {
      title: 'Remit WHT to RRA',
      description:
        'Deduct the WHT from the payment, pay the net amount to the recipient, and remit the WHT to RRA by the 15th of the following month using the WHT return.',
      tip: 'Late remittance attracts a 1.5% monthly penalty. Keep WHT certificates as evidence for both parties.',
    },
  ],
  scenarios: [
    {
      title: 'Service Payment (Resident)',
      description: 'A company pays a Rwandan consultant RWF 1,000,000 for professional services.',
      inputs: [
        { label: 'Gross Payment', value: 'RWF 1,000,000' },
        { label: 'Payment Type', value: 'Services' },
        { label: 'DTA Treaty', value: 'No' },
      ],
      outputs: [
        { label: 'WHT Rate', value: '15%' },
        { label: 'WHT Deducted', value: 'RWF 150,000', highlight: true },
        { label: 'Net to Consultant', value: 'RWF 850,000' },
        { label: 'Remit to RRA by', value: '15th of next month' },
      ],
      note: 'The consultant receives RWF 850,000. The company remits RWF 150,000 to RRA and issues a WHT certificate.',
    },
    {
      title: 'Dividend (DTA Country)',
      description:
        'A Rwandan company pays dividends of RWF 5,000,000 to a South African shareholder — DTA applies.',
      inputs: [
        { label: 'Gross Dividend', value: 'RWF 5,000,000' },
        { label: 'Payment Type', value: 'Dividends' },
        { label: 'DTA Treaty', value: 'Yes (South Africa)' },
      ],
      outputs: [
        { label: 'WHT Rate (DTA)', value: '10%' },
        { label: 'WHT Deducted', value: 'RWF 500,000', highlight: true },
        { label: 'Net to Shareholder', value: 'RWF 4,500,000' },
        { label: 'Saving vs Standard Rate', value: 'RWF 250,000' },
      ],
      note: 'DTA reduces rate from 15% to 10%, saving RWF 250,000. Shareholder must provide tax residency certificate.',
    },
  ],
  references: [
    'Law No. 016/2005 on Direct Taxes on Income (as amended)',
    'Rwanda Revenue Authority — WHT Guide 2026',
    'Rwanda DTA Network — RRA Official List',
    'RRA Official Website: www.rra.gov.rw',
  ],
};

export const PENALTY_TUTORIAL: TutorialData = {
  toolName: 'Penalty Calculator',
  toolIcon: 'ExclamationTriangleIcon',
  tagline: 'Late filing & payment penalties · RRA Rwanda',
  legalBasis:
    'Law No. 025/2005 on Tax Procedures (as amended); RRA Penalty and Interest Regulations 2026',
  assumptions: [
    'Late filing penalty is a flat 10% of the tax due, applied once.',
    'Late payment penalty accrues at 1.5% per month on the outstanding tax.',
    'Both penalties can apply simultaneously if filing and payment are both late.',
    'Voluntary disclosure may reduce or waive penalties — contact RRA.',
    'RRA may grant payment arrangements for large liabilities.',
    'Penalties are calculated on the original tax due, not on accumulated penalties.',
  ],
  formulas: [
    {
      name: 'Late Filing Penalty (flat)',
      expression: 'Filing_Penalty = Tax_Due × 10%',
      note: 'Applied once for late submission of return',
    },
    {
      name: 'Late Payment Penalty (monthly)',
      expression: 'Payment_Penalty = Tax_Due × 1.5% × Months_Late',
    },
    { name: 'Total Penalties', expression: 'Total_Penalty = Filing_Penalty + Payment_Penalty' },
    { name: 'Total Amount Payable', expression: 'Total_Payable = Tax_Due + Total_Penalty' },
    { name: 'Penalty as % of Tax', expression: 'Penalty_Pct = (Total_Penalty ÷ Tax_Due) × 100%' },
  ],
  steps: [
    {
      title: 'Enter the Original Tax Due',
      description:
        'Enter the amount of tax that was due on the original filing deadline. This is the base amount on which penalties are calculated.',
    },
    {
      title: 'Select Penalty Type',
      description:
        'Choose "Late Filing" if you submitted the return after the deadline, or "Late Payment" if the return was filed on time but payment was delayed. Both can apply together.',
      tip: 'Late filing penalty (10% flat) applies once. Late payment penalty (1.5%/month) accumulates every month.',
    },
    {
      title: 'Enter Months Late',
      description:
        'Enter the number of complete months the filing or payment is overdue. Partial months are typically rounded up by RRA.',
      formula: 'Monthly_Penalty = Tax_Due × 1.5% × Months',
    },
    {
      title: 'Review Total Penalty',
      description:
        'The calculator shows the breakdown: flat filing penalty (if applicable), monthly payment penalty, total penalties, and the total amount payable to RRA.',
    },
    {
      title: 'Consider Voluntary Disclosure',
      description:
        "If you have undisclosed tax liabilities, voluntary disclosure to RRA before an audit may significantly reduce penalties. Contact RRA's Taxpayer Services.",
      tip: 'Voluntary disclosure is always better than waiting for RRA to discover the liability — penalties can be reduced or waived.',
    },
  ],
  scenarios: [
    {
      title: '3 Months Late Filing',
      description: 'A company files its VAT return 3 months late with RWF 500,000 tax due.',
      inputs: [
        { label: 'Tax Due', value: 'RWF 500,000' },
        { label: 'Penalty Type', value: 'Late Filing' },
        { label: 'Months Late', value: '3' },
      ],
      outputs: [
        { label: 'Late Filing Penalty (10%)', value: 'RWF 50,000' },
        { label: 'Monthly Penalty (3 × 1.5%)', value: 'RWF 22,500' },
        { label: 'Total Penalties', value: 'RWF 72,500' },
        { label: 'Total Payable to RRA', value: 'RWF 572,500', highlight: true },
      ],
      note: 'Penalty is 14.5% of original tax. Filing on time would have saved RWF 72,500.',
    },
    {
      title: '12 Months Late Payment',
      description: 'A company paid its CIT 12 months late — return was filed on time.',
      inputs: [
        { label: 'Tax Due', value: 'RWF 2,000,000' },
        { label: 'Penalty Type', value: 'Late Payment' },
        { label: 'Months Late', value: '12' },
      ],
      outputs: [
        { label: 'Late Filing Penalty', value: 'RWF 0' },
        { label: 'Monthly Penalty (12 × 1.5%)', value: 'RWF 360,000' },
        { label: 'Total Penalties', value: 'RWF 360,000' },
        { label: 'Total Payable to RRA', value: 'RWF 2,360,000', highlight: true },
      ],
      note: 'Late payment penalty of 18% after 12 months. Consider RRA payment arrangement to stop penalty accrual.',
    },
  ],
  references: [
    'Law No. 025/2005 on Tax Procedures (as amended)',
    'Rwanda Revenue Authority — Penalties & Interest Guide 2026',
    'RRA Voluntary Disclosure Programme',
    'RRA Official Website: www.rra.gov.rw',
  ],
};

export const PAYROLL_TUTORIAL: TutorialData = {
  toolName: 'Payroll Register',
  toolIcon: 'TableCellsIcon',
  tagline: 'Multi-employee payroll · 2026 PAYE + RSSB rates · Rwanda',
  legalBasis:
    'Law No. 016/2005 on Direct Taxes on Income; RSSB Law No. 45/2010; RRA PAYE Regulations 2026',
  assumptions: [
    'All employees are Rwanda-resident for tax purposes.',
    'PAYE and RSSB are calculated using 2026 Rwanda rates.',
    'RSSB pension: 6% of gross from the employee, 6% from the employer, plus 0.3% maternity each side.',
    'No additional deductions (medical, pension, loans) are modelled.',
    'All salaries are monthly gross figures in RWF.',
    'Payroll register is for internal management purposes — official payslips must comply with RRA format.',
  ],
  formulas: [
    { name: 'Per-Employee RSSB (Employee)', expression: 'RSSB_Emp = Gross × 6.3%' },
    {
      name: 'Per-Employee RSSB (Employer)',
      expression: 'RSSB_Employer = Gross × 8.3%',
      note: '6% pension + 0.3% maternity + 2% occupational hazard',
    },
    {
      name: 'Per-Employee PAYE',
      expression: 'PAYE = progressive bands on Gross (0% / 10% / 20% / 30%)',
    },
    { name: 'Per-Employee Net Pay', expression: 'Net = Gross − PAYE − RSSB_Emp' },
    { name: 'Total Payroll Cost', expression: 'Total_Cost = Σ(Gross) + Σ(RSSB_Employer)' },
  ],
  steps: [
    {
      title: 'Review Employee List',
      description:
        'The payroll register shows all employees with their positions and gross salaries. Each row calculates PAYE, RSSB, and net pay automatically.',
    },
    {
      title: 'Understand Per-Employee Calculations',
      description:
        'For each employee: PAYE is calculated on gross salary using the four progressive bands. RSSB (6.3% employee) is then deducted separately to get net pay.',
      formula: 'PAYE = progressive(Gross) | Net = Gross − PAYE − (Gross × 6.3%)',
    },
    {
      title: 'Review Totals Row',
      description:
        'The totals row shows aggregate figures: total gross payroll, total PAYE to remit, total RSSB (employee + employer), and total net pay.',
      tip: 'Total PAYE + Total RSSB (employee) = total deductions from employees. Employer RSSB is an additional cost on top.',
    },
    {
      title: 'Calculate Total Employer Cost',
      description:
        'The true cost to the employer is total gross salaries plus employer RSSB contributions (8.3% of each gross salary).',
      formula: 'Employer_Cost = Total_Gross + Total_RSSB_Employer',
    },
    {
      title: 'File Monthly PAYE Return',
      description:
        'Total PAYE from the register must be remitted to RRA by the 15th of the following month. RSSB contributions are remitted separately to RSSB.',
      tip: 'Keep payroll records for at least 10 years. RRA may request payroll registers during audits.',
    },
  ],
  scenarios: [
    {
      title: 'Small Finance Team (4 staff)',
      description:
        'A typical small accounting firm payroll with 4 employees across different salary levels.',
      inputs: [
        { label: 'Employee 1 (Senior Accountant)', value: 'RWF 650,000' },
        { label: 'Employee 2 (Finance Manager)', value: 'RWF 950,000' },
        { label: 'Employee 3 (Junior Accountant)', value: 'RWF 380,000' },
        { label: 'Employee 4 (Bookkeeper)', value: 'RWF 290,000' },
      ],
      outputs: [
        { label: 'Total Gross Payroll', value: 'RWF 2,270,000' },
        { label: 'Total PAYE to RRA', value: 'RWF 537,000' },
        { label: 'Total RSSB (Employee)', value: 'RWF 143,010' },
        { label: 'Total Net Pay', value: 'RWF 1,589,990', highlight: true },
        { label: 'Total Employer Cost', value: 'RWF 2,458,410' },
      ],
      note: 'Employer pays an additional RWF 188,410 in RSSB on top of gross payroll. Total employment cost ≈ RWF 2.46M/month.',
    },
  ],
  references: [
    'Rwanda Revenue Authority — PAYE Employer Guide 2026',
    'RSSB — Employer Contribution Guide',
    'Law No. 016/2005 on Direct Taxes on Income',
    'RSSB Official Website: www.rssb.rw',
  ],
};

export const COUNTRY_COMPARE_TUTORIAL: TutorialData = {
  toolName: 'Country Compare',
  toolIcon: 'GlobeAmericasIcon',
  tagline: 'East Africa tax rates comparison · Rwanda, Kenya, Uganda, Tanzania',
  legalBasis:
    'Rwanda: Law 051/2023 | Kenya: Income Tax Act Cap 470 | Uganda: Income Tax Act 1997 | Tanzania: Income Tax Act 2004',
  assumptions: [
    'Rates shown are standard statutory rates as of July 2026.',
    'Preferential rates (SEZs, incentives) are not shown in the comparison table.',
    'PAYE bands vary significantly by country — top rates shown.',
    'WHT rates shown are standard domestic rates; DTA rates may be lower.',
    'VAT rates are standard rates; reduced/zero rates exist in all countries.',
    'This comparison is for high-level planning only — consult local advisors for specific transactions.',
  ],
  formulas: [
    {
      name: 'Effective Tax Burden (simplified)',
      expression: 'ETB = CIT_Rate + (Dividend_WHT × (1 − CIT_Rate))',
      note: 'Approximate combined tax on distributed profits',
    },
    {
      name: 'VAT Cost on Purchases',
      expression: 'VAT_Cost = Purchase_Amount × VAT_Rate',
      note: 'If input VAT not recoverable',
    },
  ],
  steps: [
    {
      title: 'Review CIT Rates',
      description:
        "Compare Corporate Income Tax rates across Rwanda (28%/20% SME), Kenya (30%), Uganda (30%), and Tanzania (30%). Rwanda's SME rate of 20% is competitive for smaller businesses.",
    },
    {
      title: 'Compare VAT Rates',
      description:
        'Rwanda and Uganda both have 18% VAT. Kenya has 16% and Tanzania has 18%. All countries require VAT registration above certain turnover thresholds.',
    },
    {
      title: 'Analyse PAYE Bands',
      description:
        'PAYE structures differ significantly. Rwanda has 4 bands (0/10/20/30%). Kenya has 5 bands (10–30%). Uganda has 4 bands (10–40%). Tanzania has 4 bands (8–30%).',
      tip: "Uganda's 40% top PAYE rate is the highest in East Africa — important for expatriate salary planning.",
    },
    {
      title: 'Review WHT Rates',
      description:
        "WHT rates on dividends, services, and interest vary by country and payment type. Rwanda's 15% standard rate is mid-range. Kenya has lower dividend WHT at 5% for residents.",
    },
    {
      title: 'Consider DTA Network',
      description:
        "All four countries have Double Taxation Agreements that can reduce WHT rates. Rwanda's DTA network is growing — check the latest RRA list before cross-border transactions.",
    },
  ],
  scenarios: [
    {
      title: 'Choosing Investment Location',
      description:
        'A company considering where to incorporate in East Africa for a services business with RWF 50M equivalent profit.',
      inputs: [
        { label: 'Taxable Profit', value: 'RWF 50,000,000 equivalent' },
        { label: 'Business Type', value: 'Professional Services' },
        { label: 'Turnover', value: 'Below SME threshold' },
      ],
      outputs: [
        { label: 'Rwanda CIT (20% SME)', value: 'RWF 10,000,000', highlight: true },
        { label: 'Kenya CIT (30%)', value: 'RWF 15,000,000' },
        { label: 'Uganda CIT (30%)', value: 'RWF 15,000,000' },
        { label: 'Tanzania CIT (30%)', value: 'RWF 15,000,000' },
      ],
      note: "Rwanda's SME rate saves RWF 5M vs other EA countries. Factor in other costs (compliance, infrastructure) for full analysis.",
    },
  ],
  references: [
    'Rwanda Revenue Authority — Tax Rates 2026',
    'Kenya Revenue Authority — Tax Rates 2026',
    'Uganda Revenue Authority — Tax Rates 2026',
    'Tanzania Revenue Authority — Tax Rates 2026',
    'East African Community Tax Harmonisation Framework',
  ],
};

export const TOOL_TUTORIALS: Record<string, TutorialData> = {
  paye: PAYE_TUTORIAL,
  vat: VAT_TUTORIAL,
  cit: CIT_TUTORIAL,
  wht: WHT_TUTORIAL,
  penalty: PENALTY_TUTORIAL,
  payroll: PAYROLL_TUTORIAL,
  compare: COUNTRY_COMPARE_TUTORIAL,
};

export const PAPER_MAPPER_TUTORIAL: TutorialData = {
  toolName: 'CPA Paper Mapper',
  toolIcon: 'MapIcon',
  tagline: 'ICPAR CPA/CAT qualification pathway · 18 papers across 3 levels',
  legalBasis:
    'ICPAR CPA Regulations 2024; ICPAR Examination Syllabus 2024/2025; ICPAR Membership Rules',
  assumptions: [
    'CPA qualification has three levels: Foundation, Intermediate, and Advanced.',
    'Foundation has 8 papers (F1.1–F2.4), Intermediate has 4 papers (I1.1–I1.4), Advanced has 6 papers (A2.1–A2.6).',
    'Papers must generally be passed in sequence within each level.',
    'Exemptions may be granted for holders of relevant degrees — apply to ICPAR.',
    'Exam sittings are in June and December each year.',
    'A pass mark of 50% is required for each paper.',
  ],
  formulas: [
    {
      name: 'Total Papers Required',
      expression: 'Total = Foundation(8) + Intermediate(4) + Advanced(6) = 18 papers',
    },
    {
      name: 'Estimated Study Time',
      expression: 'Study_Hours = Σ(recommended hours per paper)',
      note: 'Typically 1,200–1,800 hours total',
    },
    {
      name: 'Exam Sittings to Complete',
      expression: 'Min_Sittings = ceil(18 ÷ max_papers_per_sitting)',
      note: 'ICPAR allows up to 4 papers per sitting',
    },
  ],
  steps: [
    {
      title: 'Select Your Current Level',
      description:
        'Choose Foundation, Intermediate, or Advanced to see the papers at that level. Foundation is the starting point for most candidates without exemptions.',
      tip: 'If you hold a relevant degree, you may qualify for exemptions from some Foundation papers. Contact ICPAR to apply.',
    },
    {
      title: 'Review Paper Details',
      description:
        'Click on any paper to see the full syllabus topics, recommended study hours, difficulty rating, and exam tips.',
    },
    {
      title: 'Track Your Progress',
      description:
        'Use the progress tracker to mark papers as Passed, In Progress, or Not Started. Your overall completion percentage is shown at the top.',
    },
    {
      title: 'Plan Your Exam Sitting',
      description:
        'ICPAR exams are held in June and December. Register at least 6 weeks before the sitting date. You can sit up to 4 papers per sitting.',
      tip: "Don't overload — 2–3 papers per sitting is recommended for working professionals.",
    },
    {
      title: 'Use Study Materials',
      description:
        'Switch to the Study Materials tab to access detailed notes, tips, and resources for each paper. Link your paper mapper progress to your study plan.',
    },
  ],
  scenarios: [
    {
      title: 'Working Professional (Part-Time)',
      description:
        'A finance officer studying CPA while working full-time — targeting 2 papers per sitting.',
      inputs: [
        { label: 'Papers per sitting', value: '2' },
        { label: 'Sittings per year', value: '2 (June + December)' },
        { label: 'Starting level', value: 'Foundation' },
      ],
      outputs: [
        { label: 'Foundation completion', value: '2 years (4 sittings)' },
        { label: 'Intermediate completion', value: '1 year (2 sittings)' },
        { label: 'Advanced completion', value: '1.5 years (3 sittings)' },
        { label: 'Total estimated time', value: '4.5 years', highlight: true },
      ],
      note: 'Realistic timeline for a working professional. Exemptions can reduce this significantly.',
    },
    {
      title: 'Full-Time Student',
      description: 'A university graduate studying CPA full-time — targeting 4 papers per sitting.',
      inputs: [
        { label: 'Papers per sitting', value: '4' },
        { label: 'Sittings per year', value: '2' },
        { label: 'Exemptions', value: '4 Foundation papers' },
      ],
      outputs: [
        { label: 'Remaining papers', value: '14' },
        { label: 'Estimated sittings', value: '4' },
        { label: 'Total estimated time', value: '2 years', highlight: true },
      ],
      note: 'With degree exemptions and full-time study, CPA can be completed in 2 years.',
    },
  ],
  references: [
    'ICPAR CPA Examination Syllabus 2024/2025',
    'ICPAR Exemption Policy',
    'ICPAR Official Website: www.icparwanda.com',
    'ICPAR Examination Calendar 2026',
  ],
};

export const QUIZ_TUTORIAL: TutorialData = {
  toolName: 'Quiz Zone',
  toolIcon: 'QuestionMarkCircleIcon',
  tagline: 'Practice questions · ICPAR CPA exam style',
  legalBasis:
    'Based on ICPAR CPA Examination Syllabus 2024/2025; Questions are practice-only and not official ICPAR material',
  assumptions: [
    'Questions are modelled on ICPAR CPA exam style but are not official past papers.',
    'Each quiz session contains 10 questions by default.',
    'Immediate feedback is provided after each answer.',
    'Questions are categorised by CPA paper and difficulty level.',
    'Performance is tracked within the session only (no persistent storage without login).',
    'Explanations reference Rwanda-specific tax law and ICPAR standards.',
  ],
  formulas: [
    { name: 'Quiz Score', expression: 'Score = (Correct_Answers ÷ Total_Questions) × 100%' },
    {
      name: 'Pass Threshold',
      expression: 'Pass = Score ≥ 50%',
      note: 'Mirrors ICPAR pass mark requirement',
    },
    {
      name: 'Confidence Rating',
      expression: 'Confidence = (Correct_First_Attempt ÷ Total) × 100%',
    },
  ],
  steps: [
    {
      title: 'Select a Paper or Topic',
      description:
        'Choose the CPA paper you want to practice. You can filter by Foundation, Intermediate, or Advanced level, and by specific topic within each paper.',
    },
    {
      title: 'Answer Each Question',
      description:
        'Read each question carefully. Select your answer from the multiple-choice options. Take your time — exam technique matters as much as knowledge.',
      tip: 'If unsure, eliminate obviously wrong answers first. ICPAR questions often have two plausible options — read carefully.',
    },
    {
      title: 'Review Explanations',
      description:
        'After each answer, read the detailed explanation. For wrong answers, understand why the correct answer is right — not just what it is.',
    },
    {
      title: 'Track Your Score',
      description:
        'Your running score is shown throughout the quiz. Aim for 70%+ in practice to give yourself a buffer for the actual exam (pass mark is 50%).',
    },
    {
      title: 'Identify Weak Areas',
      description:
        'Review your results by topic at the end of each session. Focus your next study session on topics where you scored below 60%.',
      tip: 'Consistent practice of 20–30 questions per day is more effective than occasional marathon sessions.',
    },
  ],
  scenarios: [
    {
      title: 'Taxation Paper Practice',
      description:
        'A Foundation student practicing for the Taxation paper (F2.4) — focusing on PAYE calculations.',
      inputs: [
        { label: 'Paper', value: 'F2.4 Taxation' },
        { label: 'Topic', value: 'PAYE Calculations' },
        { label: 'Questions', value: '10' },
      ],
      outputs: [
        { label: 'Sample Question', value: 'An employee earns RWF 450,000 gross. Calculate PAYE.' },
        { label: 'Correct Answer', value: 'RWF 96,000 (approx)' },
        {
          label: 'Explanation',
          value: 'Apply 0% on 30K, 20% on 30K–100K, 30% on balance after RSSB',
          highlight: true,
        },
      ],
      note: 'Use TaxIQ PAYE Calculator to verify your manual calculations during practice.',
    },
  ],
  references: [
    'ICPAR CPA Examination Syllabus 2024/2025',
    'Rwanda Revenue Authority — Tax Guides 2026',
    'ICPAR Past Examination Papers (available at icparwanda.com)',
  ],
};

export const MOCK_EXAM_TUTORIAL: TutorialData = {
  toolName: 'Mock Exams',
  toolIcon: 'PencilSquareIcon',
  tagline: 'Full-length timed mock exams · ICPAR CPA format',
  legalBasis: 'Based on ICPAR CPA Examination Syllabus 2024/2025; Mock exams are practice-only',
  assumptions: [
    'Mock exams simulate the ICPAR CPA exam format: 3 hours, 100 marks.',
    'Section A: 40 multiple-choice questions (40 marks). Section B: 4 long-form questions (60 marks).',
    'Pass mark is 50% (50/100 marks).',
    'No open-book — practice under exam conditions for best results.',
    'Results and model answers are provided immediately after submission.',
    'Mock exam questions are practice material, not official ICPAR past papers.',
  ],
  formulas: [
    {
      name: 'Total Marks',
      expression: 'Total = Section_A(40 MCQ × 1 mark) + Section_B(4 questions × 15 marks)',
    },
    { name: 'Pass Mark', expression: 'Pass = 50 marks out of 100' },
    {
      name: 'Time per Question (MCQ)',
      expression: 'Time = 180 min ÷ 100 marks ≈ 1.8 min per mark',
    },
  ],
  steps: [
    {
      title: 'Select the Paper',
      description:
        'Choose the CPA paper you want to mock. Select your level (Foundation/Intermediate/Advanced) and the specific paper.',
    },
    {
      title: 'Set Up Exam Conditions',
      description:
        'Find a quiet space. Set a 3-hour timer. Close all other tabs. Treat this exactly like the real exam — no notes, no calculator (unless permitted for that paper).',
      tip: 'ICPAR allows calculators for most papers. Check the specific paper rules.',
    },
    {
      title: 'Complete Section A (MCQ)',
      description:
        'Answer all 40 multiple-choice questions. Allocate approximately 45 minutes to Section A (about 1 minute per question).',
      formula: 'Section A: 40 questions × 1 mark = 40 marks | Target time: 45 minutes',
    },
    {
      title: 'Complete Section B (Long-form)',
      description:
        'Answer 4 long-form questions. Each is worth 15 marks. Allocate approximately 135 minutes (about 33 minutes per question).',
      tip: 'Read all Section B questions first. Start with the one you know best to build confidence.',
    },
    {
      title: 'Review Model Answers',
      description:
        'After submitting, review the model answers carefully. For each wrong answer, understand the correct approach — not just the answer.',
    },
  ],
  scenarios: [
    {
      title: 'Foundation Taxation Mock',
      description: 'A candidate sitting F2.4 Taxation mock exam for the first time.',
      inputs: [
        { label: 'Paper', value: 'F2.4 Taxation' },
        { label: 'Duration', value: '3 hours' },
        { label: 'Total Marks', value: '100' },
      ],
      outputs: [
        { label: 'Section A (MCQ)', value: '40 marks' },
        { label: 'Section B (Long-form)', value: '60 marks' },
        { label: 'Pass Mark', value: '50/100', highlight: true },
        { label: 'Distinction', value: '75/100' },
      ],
      note: 'Aim for 70+ in mock exams to give yourself a buffer. Review all wrong answers before the real sitting.',
    },
  ],
  references: [
    'ICPAR CPA Examination Regulations 2024',
    'ICPAR Examination Syllabus 2024/2025',
    'ICPAR Official Website: www.icparwanda.com',
  ],
};

export const REVISION_PLANNER_TUTORIAL: TutorialData = {
  toolName: 'Revision Planner',
  toolIcon: 'CalendarDaysIcon',
  tagline: 'Personalised study schedule · ICPAR exam countdown',
  legalBasis: 'Based on ICPAR CPA Examination Calendar 2026; Study planning best practices',
  assumptions: [
    "Exam dates are based on ICPAR's standard June and December sitting schedule.",
    'Study hours per week are set by the user based on their availability.',
    'Recommended study time per paper ranges from 55–150 hours.',
    'Revision phase (last 4 weeks before exam) should focus on past papers and mock exams.',
    'The planner assumes a linear study schedule — adjust for holidays and work commitments.',
  ],
  formulas: [
    { name: 'Weeks Available', expression: 'Weeks = (Exam_Date − Start_Date) ÷ 7' },
    {
      name: 'Hours per Paper',
      expression: 'Hours_per_Paper = Total_Study_Hours ÷ Number_of_Papers',
    },
    { name: 'Weekly Study Target', expression: 'Weekly_Target = Total_Hours ÷ Weeks_Available' },
    {
      name: 'Revision Allocation',
      expression: 'Revision_Weeks = min(4, Weeks × 25%)',
      note: 'Last 25% of time for revision',
    },
  ],
  steps: [
    {
      title: 'Set Your Exam Date',
      description:
        'Select the upcoming ICPAR exam sitting (June or December). The planner calculates how many weeks you have to prepare.',
    },
    {
      title: 'Select Papers to Study',
      description:
        "Choose the papers you're sitting in this exam. The planner distributes study time across all selected papers.",
      tip: "Don't select more papers than you can realistically prepare for. Quality over quantity.",
    },
    {
      title: 'Set Weekly Study Hours',
      description:
        'Enter how many hours per week you can dedicate to studying. Be realistic — consistent 10 hours/week beats sporadic 30-hour weeks.',
    },
    {
      title: 'Review Your Schedule',
      description:
        'The planner generates a week-by-week schedule showing which topics to cover each week, with revision weeks built in at the end.',
    },
    {
      title: 'Track and Adjust',
      description:
        'Check off completed topics as you go. If you fall behind, the planner recalculates the remaining schedule.',
      tip: 'Build in buffer weeks for unexpected events. Life happens — plan for it.',
    },
  ],
  scenarios: [
    {
      title: '12 Weeks to December Sitting',
      description:
        'A candidate with 12 weeks until the December sitting, studying 15 hours/week, sitting 2 papers.',
      inputs: [
        { label: 'Weeks available', value: '12' },
        { label: 'Hours per week', value: '15' },
        { label: 'Papers', value: '2 (F1.3 + F2.4)' },
      ],
      outputs: [
        { label: 'Total study hours', value: '180 hours' },
        { label: 'Hours per paper', value: '90 hours each' },
        { label: 'Study phase', value: '8 weeks (120 hours)' },
        { label: 'Revision phase', value: '4 weeks (60 hours)', highlight: true },
      ],
      note: '90 hours per paper is sufficient for F1.3 and F2.4. Use last 4 weeks for past papers and mock exams.',
    },
  ],
  references: [
    'ICPAR Examination Calendar 2026',
    'ICPAR Study Guide Recommendations',
    'ICPAR Official Website: www.icparwanda.com',
  ],
};

export const LEARNING_TUTORIALS: Record<string, TutorialData> = {
  papers: PAPER_MAPPER_TUTORIAL,
  quiz: QUIZ_TUTORIAL,
  mock: MOCK_EXAM_TUTORIAL,
  revision: REVISION_PLANNER_TUTORIAL,
};
