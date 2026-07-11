import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate } from '../../lib/utils';
import type { Pilot, PilotCertification } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { ExpirationBadge } from '../../components/ExpirationBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { PilotCertificationsModal } from './PilotCertificationsModal';
import { PilotFormModal } from './PilotFormModal';

export const PilotsPage = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Pilot | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Pilot | null>(null);
  const [certPilot, setCertPilot] = useState<Pilot | null>(null);

  const pilotsQuery = useQuery({ queryKey: ['pilots'], queryFn: async () => (await api.get<Pilot[]>('/pilots')).data });
  const certificationsQuery = useQuery({
    queryKey: ['pilot-certifications', certPilot?.id],
    enabled: Boolean(certPilot?.id),
    queryFn: async () => (await api.get<PilotCertification[]>(`/pilots/${certPilot?.id}/certifications`)).data,
  });

  const saveMutation = useMutation({ mutationFn: async (payload: Partial<Pilot>) => selected ? api.patch(`/pilots/${selected.id}`, payload) : api.post('/pilots', payload), onSuccess: () => { toast.success(selected ? 'Pilot updated' : 'Pilot created'); queryClient.invalidateQueries({ queryKey: ['pilots'] }); setSelected(null); setShowForm(false); } });
  const deleteMutation = useMutation({ mutationFn: async (id: string) => api.delete(`/pilots/${id}`), onSuccess: () => { toast.success('Pilot deleted'); queryClient.invalidateQueries({ queryKey: ['pilots'] }); setPendingDelete(null); } });
  const addCertificationMutation = useMutation({ mutationFn: async (payload: Record<string, string>) => api.post(`/pilots/${certPilot?.id}/certifications`, payload), onSuccess: () => { toast.success('Certification added'); queryClient.invalidateQueries({ queryKey: ['pilot-certifications', certPilot?.id] }); queryClient.invalidateQueries({ queryKey: ['pilots'] }); } });

  if (pilotsQuery.isLoading) return <LoadingSpinner label="Loading pilots" />;

  return (
    <div>
      <PageHeader title="Pilots" description="Track operational currency, certificates, and training readiness." action={<button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => { setSelected(null); setShowForm(true); }}>Add pilot</button>} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-4 py-3">Pilot</th><th className="px-4 py-3">Part 107</th><th className="px-4 py-3">Recurrent Training</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead><tbody>{(pilotsQuery.data ?? []).map((pilot) => <tr key={pilot.id} className="border-t border-slate-100"><td className="px-4 py-3"><div className="font-medium">{pilot.name}</div><div className="text-xs text-slate-400">{pilot.email}</div></td><td className="px-4 py-3"><div>{pilot.part107CertNumber || '—'}</div><div className="mt-1"><ExpirationBadge date={pilot.part107ExpiresAt} /></div></td><td className="px-4 py-3"><div>{formatDate(pilot.recurrentTrainingDue)}</div><div className="mt-1"><ExpirationBadge date={pilot.recurrentTrainingDue} /></div></td><td className="px-4 py-3">{pilot.status}</td><td className="px-4 py-3"><div className="flex flex-wrap gap-3"><button className="text-brand-500" onClick={() => { setSelected(pilot); setShowForm(true); }}>Edit</button><button className="text-slate-700" onClick={() => setCertPilot(pilot)}>Certifications</button><button className="text-red-600" onClick={() => setPendingDelete(pilot)}>Delete</button></div></td></tr>)}</tbody></table>
      </div>
      <PilotFormModal open={showForm} initial={selected} onClose={() => { setSelected(null); setShowForm(false); }} onSubmit={(values) => saveMutation.mutate(values as Partial<Pilot>)} loading={saveMutation.isPending} />
      <PilotCertificationsModal open={Boolean(certPilot)} pilot={certPilot} certifications={certificationsQuery.data ?? []} loading={addCertificationMutation.isPending} onClose={() => setCertPilot(null)} onSubmit={(values) => addCertificationMutation.mutate(values as unknown as Record<string, string>)} />
      <ConfirmDeleteModal open={Boolean(pendingDelete)} onCancel={() => setPendingDelete(null)} onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)} loading={deleteMutation.isPending} />
    </div>
  );
};
