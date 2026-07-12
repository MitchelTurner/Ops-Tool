import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const capabilities = [
  {
    title: 'Flight operations',
    body: 'Log flights with checklists, link Part 108 authorizations, and import DJI/Autel CSV telemetry.',
  },
  {
    title: 'Currency & documents',
    body: 'Track pilot medicals, Part 107 renewals, waivers, COAs, and insurance expirations in one vault.',
  },
  {
    title: 'Audit readiness',
    body: 'Generate FAA-style PDF packages with aircraft, pilots, maintenance, and authorization history.',
  },
];

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,_rgba(79,70,229,0.28),_transparent_35%),radial-gradient(circle_at_80%_0%,_rgba(14,165,233,0.18),_transparent_30%),linear-gradient(180deg,#020617_0%,#0f172a_100%)]" />
      <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-8">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-indigo-300">Ops Tool</p>
            <p className="mt-1 text-sm text-slate-400">Drone compliance workspace</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="rounded-xl px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5">
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40"
            >
              Create workspace
            </Link>
          </div>
        </header>

        <section className="mt-20 max-w-3xl">
          <h1 className="text-5xl font-semibold tracking-tight text-white md:text-6xl">
            Run your drone fleet like a compliance team.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
            Ops Tool gives operators a single place for aircraft records, pilot currency, Part 108 authorizations,
            incidents, documents, and audit exports — ready for day-to-day ops and regulatory review.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40"
            >
              Start free workspace
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white backdrop-blur"
            >
              Sign in to existing org
            </Link>
          </div>
        </section>

        <section className="mt-16 grid gap-4 md:grid-cols-3">
          {capabilities.map((item) => (
            <article key={item.title} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
              <h2 className="text-lg font-semibold text-white">{item.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{item.body}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
};
