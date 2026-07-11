import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { Aircraft, MaintenanceRecord, MaintenanceType } from '../../types';
import { humanizeEnum } from '../../lib/utils';

interface FormValues {
  aircraftId: string;
  type: MaintenanceType;
  description: string;
  performedBy: string;
  performedAt: string;
  nextDueAt?: string;
  cost?: number;
  notes?: string;
}

export const MaintenanceFormModal = ({
  open,
  initial,
  aircraft,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  initial?: MaintenanceRecord | null;
  aircraft: Aircraft[];
  onClose: () => void;
  onSubmit: (values: FormValues) => void;
  loading?: boolean;
}) => {
  const { register, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: {
      aircraftId: '',
      type: 'INSPECTION',
      description: '',
      performedBy: '',
      performedAt: new Date().toISOString().slice(0, 10),
      nextDueAt: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (initial) {
      reset({
        aircraftId: initial.aircraftId,
        type: initial.type,
        description: initial.description,
        performedBy: initial.performedBy,
        performedAt: initial.performedAt.slice(0, 10),
        nextDueAt: initial.nextDueAt?.slice(0, 10) || '',
        cost: initial.cost ?? undefined,
        notes: initial.notes || '',
      });
    }
  }, [initial, reset]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">{initial ? 'Edit maintenance' : 'Add maintenance'}</h3>
        <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <select className="rounded-xl border px-4 py-3 md:col-span-2" {...register('aircraftId')}>
            <option value="">Select aircraft</option>
            {aircraft.map((item) => (
              <option key={item.id} value={item.id}>
                {item.registrationNumber}
              </option>
            ))}
          </select>
          <select className="rounded-xl border px-4 py-3" {...register('type')}>
            {(
              [
                'INSPECTION',
                'REPAIR',
                'FIRMWARE_UPDATE',
                'BATTERY_CHECK',
                'CALIBRATION',
                'PARTS_REPLACEMENT',
                'OTHER',
              ] as MaintenanceType[]
            ).map((value) => (
              <option key={value} value={value}>
                {humanizeEnum(value)}
              </option>
            ))}
          </select>
          <input className="rounded-xl border px-4 py-3" placeholder="Performed by" {...register('performedBy')} />
          <input className="rounded-xl border px-4 py-3 md:col-span-2" placeholder="Description" {...register('description')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('performedAt')} />
          <input type="date" className="rounded-xl border px-4 py-3" {...register('nextDueAt')} />
          <input type="number" step="0.01" className="rounded-xl border px-4 py-3" placeholder="Cost" {...register('cost', { valueAsNumber: true })} />
          <textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={3} placeholder="Notes" {...register('notes')} />
          <div className="flex justify-end gap-3 md:col-span-2">
            <button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>
              Cancel
            </button>
            <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>
              {loading ? 'Saving...' : 'Save record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
