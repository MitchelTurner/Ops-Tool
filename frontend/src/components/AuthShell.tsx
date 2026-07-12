import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

const features = [
  'Aircraft & equipage registry',
  'Immutable flight logs + CSV import',
  'Part 108 / waiver / COA authorizations',
  'Pilot currency & medical tracking',
  'Document vault with expiry alerts',
  'FAA-style audit PDF export',
];

export const AuthShell = ({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(79,70,229,0.35),_transparent_45%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.2),_transparent_40%)]" />
    <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(148,163,184,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.12)_1px,transparent_1px)] [background-size:48px_48px]" />

    <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden lg:block">
        <Link to="/" className="text-xs font-semibold uppercase tracking-[0.35em] text-indigo-300">
          Ops Tool
        </Link>
        <h1 className="mt-6 max-w-xl text-5xl font-semibold leading-tight tracking-tight text-white">
          Drone compliance ops, built for Part 107 and BVLOS teams.
        </h1>
        <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-300">
          Keep aircraft, pilots, authorizations, incidents, and audit packages in one workspace your operators can actually use.
        </p>
        <ul className="mt-8 grid max-w-lg gap-3">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-3 text-sm text-slate-200">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-400" />
              {feature}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white p-8 text-slate-900 shadow-2xl shadow-indigo-950/40">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-500 lg:hidden">Ops Tool</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-8">{children}</div>
        {footer ? <div className="mt-6 text-center text-sm text-slate-500">{footer}</div> : null}
      </section>
    </div>
  </div>
);
