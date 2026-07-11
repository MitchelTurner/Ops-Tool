import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate, humanizeEnum } from '../../lib/utils';
import type { Aircraft, Authorization, CsvImportResult, FlightLog, PaginatedFlights, Pilot } from '../../types';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { CsvImportModal } from './CsvImportModal';
import {
  AmendFlightModal,
  FlightDetailModal,
  FlightFormModal,
  SoftDeleteFlightModal,
  type FlightFormValues,
} from './FlightFormModal';

export const FlightsPage = () => {
  const queryClient = useQueryClient();
  const { canWrite, isOwner } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [viewFlight, setViewFlight] = useState<FlightLog | null>(null);
  const [amendFlight, setAmendFlight] = useState<FlightLog | null>(null);
  const [deleteFlight, setDeleteFlight] = useState<FlightLog | null>(null);
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    aircraftId: '',
    pilotId: '',
    page: 1,
    pageSize: 10,
  });

  const aircraftQuery = useQuery({
    queryKey: ['aircraft'],
    queryFn: async () => (await api.get<Aircraft[]>('/aircraft')).data,
  });
  const pilotsQuery = useQuery({
    queryKey: ['pilots'],
    queryFn: async () => (await api.get<Pilot[]>('/pilots')).data,
  });
  const authorizationsQuery = useQuery({
    queryKey: ['authorizations', 'active'],
    queryFn: async () => (await api.get<Authorization[]>('/authorizations/active')).data,
  });
  const flightsQuery = useQuery({
    queryKey: ['flights', filters],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        page: filters.page,
        pageSize: filters.pageSize,
      };
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.aircraftId) params.aircraftId = filters.aircraftId;
      if (filters.pilotId) params.pilotId = filters.pilotId;
      return (await api.get<PaginatedFlights>('/flights', { params })).data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: FlightFormValues) => api.post('/flights', payload),
    onSuccess: () => {
      toast.success('Flight created');
      queryClient.invalidateQueries({ queryKey: ['flights'] });
      setShowForm(false);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to create flight'),
  });

  const amendMutation = useMutation({
    mutationFn: async ({ id, amendment }: { id: string; amendment: string }) =>
      api.post(`/flights/${id}/amendments`, { amendment }),
    onSuccess: () => {
      toast.success('Amendment appended');
      queryClient.invalidateQueries({ queryKey: ['flights'] });
      setAmendFlight(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to amend flight'),
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) =>
      api.delete(`/flights/${id}`, { data: { reason } }),
    onSuccess: () => {
      toast.success('Flight soft-deleted');
      queryClient.invalidateQueries({ queryKey: ['flights'] });
      setDeleteFlight(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to delete flight'),
  });

  const importMutation = useMutation({
    mutationFn: async (payload: {
      file: File;
      aircraftId: string;
      pilotId?: string;
      flightType: string;
      purpose?: string;
      location?: string;
      authorizationId?: string;
    }) => {
      const formData = new FormData();
      formData.append('file', payload.file);
      formData.append('aircraftId', payload.aircraftId);
      if (payload.pilotId) formData.append('pilotId', payload.pilotId);
      formData.append('flightType', payload.flightType);
      if (payload.purpose) formData.append('purpose', payload.purpose);
      if (payload.location) formData.append('location', payload.location);
      if (payload.authorizationId) formData.append('authorizationId', payload.authorizationId);
      return (await api.post<CsvImportResult>('/flights/import-csv', formData)).data;
    },
    onSuccess: (result) => {
      setImportResult(result);
      toast.success(`Imported ${result.imported} flights${result.skipped ? ` (${result.skipped} skipped)` : ''}`);
      queryClient.invalidateQueries({ queryKey: ['flights'] });
      if (!result.errors.length) setShowImport(false);
    },
    onError: (error: any) => {
      const data = error.response?.data;
      if (data?.errors) {
        setImportResult({ imported: data.imported || 0, skipped: data.skipped || data.errors.length, errors: data.errors });
      }
      toast.error(data?.message || 'CSV import failed');
    },
  });

  if ([aircraftQuery, pilotsQuery, authorizationsQuery].some((query) => query.isLoading) && flightsQuery.isLoading) {
    return <LoadingSpinner label="Loading flights" />;
  }

  if (flightsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load flights"
        description="Check your connection and try again."
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => flightsQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  const page = flightsQuery.data;
  const flights = page?.items ?? [];
  const totalPages = page?.totalPages ?? 1;

  return (
    <div>
      <PageHeader
        title="Flight Logs"
        description="Immutable operational history with checklists, authorizations, and amendment notes."
        action={
          canWrite ? (
            <div className="flex gap-3">
              <button className="rounded-xl border border-slate-200 px-4 py-3 text-sm" onClick={() => { setImportResult(null); setShowImport(true); }}>
                Import CSV
              </button>
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowForm(true)}>
                New flight
              </button>
            </div>
          ) : undefined
        }
      />

      <div className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <input
          type="date"
          className="rounded-xl border px-4 py-3"
          value={filters.startDate}
          onChange={(event) => setFilters((current) => ({ ...current, startDate: event.target.value, page: 1 }))}
        />
        <input
          type="date"
          className="rounded-xl border px-4 py-3"
          value={filters.endDate}
          onChange={(event) => setFilters((current) => ({ ...current, endDate: event.target.value, page: 1 }))}
        />
        <select
          className="rounded-xl border px-4 py-3"
          value={filters.aircraftId}
          onChange={(event) => setFilters((current) => ({ ...current, aircraftId: event.target.value, page: 1 }))}
        >
          <option value="">All aircraft</option>
          {(aircraftQuery.data ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.registrationNumber}
            </option>
          ))}
        </select>
        <select
          className="rounded-xl border px-4 py-3"
          value={filters.pilotId}
          onChange={(event) => setFilters((current) => ({ ...current, pilotId: event.target.value, page: 1 }))}
        >
          <option value="">All pilots</option>
          {(pilotsQuery.data ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      {flightsQuery.isLoading ? (
        <LoadingSpinner label="Loading flights" />
      ) : !flights.length ? (
        <EmptyState
          title="No flight logs yet"
          description="Create a flight log or import telemetry from DJI / Autel CSV exports."
          action={
            canWrite ? (
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowForm(true)}>
                New flight
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Aircraft</th>
                  <th className="px-4 py-3">Pilot</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {flights.map((flight) => (
                  <tr key={flight.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">{formatDate(flight.date)}</td>
                    <td className="px-4 py-3">{flight.aircraft?.registrationNumber || '—'}</td>
                    <td className="px-4 py-3">{flight.pilot?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3">{humanizeEnum(flight.flightType)}</td>
                    <td className="px-4 py-3">{flight.location}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-3">
                        <button className="text-brand-500" onClick={() => setViewFlight(flight)}>
                          View
                        </button>
                        {canWrite && (
                          <button className="text-slate-700" onClick={() => setAmendFlight(flight)}>
                            Amend
                          </button>
                        )}
                        {isOwner && (
                          <button className="text-red-600" onClick={() => setDeleteFlight(flight)}>
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
            <span>
              Page {page?.page ?? filters.page} of {totalPages} · {page?.total ?? 0} total
            </span>
            <div className="flex gap-2">
              <button
                className="rounded-lg border px-3 py-2 disabled:opacity-50"
                disabled={filters.page <= 1}
                onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
              >
                Previous
              </button>
              <button
                className="rounded-lg border px-3 py-2 disabled:opacity-50"
                disabled={filters.page >= totalPages}
                onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      <FlightFormModal
        open={showForm}
        aircraft={aircraftQuery.data ?? []}
        pilots={pilotsQuery.data ?? []}
        authorizations={authorizationsQuery.data ?? []}
        onClose={() => setShowForm(false)}
        onSubmit={(values) => createMutation.mutate(values)}
        loading={createMutation.isPending}
      />
      <CsvImportModal
        open={showImport}
        aircraft={aircraftQuery.data ?? []}
        pilots={pilotsQuery.data ?? []}
        authorizations={authorizationsQuery.data ?? []}
        onClose={() => setShowImport(false)}
        onSubmit={(payload) => importMutation.mutate(payload)}
        loading={importMutation.isPending}
        lastResult={importResult}
      />
      <FlightDetailModal open={Boolean(viewFlight)} flight={viewFlight} onClose={() => setViewFlight(null)} />
      <AmendFlightModal
        open={Boolean(amendFlight)}
        onClose={() => setAmendFlight(null)}
        onSubmit={(amendment) => amendFlight && amendMutation.mutate({ id: amendFlight.id, amendment })}
        loading={amendMutation.isPending}
      />
      <SoftDeleteFlightModal
        open={Boolean(deleteFlight)}
        onClose={() => setDeleteFlight(null)}
        onSubmit={(reason) => deleteFlight && deleteMutation.mutate({ id: deleteFlight.id, reason })}
        loading={deleteMutation.isPending}
      />
    </div>
  );
};
