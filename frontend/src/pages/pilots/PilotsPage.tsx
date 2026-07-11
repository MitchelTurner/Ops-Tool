import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate, humanizeEnum } from '../../lib/utils';
import type { Pilot } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ExpirationBadge } from '../../components/ExpirationBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { PilotFormModal } from './PilotFormModal';

export const PilotsPage = () => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [selected, setSelected] = useState<Pilot | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Pilot | null>(null);

  const pilotsQuery = useQuery({
    queryKey: ['pilots'],
    queryFn: async () => (await api.get<Pilot[]>('/pilots')).data,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: Partial<Pilot>) =>
      selected ? api.patch(`/pilots/${selected.id}`, payload) : api.post('/pilots', payload),
    onSuccess: () => {
      toast.success(selected ? 'Pilot updated' : 'Pilot created');
      queryClient.invalidateQueries({ queryKey: ['pilots'] });
      setSelected(null);
      setShowForm(false);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Save failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/pilots/${id}`),
    onSuccess: () => {
      toast.success('Pilot deleted');
      queryClient.invalidateQueries({ queryKey: ['pilots'] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Delete failed'),
  });

  if (pilotsQuery.isLoading) return <LoadingSpinner label="Loading pilots" />;
  if (pilotsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load pilots"
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => pilotsQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  const items = pilotsQuery.data ?? [];

  return (
    <div>
      <PageHeader
        title="Pilots"
        description="Track operational currency, certificates, and training readiness."
        action={
          canWrite ? (
            <button
              className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => {
                setSelected(null);
                setShowForm(true);
              }}
            >
              Add pilot
            </button>
          ) : undefined
        }
      />

      {!items.length ? (
        <EmptyState
          title="No pilots yet"
          description="Add pilots to link flight logs and track Part 107 / medical currency."
          action={
            canWrite ? (
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowForm(true)}>
                Add pilot
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Pilot</th>
                <th className="px-4 py-3">Part 107</th>
                <th className="px-4 py-3">Medical</th>
                <th className="px-4 py-3">Recurrent Training</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((pilot) => (
                <tr key={pilot.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <Link className="font-medium text-brand-500 hover:underline" to={`/pilots/${pilot.id}`}>
                      {pilot.name}
                    </Link>
                    <div className="text-xs text-slate-400">{pilot.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{pilot.part107CertNumber || '—'}</div>
                    <div className="mt-1">
                      <ExpirationBadge date={pilot.part107ExpiresAt} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{formatDate(pilot.medicalExpiresAt)}</div>
                    <div className="mt-1">
                      <ExpirationBadge date={pilot.medicalExpiresAt} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{formatDate(pilot.recurrentTrainingDue)}</div>
                    <div className="mt-1">
                      <ExpirationBadge date={pilot.recurrentTrainingDue} />
                    </div>
                  </td>
                  <td className="px-4 py-3">{humanizeEnum(pilot.status)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-3">
                      <Link className="text-slate-700" to={`/pilots/${pilot.id}`}>
                        View
                      </Link>
                      {canWrite && (
                        <>
                          <button
                            className="text-brand-500"
                            onClick={() => {
                              setSelected(pilot);
                              setShowForm(true);
                            }}
                          >
                            Edit
                          </button>
                          <button className="text-red-600" onClick={() => setPendingDelete(pilot)}>
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PilotFormModal
        open={showForm}
        initial={selected}
        onClose={() => {
          setSelected(null);
          setShowForm(false);
        }}
        onSubmit={(values) => saveMutation.mutate(values as Partial<Pilot>)}
        loading={saveMutation.isPending}
      />
      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
};
