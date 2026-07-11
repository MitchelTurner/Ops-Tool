import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { humanizeEnum } from '../../lib/utils';
import type { Aircraft } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { AircraftFormModal } from './AircraftFormModal';

export const AircraftPage = () => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [selected, setSelected] = useState<Aircraft | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Aircraft | null>(null);

  const aircraftQuery = useQuery({
    queryKey: ['aircraft'],
    queryFn: async () => (await api.get<Aircraft[]>('/aircraft')).data,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: Partial<Aircraft>) => {
      if (selected) return (await api.patch(`/aircraft/${selected.id}`, payload)).data;
      return (await api.post('/aircraft', payload)).data;
    },
    onSuccess: () => {
      toast.success(selected ? 'Aircraft updated' : 'Aircraft added');
      queryClient.invalidateQueries({ queryKey: ['aircraft'] });
      setShowForm(false);
      setSelected(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Save failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/aircraft/${id}`),
    onSuccess: () => {
      toast.success('Aircraft deleted');
      queryClient.invalidateQueries({ queryKey: ['aircraft'] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Delete failed'),
  });

  if (aircraftQuery.isLoading) return <LoadingSpinner label="Loading aircraft" />;
  if (aircraftQuery.isError) {
    return (
      <ErrorState
        title="Unable to load aircraft"
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => aircraftQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  const items = aircraftQuery.data ?? [];

  return (
    <div>
      <PageHeader
        title="Aircraft"
        description="Track registrations, Remote ID, DAA, and fleet readiness."
        action={
          canWrite ? (
            <button
              className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => {
                setSelected(null);
                setShowForm(true);
              }}
            >
              Add aircraft
            </button>
          ) : undefined
        }
      />

      {!items.length ? (
        <EmptyState
          title="No aircraft yet"
          description="Add your first aircraft to start logging flights and maintenance."
          action={
            canWrite ? (
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowForm(true)}>
                Add aircraft
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Registration</th>
                <th className="px-4 py-3">Aircraft</th>
                <th className="px-4 py-3">Serial</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((aircraft) => (
                <tr key={aircraft.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium">
                    <Link className="text-brand-500 hover:underline" to={`/aircraft/${aircraft.id}`}>
                      {aircraft.registrationNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {aircraft.make} {aircraft.model}
                    <div className="text-xs text-slate-400">{aircraft.nickname || 'No nickname'}</div>
                  </td>
                  <td className="px-4 py-3">{aircraft.serialNumber}</td>
                  <td className="px-4 py-3">{humanizeEnum(aircraft.status)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-3">
                      <Link className="text-slate-700" to={`/aircraft/${aircraft.id}`}>
                        View
                      </Link>
                      {canWrite && (
                        <>
                          <button
                            className="text-brand-500"
                            onClick={() => {
                              setSelected(aircraft);
                              setShowForm(true);
                            }}
                          >
                            Edit
                          </button>
                          <button className="text-red-600" onClick={() => setPendingDelete(aircraft)}>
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

      <AircraftFormModal
        open={showForm}
        initial={selected}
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
        description={`Delete ${pendingDelete?.registrationNumber}?`}
      />
    </div>
  );
};
