import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate, humanizeEnum } from '../../lib/utils';
import type { Pilot, PilotCertification } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ExpirationBadge } from '../../components/ExpirationBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';

interface CertFormValues {
  type: string;
  certNumber?: string;
  issuedAt?: string;
  expiresAt?: string;
  issuingBody?: string;
  documentUrl?: string;
}

export const PilotDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [showCert, setShowCert] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PilotCertification | null>(null);

  const pilotQuery = useQuery({
    queryKey: ['pilots', id],
    enabled: Boolean(id),
    queryFn: async () => (await api.get<Pilot>(`/pilots/${id}`)).data,
  });

  const { register, handleSubmit, reset } = useForm<CertFormValues>({
    defaultValues: { type: '', certNumber: '', issuedAt: '', expiresAt: '', issuingBody: '', documentUrl: '' },
  });

  const addCertMutation = useMutation({
    mutationFn: async (payload: CertFormValues) => api.post(`/pilots/${id}/certifications`, payload),
    onSuccess: () => {
      toast.success('Certification added');
      queryClient.invalidateQueries({ queryKey: ['pilots', id] });
      queryClient.invalidateQueries({ queryKey: ['pilots'] });
      setShowCert(false);
      reset();
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to add certification'),
  });

  const deleteCertMutation = useMutation({
    mutationFn: async (certId: string) => api.delete(`/pilots/${id}/certifications/${certId}`),
    onSuccess: () => {
      toast.success('Certification removed');
      queryClient.invalidateQueries({ queryKey: ['pilots', id] });
      queryClient.invalidateQueries({ queryKey: ['pilots'] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to remove certification'),
  });

  if (pilotQuery.isLoading) return <LoadingSpinner label="Loading pilot" />;
  if (pilotQuery.isError || !pilotQuery.data) {
    return (
      <ErrorState
        title="Pilot not found"
        action={
          <Link to="/pilots" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white">
            Back to pilots
          </Link>
        }
      />
    );
  }

  const pilot = pilotQuery.data;
  const certifications = pilot.certifications ?? [];

  return (
    <div>
      <PageHeader
        title={pilot.name}
        description={`${pilot.email} · ${humanizeEnum(pilot.status)}`}
        action={
          <Link to="/pilots" className="rounded-xl border border-slate-200 px-4 py-3 text-sm">
            Back
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Part 107', value: pilot.part107CertNumber || '—', date: pilot.part107ExpiresAt },
          { label: 'Medical', value: formatDate(pilot.medicalExpiresAt), date: pilot.medicalExpiresAt },
          { label: 'Recurrent training', value: formatDate(pilot.recurrentTrainingDue), date: pilot.recurrentTrainingDue },
          { label: 'Flight review', value: formatDate(pilot.flightReviewDue), date: pilot.flightReviewDue },
          { label: 'Training completed', value: formatDate(pilot.trainingCompletedAt) },
          { label: 'Phone', value: pilot.phone || '—' },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{item.label}</p>
            <p className="mt-2 text-sm font-medium text-slate-900">{item.value}</p>
            {'date' in item && item.date && (
              <div className="mt-2">
                <ExpirationBadge date={item.date} />
              </div>
            )}
          </div>
        ))}
      </div>

      {pilot.notes && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Notes</p>
          <p className="mt-2 text-sm text-slate-700">{pilot.notes}</p>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Certifications</h2>
        {canWrite && (
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => setShowCert(true)}>
            Add certification
          </button>
        )}
      </div>

      {!certifications.length ? (
        <div className="mt-4">
          <EmptyState title="No certifications" description="Add Part 107, medical, or training certificates for this pilot." />
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Issued</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {certifications.map((cert) => (
                <tr key={cert.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">{cert.type}</td>
                  <td className="px-4 py-3">{cert.certNumber || '—'}</td>
                  <td className="px-4 py-3">{formatDate(cert.issuedAt)}</td>
                  <td className="px-4 py-3">
                    <div>{formatDate(cert.expiresAt)}</div>
                    <div className="mt-1">
                      <ExpirationBadge date={cert.expiresAt} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {canWrite && (
                      <button className="text-red-600" onClick={() => setPendingDelete(cert)}>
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

      <Modal open={showCert} onClose={() => setShowCert(false)} title="Add certification">
        <form
          className="grid gap-4 md:grid-cols-2"
          onSubmit={handleSubmit((values) =>
            addCertMutation.mutate({
              ...values,
              certNumber: values.certNumber || undefined,
              issuedAt: values.issuedAt || undefined,
              expiresAt: values.expiresAt || undefined,
              issuingBody: values.issuingBody || undefined,
              documentUrl: values.documentUrl || undefined,
            }),
          )}
        >
          <input className="rounded-xl border px-4 py-3" placeholder="Type" {...register('type', { required: true })} />
          <input className="rounded-xl border px-4 py-3" placeholder="Certificate number" {...register('certNumber')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('issuedAt')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('expiresAt')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Issuing body" {...register('issuingBody')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Document URL" {...register('documentUrl')} />
          <div className="flex justify-end gap-3 md:col-span-2">
            <button type="button" className="rounded-xl border px-4 py-3" onClick={() => setShowCert(false)}>
              Cancel
            </button>
            <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={addCertMutation.isPending}>
              {addCertMutation.isPending ? 'Saving...' : 'Add certification'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteCertMutation.mutate(pendingDelete.id)}
        loading={deleteCertMutation.isPending}
        description={`Remove ${pendingDelete?.type}?`}
      />
    </div>
  );
};
