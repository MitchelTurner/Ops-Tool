import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate, humanizeEnum } from '../../lib/utils';
import type { Aircraft, AircraftEquipage, EquipageType } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ExpirationBadge } from '../../components/ExpirationBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';

interface EquipageFormValues {
  type: EquipageType;
  name: string;
  serialNumber?: string;
  manufacturer?: string;
  installedAt?: string;
  expiresAt?: string;
  notes?: string;
}

export const AircraftDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [showEquipage, setShowEquipage] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AircraftEquipage | null>(null);

  const aircraftQuery = useQuery({
    queryKey: ['aircraft', id],
    enabled: Boolean(id),
    queryFn: async () => (await api.get<Aircraft>(`/aircraft/${id}`)).data,
  });

  const { register, handleSubmit, reset } = useForm<EquipageFormValues>({
    defaultValues: { type: 'REMOTE_ID', name: '', serialNumber: '', manufacturer: '', installedAt: '', expiresAt: '', notes: '' },
  });

  const addEquipageMutation = useMutation({
    mutationFn: async (payload: EquipageFormValues) => api.post(`/aircraft/${id}/equipage`, payload),
    onSuccess: () => {
      toast.success('Equipage added');
      queryClient.invalidateQueries({ queryKey: ['aircraft', id] });
      setShowEquipage(false);
      reset();
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to add equipage'),
  });

  const deleteEquipageMutation = useMutation({
    mutationFn: async (equipageId: string) => api.delete(`/aircraft/${id}/equipage/${equipageId}`),
    onSuccess: () => {
      toast.success('Equipage removed');
      queryClient.invalidateQueries({ queryKey: ['aircraft', id] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to remove equipage'),
  });

  if (aircraftQuery.isLoading) return <LoadingSpinner label="Loading aircraft" />;
  if (aircraftQuery.isError || !aircraftQuery.data) {
    return (
      <ErrorState
        title="Aircraft not found"
        action={
          <Link to="/aircraft" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white">
            Back to aircraft
          </Link>
        }
      />
    );
  }

  const aircraft = aircraftQuery.data;
  const equipage = aircraft.equipage ?? [];

  return (
    <div>
      <PageHeader
        title={`${aircraft.registrationNumber}`}
        description={`${aircraft.make} ${aircraft.model}${aircraft.nickname ? ` · ${aircraft.nickname}` : ''}`}
        action={
          <Link to="/aircraft" className="rounded-xl border border-slate-200 px-4 py-3 text-sm">
            Back
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Serial', value: aircraft.serialNumber },
          { label: 'Status', value: humanizeEnum(aircraft.status) },
          { label: 'Purchase date', value: formatDate(aircraft.purchaseDate) },
          { label: 'Remote ID serial', value: aircraft.remoteIdSerial || '—' },
          { label: 'DAA system', value: aircraft.daaSystem || '—' },
          { label: 'Flights logged', value: String(aircraft._count?.flightLogs ?? '—') },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{item.label}</p>
            <p className="mt-2 text-sm font-medium text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Equipage</h2>
        {canWrite && (
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => setShowEquipage(true)}>
            Add equipage
          </button>
        )}
      </div>

      {!equipage.length ? (
        <div className="mt-4">
          <EmptyState title="No equipage recorded" description="Track Remote ID modules, DAA, parachutes, and other installed systems." />
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Serial</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {equipage.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">{humanizeEnum(item.type)}</td>
                  <td className="px-4 py-3">{item.name}</td>
                  <td className="px-4 py-3">{item.serialNumber || '—'}</td>
                  <td className="px-4 py-3">
                    <div>{formatDate(item.expiresAt)}</div>
                    <div className="mt-1">
                      <ExpirationBadge date={item.expiresAt} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {canWrite && (
                      <button className="text-red-600" onClick={() => setPendingDelete(item)}>
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showEquipage} onClose={() => setShowEquipage(false)} title="Add equipage">
        <form
          className="grid gap-4 md:grid-cols-2"
          onSubmit={handleSubmit((values) =>
            addEquipageMutation.mutate({
              ...values,
              serialNumber: values.serialNumber || undefined,
              manufacturer: values.manufacturer || undefined,
              installedAt: values.installedAt || undefined,
              expiresAt: values.expiresAt || undefined,
              notes: values.notes || undefined,
            }),
          )}
        >
          <select className="rounded-xl border px-4 py-3" {...register('type')}>
            {(['REMOTE_ID', 'DAA', 'ADS_B', 'PARACHUTE', 'LIGHTING', 'OTHER'] as EquipageType[]).map((value) => (
              <option key={value} value={value}>
                {humanizeEnum(value)}
              </option>
            ))}
          </select>
          <input className="rounded-xl border px-4 py-3" placeholder="Name" {...register('name', { required: true })} />
          <input className="rounded-xl border px-4 py-3" placeholder="Serial number" {...register('serialNumber')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Manufacturer" {...register('manufacturer')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('installedAt')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('expiresAt')} />
          <textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={2} placeholder="Notes" {...register('notes')} />
          <div className="flex justify-end gap-3 md:col-span-2">
            <button type="button" className="rounded-xl border px-4 py-3" onClick={() => setShowEquipage(false)}>
              Cancel
            </button>
            <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={addEquipageMutation.isPending}>
              {addEquipageMutation.isPending ? 'Saving...' : 'Add equipage'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteEquipageMutation.mutate(pendingDelete.id)}
        loading={deleteEquipageMutation.isPending}
        description={`Remove ${pendingDelete?.name}?`}
      />
    </div>
  );
};
