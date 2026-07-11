import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { Pilot, PilotStatus } from '../../types';

interface FormValues {
  name: string;
  email: string;
  phone?: string;
  part107CertNumber?: string;
  part107ExpiresAt?: string;
  medicalExpiresAt?: string;
  trainingCompletedAt?: string;
  recurrentTrainingDue?: string;
  flightReviewDue?: string;
  notes?: string;
  status: PilotStatus;
}

export const PilotFormModal = ({ open, initial, onClose, onSubmit, loading }: { open: boolean; initial?: Pilot | null; onClose: () => void; onSubmit: (values: FormValues) => void; loading?: boolean; }) => {
  const { register, handleSubmit, reset } = useForm<FormValues>({ defaultValues: { name: '', email: '', phone: '', part107CertNumber: '', part107ExpiresAt: '', medicalExpiresAt: '', trainingCompletedAt: '', recurrentTrainingDue: '', flightReviewDue: '', notes: '', status: 'ACTIVE' } });
  useEffect(() => {
    if (initial) {
      reset({
        name: initial.name,
        email: initial.email,
        phone: initial.phone || '',
        part107CertNumber: initial.part107CertNumber || '',
        part107ExpiresAt: initial.part107ExpiresAt?.slice(0, 10) || '',
        medicalExpiresAt: initial.medicalExpiresAt?.slice(0, 10) || '',
        trainingCompletedAt: initial.trainingCompletedAt?.slice(0, 10) || '',
        recurrentTrainingDue: initial.recurrentTrainingDue?.slice(0, 10) || '',
        flightReviewDue: initial.flightReviewDue?.slice(0, 10) || '',
        notes: initial.notes || '',
        status: initial.status,
      });
    }
  }, [initial, reset]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl"><h3 className="text-lg font-semibold">{initial ? 'Edit pilot' : 'Add pilot'}</h3><form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}><input className="rounded-xl border px-4 py-3" placeholder="Name" {...register('name')} /><input className="rounded-xl border px-4 py-3" placeholder="Email" {...register('email')} /><input className="rounded-xl border px-4 py-3" placeholder="Phone" {...register('phone')} /><input className="rounded-xl border px-4 py-3" placeholder="Part 107 Cert Number" {...register('part107CertNumber')} /><input type="date" className="rounded-xl border px-4 py-3" {...register('part107ExpiresAt')} /><input type="date" className="rounded-xl border px-4 py-3" {...register('medicalExpiresAt')} /><input type="date" className="rounded-xl border px-4 py-3" {...register('trainingCompletedAt')} /><input type="date" className="rounded-xl border px-4 py-3" {...register('recurrentTrainingDue')} /><input type="date" className="rounded-xl border px-4 py-3" {...register('flightReviewDue')} /><select className="rounded-xl border px-4 py-3" {...register('status')}>{['ACTIVE','INACTIVE','SUSPENDED'].map((value) => <option key={value}>{value}</option>)}</select><textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={3} placeholder="Notes" {...register('notes')} /><div className="md:col-span-2 flex justify-end gap-3"><button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>Cancel</button><button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>{loading ? 'Saving...' : 'Save pilot'}</button></div></form></div></div>;
};
