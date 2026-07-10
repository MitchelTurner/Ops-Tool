import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { Aircraft, FlightLog, FlightType, Pilot } from '../../types';

interface FlightFormValues {
  aircraftId: string;
  pilotId?: string;
  date: string;
  location: string;
  flightType: FlightType;
  duration: number;
  distance?: number;
  maxAltitude?: number;
  purpose: string;
  notes?: string;
  incidentReport?: string;
  remoteIdBroadcasting: boolean;
  weatherConditions?: string;
}

export const FlightFormModal = ({
  open,
  initial,
  aircraft,
  pilots,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  initial?: FlightLog | null;
  aircraft: Aircraft[];
  pilots: Pilot[];
  onClose: () => void;
  onSubmit: (values: FlightFormValues) => void;
  loading?: boolean;
}) => {
  const { register, handleSubmit, reset } = useForm<FlightFormValues>({
    defaultValues: {
      aircraftId: '',
      pilotId: '',
      date: new Date().toISOString().slice(0, 16),
      location: '',
      flightType: 'PART_107',
      duration: 10,
      distance: undefined,
      maxAltitude: undefined,
      purpose: '',
      notes: '',
      incidentReport: '',
      remoteIdBroadcasting: true,
      weatherConditions: '',
    },
  });

  useEffect(() => {
    if (initial) {
      reset({
        aircraftId: initial.aircraftId,
        pilotId: initial.pilotId || '',
        date: new Date(initial.date).toISOString().slice(0, 16),
        location: initial.location,
        flightType: initial.flightType,
        duration: initial.duration,
        distance: initial.distance ?? undefined,
        maxAltitude: initial.maxAltitude ?? undefined,
        purpose: initial.purpose,
        notes: initial.notes || '',
        incidentReport: initial.incidentReport || '',
        remoteIdBroadcasting: initial.remoteIdBroadcasting,
        weatherConditions: initial.weatherConditions || '',
      });
    }
  }, [initial, reset]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">{initial ? 'Edit flight log' : 'New flight log'}</h3>
        <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <select className="rounded-xl border px-4 py-3" {...register('aircraftId')}>
            <option value="">Select aircraft</option>
            {aircraft.map((item) => <option key={item.id} value={item.id}>{item.registrationNumber} · {item.make} {item.model}</option>)}
          </select>
          <select className="rounded-xl border px-4 py-3" {...register('pilotId')}>
            <option value="">Select pilot</option>
            {pilots.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <input type="datetime-local" className="rounded-xl border px-4 py-3" {...register('date')} />
          <input className="rounded-xl border px-4 py-3" placeholder="Location" {...register('location')} />
          <select className="rounded-xl border px-4 py-3" {...register('flightType')}>
            {['RECREATIONAL', 'PART_107', 'PART_108_BVLOS', 'WAIVER', 'COA'].map((value) => <option key={value}>{value}</option>)}
          </select>
          <input type="number" className="rounded-xl border px-4 py-3" placeholder="Duration (minutes)" {...register('duration', { valueAsNumber: true })} />
          <input type="number" step="0.1" className="rounded-xl border px-4 py-3" placeholder="Distance (km)" {...register('distance', { valueAsNumber: true })} />
          <input type="number" step="0.1" className="rounded-xl border px-4 py-3" placeholder="Max Altitude (m)" {...register('maxAltitude', { valueAsNumber: true })} />
          <input className="rounded-xl border px-4 py-3 md:col-span-2" placeholder="Purpose" {...register('purpose')} />
          <input className="rounded-xl border px-4 py-3 md:col-span-2" placeholder="Weather conditions" {...register('weatherConditions')} />
          <textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={3} placeholder="Notes" {...register('notes')} />
          <textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={2} placeholder="Incident report" {...register('incidentReport')} />
          <label className="md:col-span-2 inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" {...register('remoteIdBroadcasting')} /> Remote ID broadcasting confirmed
          </label>
          <div className="md:col-span-2 flex justify-end gap-3">
            <button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>Cancel</button>
            <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>{loading ? 'Saving...' : 'Save flight'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};
