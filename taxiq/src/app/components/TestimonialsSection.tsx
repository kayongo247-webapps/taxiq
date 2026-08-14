import React from 'react';

const TESTIMONIALS = [
  {
    id: 'testimonial-001',
    quote:
      'The PAYE calculator saved me 2 hours on payroll day. It handles RSSB and the new bands correctly — I verified it against RRA guidance.',
    name: 'Claudine Uwimana',
    role: 'Payroll Accountant',
    company: 'Kigali, Rwanda',
    avatar: 'CU',
    avatarBg: 'bg-primary/15 text-primary',
  },
  {
    id: 'testimonial-002',
    quote:
      'I passed F1.3 Financial Accounting on my first attempt. The Quiz Zone and Study Materials Hub covered every topic in the syllabus.',
    name: 'Emmanuel Nkurunziza',
    role: 'CPA Foundation Student',
    company: 'University of Rwanda',
    avatar: 'EN',
    avatarBg: 'bg-primary/15 text-primary',
  },
  {
    id: 'testimonial-003',
    quote:
      'Our firm uses the AML Compliance Center for every new client onboarding. The KYC checklist is aligned with Rwanda AML/CFT requirements.',
    name: 'Diane Ingabire',
    role: 'Managing Partner',
    company: 'DI Audit & Advisory, Kigali',
    avatar: 'DI',
    avatarBg: 'bg-purple-400/15 text-purple-400',
  },
];

export default function TestimonialsSection() {
  return (
    <section>
      <div className="text-center mb-8">
        <h2 className="font-display font-bold text-2xl md:text-3xl text-foreground">
          Trusted by Accountants Across East Africa
        </h2>
        <p className="text-muted-foreground text-sm mt-2">
          Students, practitioners, and firms use TaxIQ every day
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TESTIMONIALS?.map((t) => (
          <div
            key={t?.id}
            className="bg-card border border-border rounded-xl p-6 flex flex-col gap-4"
          >
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5]?.map((s) => (
                <span key={`star-${t?.id}-${s}`} className="text-primary text-sm">
                  ★
                </span>
              ))}
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed italic">
              &ldquo;{t?.quote}&rdquo;
            </p>
            <div className="flex items-center gap-3 mt-auto pt-3 border-t border-border">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${t?.avatarBg}`}
              >
                {t?.avatar}
              </div>
              <div>
                <p className="font-semibold text-sm text-foreground">{t?.name}</p>
                <p className="text-xs text-muted-foreground">
                  {t?.role} · {t?.company}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
