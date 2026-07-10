import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import type { Aircraft } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { AircraftFormModal } from './AircraftFormModal';

export const AircraftPage = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Aircraft | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Aircraft | null>(null);

  const aircraftQuery = useQuery({ queryKey: ['aircraft'], queryFn: async () => (await api.get<Aircraft[]>('/aircraft')).data });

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
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/aircraft/${id}`),
    onSuccess: () => {
      toast.success('Aircraft deleted');
      queryClient.invalidateQueries({ queryKey: ['aircraft'] });
      setPendingDelete(null);
    },
  });

  if (aircraftQuery.isLoading) return <LoadingSpinner label="Loading aircraft" />;

  return (
    <div>
      <PageHeader
        title="Aircraft"
        description="Track registrations, lifecycle status, and fleet readiness."
        action={<button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => { setSelected(null); setShowForm(true); }}>Add aircraft</button>}
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-3">Registration</th><th className="px-4 py-3">Aircraft</th><th className="px-4 py-3">Serial</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(aircraftQuery.data ?? []).map((aircraft) => (
              <tr key={aircraft.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium">{aircraft.registrationNumber}</td>
                <td className="px-4 py-3">{aircraft.make} {aircraft.model}<div className="text-xs text-slate-400">{aircraft.nickname || 'No nickname'}</div></td>
                <td className="px-4 py-3">{aircraft.serialNumber}</td>
                <td className="px-4 py-3">{aircraft.status}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    <button className="text-brand-500" onClick={() => { setSelected(aircraft); setShowForm(true); }}>Edit</button>
                    <button className="text-red-600" onClick={() => setPendingDelete(aircraft)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AircraftFormModal open={showForm} initial={selected} onClose={() => { setShowForm(false); setSelected(null); }} onSubmit={(values) => saveMutation.mutate(values)} loading={saveMutation.isPending} />
      <ConfirmDeleteModal open={Boolean(pendingDelete)} onCancel={() => setPendingDelete(null)} onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)} loading={deleteMutation.isPending} description={`Delete ${pendingDelete?.registrationNumber}?`} />
    </div>
  );
};
