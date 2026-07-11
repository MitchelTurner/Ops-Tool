import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { humanizeEnum } from '../../lib/utils';
import type {
  Aircraft,
  Authorization,
  ChecklistDefaults,
  ChecklistItem,
  FlightLog,
  FlightType,
  Pilot,
} from '../../types';
import { AUTH_REQUIRED_FLIGHT_TYPES } from '../../types';
import { Modal } from '../../components/Modal';

const schema = z
  .object({
    aircraftId: z.string().min(1, 'Aircraft is required'),
    pilotId: z.string().optional(),
    authorizationId: z.string().optional(),
    date: z.string().min(1, 'Date is required'),
    location: z.string().min(1, 'Location is required'),
    flightType: z.enum(['RECREATIONAL', 'PART_107', 'PART_108_BVLOS', 'WAIVER', 'COA']),
    duration: z.coerce.number().min(1, 'Duration must be at least 1 minute'),
    distance: z.coerce.number().optional(),
    maxAltitude: z.coerce.number().optional(),
    purpose: z.string().min(1, 'Purpose is required'),
    notes: z.string().optional(),
    incidentReport: z.string().optional(),
    remoteIdBroadcasting: z.boolean(),
    weatherConditions: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (AUTH_REQUIRED_FLIGHT_TYPES.includes(values.flightType) && !values.authorizationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Authorization is required for Part 108 / Waiver / COA flights',
        path: ['authorizationId'],
      });
    }
  });

export type FlightFormValues = z.infer<typeof schema> & {
  preFlightChecklist: ChecklistItem[];
  postFlightChecklist: ChecklistItem[];
};

const toChecklist = (items: Array<Omit<ChecklistItem, 'checked'>> = []): ChecklistItem[] =>
  items.map((item) => ({ ...item, checked: false }));

export const FlightFormModal = ({
  open,
  aircraft,
  pilots,
  authorizations,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  aircraft: Aircraft[];
  pilots: Pilot[];
  authorizations: Authorization[];
  onClose: () => void;
  onSubmit: (values: FlightFormValues) => void;
  loading?: boolean;
}) => {
  const [preFlightChecklist, setPreFlightChecklist] = useState<ChecklistItem[]>([]);
  const [postFlightChecklist, setPostFlightChecklist] = useState<ChecklistItem[]>([]);

  const defaultsQuery = useQuery({
    queryKey: ['checklist-defaults'],
    enabled: open,
    queryFn: async () => (await api.get<ChecklistDefaults>('/flights/checklist-defaults')).data,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      aircraftId: '',
      pilotId: '',
      authorizationId: '',
      date: new Date().toISOString().slice(0, 16),
      location: '',
      flightType: 'PART_107',
      duration: 10,
      purpose: '',
      notes: '',
      incidentReport: '',
      remoteIdBroadcasting: true,
      weatherConditions: '',
    },
  });

  const flightType = watch('flightType') as FlightType;
  const needsAuthorization = AUTH_REQUIRED_FLIGHT_TYPES.includes(flightType);

  useEffect(() => {
    if (!open) return;
    reset({
      aircraftId: '',
      pilotId: '',
      authorizationId: '',
      date: new Date().toISOString().slice(0, 16),
      location: '',
      flightType: 'PART_107',
      duration: 10,
      purpose: '',
      notes: '',
      incidentReport: '',
      remoteIdBroadcasting: true,
      weatherConditions: '',
    });
  }, [open, reset]);

  useEffect(() => {
    if (!defaultsQuery.data) return;
    setPreFlightChecklist(toChecklist(defaultsQuery.data.preFlight));
    setPostFlightChecklist(toChecklist(defaultsQuery.data.postFlight));
  }, [defaultsQuery.data]);

  const toggleChecklist = (phase: 'pre' | 'post', id: string) => {
    const setter = phase === 'pre' ? setPreFlightChecklist : setPostFlightChecklist;
    setter((items) => items.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)));
  };

  const missingRequired = useMemo(
    () =>
      [...preFlightChecklist, ...postFlightChecklist].some((item) => item.required && !item.checked),
    [preFlightChecklist, postFlightChecklist],
  );

  return (
    <Modal open={open} onClose={onClose} title="New flight log" wide>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={handleSubmit((values) =>
          onSubmit({
            ...values,
            pilotId: values.pilotId || undefined,
            authorizationId: values.authorizationId || undefined,
            preFlightChecklist,
            postFlightChecklist,
          }),
        )}
      >
        <div>
          <select className="w-full rounded-xl border px-4 py-3" {...register('aircraftId')}>
            <option value="">Select aircraft</option>
            {aircraft.map((item) => (
              <option key={item.id} value={item.id}>
                {item.registrationNumber} · {item.make} {item.model}
              </option>
            ))}
          </select>
          {errors.aircraftId && <p className="mt-1 text-xs text-red-600">{errors.aircraftId.message}</p>}
        </div>
        <select className="rounded-xl border px-4 py-3" {...register('pilotId')}>
          <option value="">Select pilot</option>
          {pilots.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <input type="datetime-local" className="rounded-xl border px-4 py-3" {...register('date')} />
        <div>
          <input className="w-full rounded-xl border px-4 py-3" placeholder="Location" {...register('location')} />
          {errors.location && <p className="mt-1 text-xs text-red-600">{errors.location.message}</p>}
        </div>
        <select className="rounded-xl border px-4 py-3" {...register('flightType')}>
          {(['RECREATIONAL', 'PART_107', 'PART_108_BVLOS', 'WAIVER', 'COA'] as FlightType[]).map((value) => (
            <option key={value} value={value}>
              {humanizeEnum(value)}
            </option>
          ))}
        </select>
        <div>
          <select
            className="w-full rounded-xl border px-4 py-3"
            {...register('authorizationId')}
            disabled={!needsAuthorization && authorizations.length === 0}
          >
            <option value="">{needsAuthorization ? 'Select authorization (required)' : 'Authorization (optional)'}</option>
            {authorizations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.approvalNumber} · {item.title}
              </option>
            ))}
          </select>
          {errors.authorizationId && <p className="mt-1 text-xs text-red-600">{errors.authorizationId.message}</p>}
        </div>
        <input
          type="number"
          className="rounded-xl border px-4 py-3"
          placeholder="Duration (minutes)"
          {...register('duration')}
        />
        <input
          type="number"
          step="0.1"
          className="rounded-xl border px-4 py-3"
          placeholder="Distance (km)"
          {...register('distance')}
        />
        <input
          type="number"
          step="0.1"
          className="rounded-xl border px-4 py-3"
          placeholder="Max Altitude (m)"
          {...register('maxAltitude')}
        />
        <div className="md:col-span-2">
          <input className="w-full rounded-xl border px-4 py-3" placeholder="Purpose" {...register('purpose')} />
          {errors.purpose && <p className="mt-1 text-xs text-red-600">{errors.purpose.message}</p>}
        </div>
        <input
          className="rounded-xl border px-4 py-3 md:col-span-2"
          placeholder="Weather conditions"
          {...register('weatherConditions')}
        />
        <textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={3} placeholder="Notes" {...register('notes')} />
        <textarea
          className="rounded-xl border px-4 py-3 md:col-span-2"
          rows={2}
          placeholder="Incident report"
          {...register('incidentReport')}
        />
        <label className="inline-flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
          <input type="checkbox" {...register('remoteIdBroadcasting')} /> Remote ID broadcasting confirmed
        </label>

        <div className="md:col-span-2 grid gap-4 md:grid-cols-2">
          <ChecklistPanel title="Pre-flight checklist" items={preFlightChecklist} onToggle={(id) => toggleChecklist('pre', id)} />
          <ChecklistPanel title="Post-flight checklist" items={postFlightChecklist} onToggle={(id) => toggleChecklist('post', id)} />
        </div>
        {missingRequired && (
          <p className="text-xs text-amber-600 md:col-span-2">Complete all required checklist items before saving.</p>
        )}

        <div className="flex justify-end gap-3 md:col-span-2">
          <button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>
            Cancel
          </button>
          <button
            className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white disabled:opacity-60"
            disabled={loading || missingRequired}
          >
            {loading ? 'Saving...' : 'Create flight'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const ChecklistPanel = ({
  title,
  items,
  onToggle,
}: {
  title: string;
  items: ChecklistItem[];
  onToggle: (id: string) => void;
}) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
    <p className="text-sm font-semibold text-slate-800">{title}</p>
    <div className="mt-3 space-y-2">
      {items.map((item) => (
        <label key={item.id} className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-1" checked={item.checked} onChange={() => onToggle(item.id)} />
          <span>
            {item.label}
            {item.required && <span className="ml-1 text-xs text-red-500">*</span>}
          </span>
        </label>
      ))}
      {!items.length && <p className="text-xs text-slate-500">Loading checklist...</p>}
    </div>
  </div>
);

export const FlightDetailModal = ({
  open,
  flight,
  onClose,
}: {
  open: boolean;
  flight: FlightLog | null;
  onClose: () => void;
}) => {
  if (!flight) return null;
  return (
    <Modal open={open} onClose={onClose} title="Flight log details" wide>
      <div className="grid gap-4 text-sm md:grid-cols-2">
        <Detail label="Date" value={new Date(flight.date).toLocaleString()} />
        <Detail label="Aircraft" value={flight.aircraft?.registrationNumber || '—'} />
        <Detail label="Pilot" value={flight.pilot?.name || 'Unassigned'} />
        <Detail label="Type" value={humanizeEnum(flight.flightType)} />
        <Detail label="Location" value={flight.location} />
        <Detail label="Duration" value={`${flight.duration} min`} />
        <Detail label="Purpose" value={flight.purpose} />
        <Detail label="Authorization" value={flight.authorization?.approvalNumber || '—'} />
        <Detail label="Weather" value={flight.weatherConditions || '—'} />
        <Detail label="Remote ID" value={flight.remoteIdBroadcasting ? 'Broadcasting' : 'Not confirmed'} />
        <div className="md:col-span-2">
          <Detail label="Notes" value={flight.notes || '—'} />
        </div>
        {flight.amendments && (
          <div className="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Amendments</p>
            <pre className="mt-2 whitespace-pre-wrap text-sm text-amber-900">{flight.amendments}</pre>
          </div>
        )}
        <ChecklistReadonly title="Pre-flight" items={flight.preFlightChecklist} />
        <ChecklistReadonly title="Post-flight" items={flight.postFlightChecklist} />
      </div>
    </Modal>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
    <p className="mt-1 text-slate-800">{value}</p>
  </div>
);

const ChecklistReadonly = ({ title, items }: { title: string; items?: ChecklistItem[] | null }) => (
  <div className="rounded-xl border border-slate-200 p-3">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</p>
    <ul className="mt-2 space-y-1">
      {(items || []).map((item) => (
        <li key={item.id} className="text-sm text-slate-700">
          {item.checked ? '✓' : '○'} {item.label}
        </li>
      ))}
      {!items?.length && <li className="text-sm text-slate-400">No checklist recorded</li>}
    </ul>
  </div>
);

export const AmendFlightModal = ({
  open,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (amendment: string) => void;
  loading?: boolean;
}) => {
  const [amendment, setAmendment] = useState('');
  useEffect(() => {
    if (open) setAmendment('');
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Amend flight log">
      <p className="text-sm text-slate-500">Flight logs are immutable. Append an amendment note instead of editing fields.</p>
      <textarea
        className="mt-4 w-full rounded-xl border px-4 py-3"
        rows={4}
        placeholder="Amendment note"
        value={amendment}
        onChange={(event) => setAmendment(event.target.value)}
      />
      <div className="mt-5 flex justify-end gap-3">
        <button className="rounded-xl border px-4 py-3" onClick={onClose}>
          Cancel
        </button>
        <button
          className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white disabled:opacity-60"
          disabled={loading || !amendment.trim()}
          onClick={() => onSubmit(amendment.trim())}
        >
          {loading ? 'Saving...' : 'Append amendment'}
        </button>
      </div>
    </Modal>
  );
};

export const SoftDeleteFlightModal = ({
  open,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  loading?: boolean;
}) => {
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Soft-delete flight log">
      <p className="text-sm text-slate-500">OWNER only. Provide a reason — the record is retained for audit.</p>
      <textarea
        className="mt-4 w-full rounded-xl border px-4 py-3"
        rows={3}
        placeholder="Deletion reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <div className="mt-5 flex justify-end gap-3">
        <button className="rounded-xl border px-4 py-3" onClick={onClose}>
          Cancel
        </button>
        <button
          className="rounded-xl bg-red-600 px-4 py-3 font-semibold text-white disabled:opacity-60"
          disabled={loading || !reason.trim()}
          onClick={() => onSubmit(reason.trim())}
        >
          {loading ? 'Deleting...' : 'Soft-delete'}
        </button>
      </div>
    </Modal>
  );
};
