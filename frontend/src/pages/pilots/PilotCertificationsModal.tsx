import { useForm } from 'react-hook-form';
import { formatDate } from '../../lib/utils';
import type { Pilot, PilotCertification } from '../../types';

interface FormValues {
  type: string;
  certNumber?: string;
  issuedAt?: string;
  expiresAt?: string;
  issuingBody?: string;
  documentUrl?: string;
}

export const PilotCertificationsModal = ({ open, pilot, certifications, loading, onClose, onSubmit }: { open: boolean; pilot?: Pilot | null; certifications: PilotCertification[]; loading?: boolean; onClose: () => void; onSubmit: (values: FormValues) => void; }) => {
  const { register, handleSubmit, reset } = useForm<FormValues>({ defaultValues: { type: '', certNumber: '', issuedAt: '', expiresAt: '', issuingBody: '', documentUrl: '' } });
  if (!open || !pilot) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{pilot.name} certifications</h3><button className="text-sm text-slate-500" onClick={onClose}>Close</button></div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-4 py-3">Type</th><th className="px-4 py-3">Number</th><th className="px-4 py-3">Issued</th><th className="px-4 py-3">Expires</th></tr></thead><tbody>{certifications.map((certification) => <tr key={certification.id} className="border-t border-slate-100"><td className="px-4 py-3">{certification.type}</td><td className="px-4 py-3">{certification.certNumber || '—'}</td><td className="px-4 py-3">{formatDate(certification.issuedAt)}</td><td className="px-4 py-3">{formatDate(certification.expiresAt)}</td></tr>)}</tbody></table>
        </div>
        <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(async (values) => { await onSubmit(values); reset(); })}>
          <input className="rounded-xl border px-4 py-3" placeholder="Certification type" {...register('type')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Certificate number" {...register('certNumber')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('issuedAt')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('expiresAt')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Issuing body" {...register('issuingBody')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Document URL" {...register('documentUrl')} />
          <div className="md:col-span-2 flex justify-end"><button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>{loading ? 'Saving...' : 'Add certification'}</button></div>
        </form>
      </div>
    </div>
  );
};
