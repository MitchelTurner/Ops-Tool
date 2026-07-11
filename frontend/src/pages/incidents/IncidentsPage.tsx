import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate, humanizeEnum } from '../../lib/utils';
import type { Aircraft, Incident, Pilot } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { IncidentFormModal, type IncidentFormValues } from './IncidentFormModal';

export const IncidentsPage = () => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [selected, setSelected] = useState<Incident | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Incident | null>(null);

  const incidentsQuery = useQuery({
    queryKey: ['incidents'],
    queryFn: async () => (await api.get<Incident[]>('/incidents')).data,
  });
  const aircraftQuery = useQuery({
    queryKey: ['aircraft'],
    queryFn: async () => (await api.get<Aircraft[]>('/aircraft')).data,
  });
  const pilotsQuery = useQuery({
    queryKey: ['pilots'],
    queryFn: async () => (await api.get<Pilot[]>('/pilots')).data,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: IncidentFormValues) => {
      if (selected) return api.patch(`/incidents/${selected.id}`, payload);
      return api.post('/incidents', payload);
    },
    onSuccess: () => {
      toast.success(selected ? 'Incident updated' : 'Incident reported');
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      setShowForm(false);
      setSelected(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Save failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/incidents/${id}`),
    onSuccess: () => {
      toast.success('Incident deleted');
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Delete failed'),
  });

  if (incidentsQuery.isLoading) return <LoadingSpinner label="Loading incidents" />;
  if (incidentsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load incidents"
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => incidentsQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  const items = incidentsQuery.data ?? [];

  return (
    <div>
      <PageHeader
        title="Incidents"
        description="Document operational anomalies, severity, and corrective actions."
        action={
          canWrite ? (
            <button
              className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => {
                setSelected(null);
                setShowForm(true);
              }}
            >
              Report incident
            </button>
          ) : undefined
        }
      />

      {!items.length ? (
        <EmptyState
          title="No incidents recorded"
          description="Report safety events and link them to aircraft, pilots, or flight logs."
          action={
            canWrite ? (
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowForm(true)}>
                Report incident
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Incident</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Occurred</th>
                <th className="px-4 py-3">Aircraft</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <div className="font-medium">{item.title}</div>
                    <div className="line-clamp-1 text-xs text-slate-400">{item.description}</div>
                  </td>
                  <td className="px-4 py-3">{humanizeEnum(item.severity)}</td>
                  <td className="px-4 py-3">{humanizeEnum(item.status)}</td>
                  <td className="px-4 py-3">{formatDate(item.occurredAt)}</td>
                  <td className="px-4 py-3">{item.aircraft?.registrationNumber || '—'}</td>
                  <td className="px-4 py-3">
                    {canWrite && (
                      <div className="flex gap-3">
                        <button
                          className="text-brand-500"
                          onClick={() => {
                            setSelected(item);
                            setShowForm(true);
                          }}
                        >
                          Edit
                        </button>
                        <button className="text-red-600" onClick={() => setPendingDelete(item)}>
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <IncidentFormModal
        open={showForm}
        initial={selected}
        aircraft={aircraftQuery.data ?? []}
        pilots={pilotsQuery.data ?? []}
        onClose={() => {
          setShowForm(false);
          setSelected(null);
        }}
        onSubmit={(values) => saveMutation.mutate(values)}
        loading={saveMutation.isPending}
      />
      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)}
        loading={deleteMutation.isPending}
        description={`Delete incident "${pendingDelete?.title}"?`}
      />
    </div>
  );
};
