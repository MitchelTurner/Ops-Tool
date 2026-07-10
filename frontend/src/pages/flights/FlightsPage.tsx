import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate } from '../../lib/utils';
import type { Aircraft, FlightLog, Pilot } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { CsvImportModal } from './CsvImportModal';
import { FlightFormModal } from './FlightFormModal';

export const FlightsPage = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<FlightLog | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<FlightLog | null>(null);
  const [filters, setFilters] = useState({ startDate: '', endDate: '', aircraftId: '', pilotId: '', page: 1 });

  const aircraftQuery = useQuery({ queryKey: ['aircraft'], queryFn: async () => (await api.get<Aircraft[]>('/aircraft')).data });
  const pilotsQuery = useQuery({ queryKey: ['pilots'], queryFn: async () => (await api.get<Pilot[]>('/pilots')).data });
  const flightsQuery = useQuery({
    queryKey: ['flights', filters.startDate, filters.endDate, filters.aircraftId, filters.pilotId],
    queryFn: async () => (await api.get<FlightLog[]>('/flights', { params: filters })).data,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: Partial<FlightLog>) => {
      if (selected) return api.patch(`/flights/${selected.id}`, payload);
      return api.post('/flights', payload);
    },
    onSuccess: () => {
      toast.success(selected ? 'Flight updated' : 'Flight created');
      queryClient.invalidateQueries({ queryKey: ['flights'] });
      setShowForm(false);
      setSelected(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/flights/${id}`),
    onSuccess: () => {
      toast.success('Flight deleted');
      queryClient.invalidateQueries({ queryKey: ['flights'] });
      setPendingDelete(null);
    },
  });

  const importMutation = useMutation({
    mutationFn: async (payload: { file: File; aircraftId: string; pilotId?: string; flightType: string; purpose?: string; location?: string }) => {
      const formData = new FormData();
      formData.append('file', payload.file);
      formData.append('aircraftId', payload.aircraftId);
      if (payload.pilotId) formData.append('pilotId', payload.pilotId);
      formData.append('flightType', payload.flightType);
      if (payload.purpose) formData.append('purpose', payload.purpose);
      if (payload.location) formData.append('location', payload.location);
      return api.post('/flights/import-csv', formData);
    },
    onSuccess: (response) => {
      toast.success(`Imported ${response.data.imported} flights`);
      queryClient.invalidateQueries({ queryKey: ['flights'] });
      setShowImport(false);
    },
  });

  const pageSize = 10;
  const paginatedFlights = useMemo(() => {
    const flights = flightsQuery.data ?? [];
    const start = (filters.page - 1) * pageSize;
    return flights.slice(start, start + pageSize);
  }, [filters.page, flightsQuery.data]);

  if ([aircraftQuery, pilotsQuery, flightsQuery].some((query) => query.isLoading)) return <LoadingSpinner label="Loading flights" />;

  const totalPages = Math.max(1, Math.ceil((flightsQuery.data?.length || 0) / pageSize));

  return (
    <div>
      <PageHeader
        title="Flight Logs"
        description="Maintain immutable operational history with telemetry imports and pilot linkage."
        action={<div className="flex gap-3"><button className="rounded-xl border border-slate-200 px-4 py-3 text-sm" onClick={() => setShowImport(true)}>Import CSV</button><button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => { setSelected(null); setShowForm(true); }}>New flight</button></div>}
      />

      <div className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <input type="date" className="rounded-xl border px-4 py-3" value={filters.startDate} onChange={(event) => setFilters((current) => ({ ...current, startDate: event.target.value, page: 1 }))} />
        <input type="date" className="rounded-xl border px-4 py-3" value={filters.endDate} onChange={(event) => setFilters((current) => ({ ...current, endDate: event.target.value, page: 1 }))} />
        <select className="rounded-xl border px-4 py-3" value={filters.aircraftId} onChange={(event) => setFilters((current) => ({ ...current, aircraftId: event.target.value, page: 1 }))}>
          <option value="">All aircraft</option>
          {(aircraftQuery.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.registrationNumber}</option>)}
        </select>
        <select className="rounded-xl border px-4 py-3" value={filters.pilotId} onChange={(event) => setFilters((current) => ({ ...current, pilotId: event.target.value, page: 1 }))}>
          <option value="">All pilots</option>
          {(pilotsQuery.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th><th className="px-4 py-3">Aircraft</th><th className="px-4 py-3">Pilot</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedFlights.map((flight) => (
              <tr key={flight.id} className="border-t border-slate-100">
                <td className="px-4 py-3">{formatDate(flight.date)}</td>
                <td className="px-4 py-3">{flight.aircraft?.registrationNumber || '—'}</td>
                <td className="px-4 py-3">{flight.pilot?.name || 'Unassigned'}</td>
                <td className="px-4 py-3">{flight.flightType}</td>
                <td className="px-4 py-3">{flight.location}</td>
                <td className="px-4 py-3"><div className="flex gap-3"><button className="text-brand-500" onClick={() => { setSelected(flight); setShowForm(true); }}>Edit</button><button className="text-red-600" onClick={() => setPendingDelete(flight)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>Page {filters.page} of {totalPages}</span>
        <div className="flex gap-2">
          <button className="rounded-lg border px-3 py-2" disabled={filters.page === 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}>Previous</button>
          <button className="rounded-lg border px-3 py-2" disabled={filters.page === totalPages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}>Next</button>
        </div>
      </div>

      <FlightFormModal open={showForm} initial={selected} aircraft={aircraftQuery.data ?? []} pilots={pilotsQuery.data ?? []} onClose={() => { setShowForm(false); setSelected(null); }} onSubmit={(values) => saveMutation.mutate(values as Partial<FlightLog>)} loading={saveMutation.isPending} />
      <CsvImportModal open={showImport} aircraft={aircraftQuery.data ?? []} pilots={pilotsQuery.data ?? []} onClose={() => setShowImport(false)} onSubmit={(payload) => importMutation.mutate(payload)} loading={importMutation.isPending} />
      <ConfirmDeleteModal open={Boolean(pendingDelete)} onCancel={() => setPendingDelete(null)} onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)} loading={deleteMutation.isPending} description={`Delete flight log from ${pendingDelete ? formatDate(pendingDelete.date) : ''}?`} />
    </div>
  );
};
