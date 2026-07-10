import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../lib/api';
import { formatDate } from '../../lib/utils';
import type { Aircraft, DocumentRecord, FlightLog, MaintenanceRecord, Pilot } from '../../types';
import { ExpirationBadge } from '../../components/ExpirationBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';

export const DashboardPage = () => {
  const aircraftQuery = useQuery({ queryKey: ['aircraft'], queryFn: async () => (await api.get<Aircraft[]>('/aircraft')).data });
  const flightsQuery = useQuery({ queryKey: ['flights'], queryFn: async () => (await api.get<FlightLog[]>('/flights')).data });
  const pilotsQuery = useQuery({ queryKey: ['pilots'], queryFn: async () => (await api.get<Pilot[]>('/pilots')).data });
  const documentsQuery = useQuery({ queryKey: ['documents'], queryFn: async () => (await api.get<DocumentRecord[]>('/documents')).data });
  const maintenanceQuery = useQuery({ queryKey: ['maintenance'], queryFn: async () => (await api.get<MaintenanceRecord[]>('/maintenance')).data });

  const isLoading = [aircraftQuery, flightsQuery, pilotsQuery, documentsQuery, maintenanceQuery].some((query) => query.isLoading);
  if (isLoading) return <LoadingSpinner label="Loading dashboard" />;

  const aircraft = aircraftQuery.data ?? [];
  const flights = flightsQuery.data ?? [];
  const pilots = pilotsQuery.data ?? [];
  const documents = documentsQuery.data ?? [];
  const maintenance = maintenanceQuery.data ?? [];

  const flightsThisMonth = flights.filter((flight) => new Date(flight.date).getMonth() === new Date().getMonth()).length;
  const activePilots = pilots.filter((pilot) => pilot.status === 'ACTIVE').length;

  const expirationItems = [
    ...pilots.flatMap((pilot) => [
      { label: `${pilot.name} Part 107`, date: pilot.part107ExpiresAt },
      { label: `${pilot.name} recurrent training`, date: pilot.recurrentTrainingDue },
    ]),
    ...documents.map((document) => ({ label: `${document.category}: ${document.name}`, date: document.expiresAt })),
    ...maintenance.map((record) => ({ label: `${record.aircraft?.registrationNumber || 'Aircraft'} ${record.type}`, date: record.nextDueAt })),
  ]
    .filter((item) => item.date)
    .sort((a, b) => new Date(a.date as string).getTime() - new Date(b.date as string).getTime())
    .slice(0, 8);

  const flightChart = useMemo(() => {
    const buckets = new Map<string, number>();
    flights.forEach((flight) => {
      const month = new Date(flight.date).toLocaleString('default', { month: 'short' });
      buckets.set(month, (buckets.get(month) || 0) + 1);
    });
    return Array.from(buckets.entries()).map(([month, total]) => ({ month, total }));
  }, [flights]);

  return (
    <div>
      <PageHeader title="Dashboard" description="Monitor aircraft readiness, pilot currency, and compliance posture." />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: 'Aircraft', value: aircraft.length },
          { label: 'Flights this month', value: flightsThisMonth },
          { label: 'Active pilots', value: activePilots },
          { label: 'Upcoming expirations', value: expirationItems.length },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Recent Flight Logs</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="pb-2">Date</th><th className="pb-2">Aircraft</th><th className="pb-2">Pilot</th><th className="pb-2">Location</th><th className="pb-2">Duration</th>
                </tr>
              </thead>
              <tbody>
                {flights.slice(0, 8).map((flight) => (
                  <tr key={flight.id} className="border-t border-slate-100">
                    <td className="py-3">{formatDate(flight.date)}</td>
                    <td>{flight.aircraft?.registrationNumber || '—'}</td>
                    <td>{flight.pilot?.name || 'Unassigned'}</td>
                    <td>{flight.location}</td>
                    <td>{flight.duration} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Expiration Alerts</h2>
          <div className="mt-4 space-y-3">
            {expirationItems.length ? expirationItems.map((item) => (
              <div key={`${item.label}-${item.date}`} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">{item.label}</p>
                  <ExpirationBadge date={item.date} />
                </div>
                <p className="mt-1 text-xs text-slate-500">Due {formatDate(item.date)}</p>
              </div>
            )) : <p className="text-sm text-slate-500">No near-term expirations found.</p>}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Flights per Month</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={flightChart}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="total" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
