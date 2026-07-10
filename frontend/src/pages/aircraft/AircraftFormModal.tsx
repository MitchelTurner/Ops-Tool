import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { Aircraft, AircraftStatus } from '../../types';

interface AircraftFormValues {
  make: string;
  model: string;
  serialNumber: string;
  registrationNumber: string;
  nickname?: string;
  purchaseDate?: string;
  status: AircraftStatus;
}

export const AircraftFormModal = ({
  open,
  initial,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  initial?: Aircraft | null;
  onClose: () => void;
  onSubmit: (values: AircraftFormValues) => void;
  loading?: boolean;
}) => {
  const { register, handleSubmit, reset } = useForm<AircraftFormValues>({
    defaultValues: { make: '', model: '', serialNumber: '', registrationNumber: '', nickname: '', purchaseDate: '', status: 'ACTIVE' },
  });

  useEffect(() => {
    if (initial) {
      reset({
        make: initial.make,
        model: initial.model,
        serialNumber: initial.serialNumber,
        registrationNumber: initial.registrationNumber,
        nickname: initial.nickname || '',
        purchaseDate: initial.purchaseDate?.slice(0, 10) || '',
        status: initial.status,
      });
    } else {
      reset({ make: '', model: '', serialNumber: '', registrationNumber: '', nickname: '', purchaseDate: '', status: 'ACTIVE' });
    }
  }, [initial, reset]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">{initial ? 'Edit aircraft' : 'Add aircraft'}</h3>
        <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <input className="rounded-xl border px-4 py-3" placeholder="Make" {...register('make')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Model" {...register('model')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Serial Number" {...register('serialNumber')} />
          <input className="rounded-xl border px-4 py-3" placeholder="FAA Registration" {...register('registrationNumber')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Nickname" {...register('nickname')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('purchaseDate')} />
          <select className="rounded-xl border px-4 py-3 md:col-span-2" {...register('status')}>
            {['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'RETIRED'].map((status) => <option key={status}>{status}</option>)}
          </select>
          <div className="md:col-span-2 flex justify-end gap-3">
            <button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>Cancel</button>
            <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>{loading ? 'Saving...' : 'Save aircraft'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};
