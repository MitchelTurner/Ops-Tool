import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { daysUntil, formatDate, humanizeEnum } from '../../lib/utils';
import type { Aircraft, MaintenanceRecord } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { MaintenanceFormModal } from './MaintenanceFormModal';

export const MaintenancePage = () => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [selected, setSelected] = useState<MaintenanceRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MaintenanceRecord | null>(null);
  const maintenanceQuery = useQuery({
    queryKey: ['maintenance'],
    queryFn: async () => (await api.get<MaintenanceRecord[]>('/maintenance')).data,
  });
  const aircraftQuery = useQuery({
    queryKey: ['aircraft'],
    queryFn: async () => (await api.get<Aircraft[]>('/aircraft')).data,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: Partial<MaintenanceRecord>) =>
      selected ? api.patch(`/maintenance/${selected.id}`, payload) : api.post('/maintenance', payload),
    onSuccess: () => {
      toast.success(selected ? 'Maintenance updated' : 'Maintenance created');
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      setSelected(null);
      setShowForm(false);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Save failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/maintenance/${id}`),
    onSuccess: () => {
      toast.success('Maintenance deleted');
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Delete failed'),
  });

  const grouped = useMemo(() => {
    const groups = new Map<string, MaintenanceRecord[]>();
    (maintenanceQuery.data ?? []).forEach((record) => {
      const key = record.aircraft?.registrationNumber || 'Unassigned';
      groups.set(key, [...(groups.get(key) || []), record]);
    });
    return Array.from(groups.entries());
  }, [maintenanceQuery.data]);

  if ([maintenanceQuery, aircraftQuery].some((query) => query.isLoading)) {
    return <LoadingSpinner label="Loading maintenance" />;
  }
  if (maintenanceQuery.isError) {
    return (
      <ErrorState
        title="Unable to load maintenance"
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => maintenanceQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Maintenance"
        description="Track inspections, firmware updates, and future due dates by aircraft."
        action={
          canWrite ? (
            <button
              className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => {
                setSelected(null);
                setShowForm(true);
              }}
            >
              Add maintenance
            </button>
          ) : undefined
        }
      />

      {!grouped.length ? (
        <EmptyState
          title="No maintenance records"
          description="Log inspections and upcoming due dates to stay audit-ready."
          action={
            canWrite ? (
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowForm(true)}>
                Add maintenance
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([registration, records]) => (
            <div key={registration} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-lg font-semibold">{registration}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 text-left text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Performed</th>
                      <th className="px-4 py-3">Next Due</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => {
                      const days = daysUntil(record.nextDueAt);
                      const tone =
                        days !== null && days < 0
                          ? 'text-red-600'
                          : days !== null && days <= 30
                            ? 'text-amber-600'
                            : 'text-emerald-600';
                      return (
                        <tr key={record.id} className="border-t border-slate-100">
                          <td className="px-4 py-3">
                            {humanizeEnum(record.type)}
                            <div className="text-xs text-slate-400">{record.description}</div>
                          </td>
                          <td className="px-4 py-3">{formatDate(record.performedAt)}</td>
                          <td className="px-4 py-3">{formatDate(record.nextDueAt)}</td>
                          <td className={`px-4 py-3 font-medium ${tone}`}>{days === null ? 'N/A' : `${days} days`}</td>
                          <td className="px-4 py-3">
                            {canWrite && (
                              <div className="flex gap-3">
                                <button
                                  className="text-brand-500"
                                  onClick={() => {
                                    setSelected(record);
                                    setShowForm(true);
                                  }}
                                >
                                  Edit
                                </button>
                                <button className="text-red-600" onClick={() => setPendingDelete(record)}>
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      <MaintenanceFormModal
        open={showForm}
        initial={selected}
        aircraft={aircraftQuery.data ?? []}
        onClose={() => {
          setSelected(null);
          setShowForm(false);
        }}
        onSubmit={(values) => saveMutation.mutate(values as Partial<MaintenanceRecord>)}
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
