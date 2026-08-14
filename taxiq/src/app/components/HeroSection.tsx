'use client';
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/solid';
import {
  AcademicCapIcon,
  ChartBarIcon,
  ShieldCheckIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';

const EXAM_BODIES = [
  {
    id: 'icpar',
    name: 'ICPAR',
    country: 'Rwanda',
    foundation: 40,
    inter: 100,
    advanced: 75,
  },
  {
    id: 'icpak',
    name: 'ICPAK',
    country: 'Kenya',
    foundation: 55,
    inter: 80,
    advanced: 55,
  },
  {
    id: 'icpau',
    name: 'ICPAU',
    country: 'Uganda',
    foundation: 55,
    inter: 80,
    advanced: 55,
  },
  {
    id: 'nbaa',
    name: 'NBAA',
    country: 'Tanzania',
    foundation: 55,
    inter: 80,
    advanced: 55,
  },
];

const RECENTLY_PRACTICED = [
  { subject: 'Taxation – Companies Act', body: 'ICPAK', level: 'Advanced', progress: 78 },
  { subject: 'Audit & Assurance', body: 'ICPAU', level: 'Intermediate', progress: 65 },
  { subject: 'Financial Reporting', body: 'ICPAR', level: 'Foundation', progress: 82 },
];

const FEATURE_ICONS = [
  { icon: AcademicCapIcon, label: 'CPA Exam\nFocused' },
  { icon: ChartBarIcon, label: 'Real Exam\nIntelligence' },
  { icon: ShieldCheckIcon, label: 'Always Current\n& Compliant' },
  { icon: UsersIcon, label: 'Built for East\nAfrica' },
];

const SPARKLINE_POINTS = [
  { x: 0, y: 80 },
  { x: 1, y: 60 },
  { x: 2, y: 70 },
  { x: 3, y: 40 },
  { x: 4, y: 55 },
  { x: 5, y: 30 },
  { x: 6, y: 20 },
  { x: 7, y: 35 },
  { x: 8, y: 15 },
  { x: 9, y: 5 },
];

function MiniSparkline() {
  const W = 200;
  const H = 90;
  const pts = SPARKLINE_POINTS;
  const maxX = pts.length - 1;
  const maxY = 80;
  const toSvg = (p: { x: number; y: number }) => ({
    sx: (p.x / maxX) * W,
    sy: H - (p.y / maxY) * H,
  });
  const pathD = pts
    .map((p, i) => {
      const { sx, sy } = toSvg(p);
      return `${i === 0 ? 'M' : 'L'}${sx},${sy}`;
    })
    .join(' ');
  const areaD = pathD + ` L${W},${H} L0,${H} Z`;

  const lineRef = useRef<SVGPathElement>(null);
  const [pathLen, setPathLen] = useState(0);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (lineRef.current) {
      setPathLen(lineRef.current.getTotalLength());
    }
    const t = setTimeout(() => setAnimate(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E3A5F" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#1E3A5F" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={areaD}
        fill="url(#sparkGrad)"
        style={{
          opacity: animate ? 1 : 0,
          transition: 'opacity 1.2s ease 0.8s',
        }}
      />
      <path
        ref={lineRef}
        d={pathD}
        fill="none"
        stroke="#1E3A5F"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={
          pathLen > 0
            ? {
                strokeDasharray: pathLen,
                strokeDashoffset: animate ? 0 : pathLen,
                transition: `stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1) 0.2s`,
              }
            : {}
        }
      />
    </svg>
  );
}

export default function HeroSection() {
  const [mounted, setMounted] = useState(false);
  const [donutAnimate, setDonutAnimate] = useState(false);
  const [progressAnimate, setProgressAnimate] = useState(false);
  useEffect(() => {
    setMounted(true);
    const t1 = setTimeout(() => setDonutAnimate(true), 600);
    const t2 = setTimeout(() => setProgressAnimate(true), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const DONUT_CIRCUMFERENCE = 2 * Math.PI * 15.9;
  const donutOffset = donutAnimate ? DONUT_CIRCUMFERENCE * (1 - 68 / 100) : DONUT_CIRCUMFERENCE;

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-background">
      {/* Radial glow */}
      <div className="absolute top-0 left-0 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-primary/5 blur-[100px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-screen-2xl mx-auto px-6 lg:px-10 xl:px-16 py-20 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 xl:gap-16 items-center">
          {/* ── LEFT COLUMN ── */}
          <div className="flex flex-col gap-8">
            {/* Eyebrow */}
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 w-fit"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'translateY(0)' : 'translateY(20px)',
                transition: 'opacity 0.6s ease 0.1s, transform 0.6s ease 0.1s',
              }}
            >
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-primary text-xs font-semibold tracking-wide uppercase">
                East Africa Tax & CPA Intelligence
              </span>
            </div>

            {/* Headline */}
            <div
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'translateY(0)' : 'translateY(24px)',
                transition: 'opacity 0.6s ease 0.2s, transform 0.6s ease 0.2s',
              }}
            >
              <h1 className="font-display font-extrabold text-5xl md:text-6xl xl:text-7xl leading-[1.05] tracking-tight text-foreground">
                Every tax tool.
                <br />
                Priced before you click.
              </h1>
              <p className="mt-3 font-display font-bold text-2xl md:text-3xl xl:text-4xl leading-tight text-primary">
                56 tools for Rwandan accountants
                <br />
                and CPA candidates
              </p>
            </div>

            {/* Description */}
            <p
              className="text-muted-foreground text-lg leading-relaxed max-w-lg"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'translateY(0)' : 'translateY(24px)',
                transition: 'opacity 0.6s ease 0.35s, transform 0.6s ease 0.35s',
              }}
            >
              PAYE, VAT, CIT, RSSB, WHT — every calculator uses the RRA RW-2026.1 rates, verified
              July 2026. Exam prep for ICPAR, ICPAK, ICPAU, and NBAA. Rwanda, Kenya, Uganda,
              Tanzania.
            </p>

            {/* CTAs */}
            <div
              className="flex flex-col sm:flex-row gap-4"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'translateY(0)' : 'translateY(24px)',
                transition: 'opacity 0.6s ease 0.45s, transform 0.6s ease 0.45s',
              }}
            >
              <Link
                href="/tool-catalog"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 bg-primary hover:bg-accent text-primary-foreground font-bold text-base rounded-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                Browse the tools <ArrowRightIcon className="w-5 h-5" />
              </Link>
              <Link
                href="/learning-exam-prep-hub"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 bg-transparent border-2 border-border hover:border-primary/40 text-foreground font-bold text-base rounded-lg transition-all duration-200"
              >
                Explore CPA Bank
              </Link>
            </div>

            {/* Feature icons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              {FEATURE_ICONS.map((f, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center gap-2 text-center"
                  style={{
                    opacity: mounted ? 1 : 0,
                    transform: mounted ? 'translateY(0)' : 'translateY(20px)',
                    transition: `opacity 0.5s ease ${0.55 + i * 0.08}s, transform 0.5s ease ${0.55 + i * 0.08}s`,
                  }}
                >
                  <div className="w-12 h-12 rounded-xl border border-primary/20 bg-primary/10 flex items-center justify-center">
                    <f.icon className="w-6 h-6 text-primary" />
                  </div>
                  <span className="text-muted-foreground text-xs font-medium leading-tight whitespace-pre-line">
                    {f.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT COLUMN — CPA Exam Prep Panel ── */}
          <div
            className="relative"
            style={{
              opacity: mounted ? 1 : 0,
              transform: mounted ? 'translateX(0)' : 'translateX(40px)',
              transition: 'opacity 0.7s ease 0.3s, transform 0.7s ease 0.3s',
            }}
          >
            {/* Panel container */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xl">
              {/* Panel header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-bold text-xs">TIQ</span>
                  </div>
                  <div>
                    <p className="text-foreground font-semibold text-sm">CPA Exam Prep</p>
                    <p className="text-muted-foreground text-xs">
                      785-question CPA bank mapped by body, level and paper area
                    </p>
                  </div>
                </div>
              </div>

              {/* Exam body cards */}
              <div className="grid grid-cols-4 gap-px bg-foreground/5 border-b border-border">
                {EXAM_BODIES.map((body, idx) => (
                  <div
                    key={body.id}
                    className="bg-card px-3 py-4 flex flex-col gap-3"
                    style={{
                      opacity: mounted ? 1 : 0,
                      transform: mounted ? 'translateY(0)' : 'translateY(12px)',
                      transition: `opacity 0.5s ease ${0.5 + idx * 0.08}s, transform 0.5s ease ${0.5 + idx * 0.08}s`,
                    }}
                  >
                    <div>
                      <p className="text-foreground font-bold text-lg leading-none">{body.name}</p>
                      <p className="text-muted-foreground text-xs mt-0.5">{body.country}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-primary">Foundation</span>
                        <span className="text-[10px] text-primary font-bold">
                          {body.foundation}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-primary">Inter.</span>
                        <span className="text-[10px] text-primary font-bold">{body.inter}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-primary">Advanced</span>
                        <span className="text-[10px] text-primary font-bold">{body.advanced}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Analytics row */}
              <div className="grid grid-cols-3 gap-px bg-foreground/5 border-b border-border">
                {/* Smart Practice Analytics */}
                <div className="col-span-1 bg-card p-4">
                  <p className="text-foreground text-xs font-semibold mb-3">
                    Smart Practice Analytics
                  </p>
                  <div className="flex gap-2 mb-3">
                    {['Daily', 'Weekly', 'Monthly'].map((t) => (
                      <button
                        key={t}
                        className={`text-[10px] px-2 py-0.5 rounded ${t === 'Weekly' ? 'bg-primary/20 text-primary font-semibold' : 'text-muted-foreground'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="h-16 w-full">{mounted && <MiniSparkline />}</div>
                  <div className="flex justify-between mt-1">
                    {['Apr 29', 'May 1', 'May 3', 'May 5'].map((d) => (
                      <span key={d} className="text-[9px] text-muted-foreground">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Progress Overview */}
                <div className="col-span-1 bg-card p-4">
                  <p className="text-foreground text-xs font-semibold mb-3">Progress Overview</p>
                  <div className="flex items-center gap-3">
                    {/* Donut */}
                    <div className="relative w-16 h-16 shrink-0">
                      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                        <circle
                          cx="18"
                          cy="18"
                          r="15.9"
                          fill="none"
                          stroke="#1f2937"
                          strokeWidth="3"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15.9"
                          fill="none"
                          stroke="#1E3A5F"
                          strokeWidth="3"
                          strokeDasharray={DONUT_CIRCUMFERENCE}
                          strokeDashoffset={donutOffset}
                          strokeLinecap="round"
                          style={{
                            transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1) 0s',
                          }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-foreground font-bold text-sm leading-none">68%</span>
                        <span className="text-muted-foreground text-[8px]">Overall</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <div>
                        <p className="text-muted-foreground text-[9px]">Questions Attempted</p>
                        <p className="text-foreground text-xs font-bold">1,256</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[9px]">Correct Answers</p>
                        <p className="text-foreground text-xs font-bold">854</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[9px]">Accuracy</p>
                        <p className="text-foreground text-xs font-bold">68%</p>
                      </div>
                    </div>
                  </div>
                  <button className="mt-3 w-full py-1.5 rounded border border-primary/30 text-primary text-[10px] font-semibold hover:bg-accent/10 transition-colors">
                    Continue Practice →
                  </button>
                </div>

                {/* Tax Calculator */}
                <div className="col-span-1 bg-card p-4">
                  <p className="text-foreground text-xs font-semibold mb-3">Tax Calculator</p>
                  <div className="flex flex-col gap-2">
                    {[
                      { label: 'PAYE Calculator', color: 'text-primary' },
                      { label: 'VAT Calculator', color: 'text-primary' },
                      { label: 'Corporate Tax Calculator', color: 'text-primary' },
                      { label: 'Withholding Tax Calculator', color: 'text-primary' },
                    ].map((item, idx) => (
                      <div
                        key={item.label}
                        className="flex items-center gap-2"
                        style={{
                          opacity: mounted ? 1 : 0,
                          transform: mounted ? 'translateX(0)' : 'translateX(-10px)',
                          transition: `opacity 0.4s ease ${0.7 + idx * 0.07}s, transform 0.4s ease ${0.7 + idx * 0.07}s`,
                        }}
                      >
                        <div className="w-3 h-3 rounded-sm bg-primary/10 flex items-center justify-center shrink-0">
                          <svg
                            className="w-2 h-2 text-primary"
                            fill="currentColor"
                            viewBox="0 0 8 8"
                          >
                            <rect width="8" height="8" rx="1" />
                          </svg>
                        </div>
                        <span className={`text-[10px] font-medium ${item.color}`}>
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Link href="/tool-interface-screen">
                    <button className="mt-3 w-full py-1.5 rounded border border-border text-muted-foreground text-[10px] font-semibold hover:bg-foreground/5 transition-colors">
                      Open Tax Tools →
                    </button>
                  </Link>
                </div>
              </div>

              {/* Recently Practiced */}
              <div className="p-4">
                <p className="text-foreground text-xs font-semibold mb-3">Recently Practiced</p>
                <div className="grid grid-cols-3 gap-2">
                  {RECENTLY_PRACTICED.map((item, i) => (
                    <div
                      key={i}
                      className="bg-foreground/5 rounded-lg p-2.5 flex flex-col gap-2"
                      style={{
                        opacity: mounted ? 1 : 0,
                        transform: mounted ? 'translateY(0)' : 'translateY(16px)',
                        transition: `opacity 0.5s ease ${0.8 + i * 0.1}s, transform 0.5s ease ${0.8 + i * 0.1}s`,
                      }}
                    >
                      <p className="text-foreground text-[10px] font-semibold leading-tight">
                        {item.subject}
                      </p>
                      <p className="text-muted-foreground text-[9px]">
                        {item.body} · {item.level}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex-1 h-1 bg-foreground/10 rounded-full mr-2">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: progressAnimate ? `${item.progress}%` : '0%',
                              transition: `width 0.9s cubic-bezier(0.4,0,0.2,1) ${i * 0.15}s`,
                            }}
                          />
                        </div>
                        <span className="text-primary text-[10px] font-bold">{item.progress}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
