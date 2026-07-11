import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { humanizeEnum } from '../../lib/utils';
import type { Aircraft, Incident, IncidentSeverity, IncidentStatus, Pilot } from '../../types';
import { Modal } from '../../components/Modal';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  status: z.enum(['OPEN', 'UNDER_REVIEW', 'CLOSED']),
  occurredAt: z.string().min(1, 'Occurred date is required'),
  resolvedAt: z.string().optional(),
  aircraftId: z.string().optional(),
  pilotId: z.string().optional(),
  flightLogId: z.string().optional(),
  correctiveActions: z.string().optional(),
});

export type IncidentFormValues = z.infer<typeof schema>;

export const IncidentFormModal = ({
  open,
  initial,
  aircraft,
  pilots,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  initial?: Incident | null;
  aircraft: Aircraft[];
  pilots: Pilot[];
  onClose: () => void;
  onSubmit: (values: IncidentFormValues) => void;
  loading?: boolean;
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IncidentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      severity: 'MEDIUM',
      status: 'OPEN',
      occurredAt: new Date().toISOString().slice(0, 16),
      resolvedAt: '',
      aircraftId: '',
      pilotId: '',
      flightLogId: '',
      correctiveActions: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      reset({
        title: initial.title,
        description: initial.description,
        severity: initial.severity,
        status: initial.status,
        occurredAt: new Date(initial.occurredAt).toISOString().slice(0, 16),
        resolvedAt: initial.resolvedAt ? new Date(initial.resolvedAt).toISOString().slice(0, 16) : '',
        aircraftId: initial.aircraftId || '',
        pilotId: initial.pilotId || '',
        flightLogId: initial.flightLogId || '',
        correctiveActions: initial.correctiveActions || '',
      });
    } else {
      reset({
        title: '',
        description: '',
        severity: 'MEDIUM',
        status: 'OPEN',
        occurredAt: new Date().toISOString().slice(0, 16),
        resolvedAt: '',
        aircraftId: '',
        pilotId: '',
        flightLogId: '',
        correctiveActions: '',
      });
    }
  }, [initial, open, reset]);

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit incident' : 'Report incident'} wide>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={handleSubmit((values) =>
          onSubmit({
            ...values,
            aircraftId: values.aircraftId || undefined,
            pilotId: values.pilotId || undefined,
            flightLogId: values.flightLogId || undefined,
            resolvedAt: values.resolvedAt || undefined,
            correctiveActions: values.correctiveActions || undefined,
          }),
        )}
      >
        <div className="md:col-span-2">
          <input className="w-full rounded-xl border px-4 py-3" placeholder="Title" {...register('title')} />
          {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
        </div>
        <select className="rounded-xl border px-4 py-3" {...register('severity')}>
          {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as IncidentSeverity[]).map((value) => (
            <option key={value} value={value}>
              {humanizeEnum(value)}
            </option>
          ))}
        </select>
        <select className="rounded-xl border px-4 py-3" {...register('status')}>
          {(['OPEN', 'UNDER_REVIEW', 'CLOSED'] as IncidentStatus[]).map((value) => (
            <option key={value} value={value}>
              {humanizeEnum(value)}
            </option>
          ))}
        </select>
        <input type="datetime-local" className="rounded-xl border px-4 py-3" {...register('occurredAt')} />
        <input type="datetime-local" className="rounded-xl border px-4 py-3" {...register('resolvedAt')} />
        <select className="rounded-xl border px-4 py-3" {...register('aircraftId')}>
          <option value="">Aircraft (optional)</option>
          {aircraft.map((item) => (
            <option key={item.id} value={item.id}>
              {item.registrationNumber}
            </option>
          ))}
        </select>
        <select className="rounded-xl border px-4 py-3" {...register('pilotId')}>
          <option value="">Pilot (optional)</option>
          {pilots.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <input className="rounded-xl border px-4 py-3 md:col-span-2" placeholder="Flight log ID (optional)" {...register('flightLogId')} />
        <div className="md:col-span-2">
          <textarea className="w-full rounded-xl border px-4 py-3" rows={3} placeholder="Description" {...register('description')} />
          {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>}
        </div>
        <textarea
          className="rounded-xl border px-4 py-3 md:col-span-2"
          rows={2}
          placeholder="Corrective actions"
          {...register('correctiveActions')}
        />
        <div className="flex justify-end gap-3 md:col-span-2">
          <button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>
            Cancel
          </button>
          <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>
            {loading ? 'Saving...' : 'Save incident'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
