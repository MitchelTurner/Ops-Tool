import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { humanizeEnum } from '../../lib/utils';
import type { Authorization, AuthorizationStatus, AuthorizationType, DocumentRecord } from '../../types';
import { Modal } from '../../components/Modal';

const schema = z.object({
  type: z.enum(['PART_108', 'WAIVER', 'COA', 'OTHER']),
  status: z.enum(['ACTIVE', 'EXPIRED', 'SUSPENDED', 'REVOKED', 'PENDING']),
  approvalNumber: z.string().min(1, 'Approval number is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  geographicBounds: z.string().optional(),
  maxAltitudeFt: z.coerce.number().optional(),
  conditions: z.string().optional(),
  effectiveAt: z.string().min(1, 'Effective date is required'),
  expiresAt: z.string().optional(),
  documentId: z.string().optional(),
});

export type AuthorizationFormValues = z.infer<typeof schema>;

export const AuthorizationFormModal = ({
  open,
  initial,
  documents,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  initial?: Authorization | null;
  documents: DocumentRecord[];
  onClose: () => void;
  onSubmit: (values: AuthorizationFormValues) => void;
  loading?: boolean;
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AuthorizationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'WAIVER',
      status: 'ACTIVE',
      approvalNumber: '',
      title: '',
      description: '',
      geographicBounds: '',
      conditions: '',
      effectiveAt: new Date().toISOString().slice(0, 10),
      expiresAt: '',
      documentId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      reset({
        type: initial.type,
        status: initial.status,
        approvalNumber: initial.approvalNumber,
        title: initial.title,
        description: initial.description || '',
        geographicBounds: initial.geographicBounds || '',
        maxAltitudeFt: initial.maxAltitudeFt ?? undefined,
        conditions: initial.conditions || '',
        effectiveAt: initial.effectiveAt.slice(0, 10),
        expiresAt: initial.expiresAt?.slice(0, 10) || '',
        documentId: initial.documentId || '',
      });
    } else {
      reset({
        type: 'WAIVER',
        status: 'ACTIVE',
        approvalNumber: '',
        title: '',
        description: '',
        geographicBounds: '',
        conditions: '',
        effectiveAt: new Date().toISOString().slice(0, 10),
        expiresAt: '',
        documentId: '',
      });
    }
  }, [initial, open, reset]);

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit authorization' : 'New authorization'} wide>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={handleSubmit((values) =>
          onSubmit({
            ...values,
            documentId: values.documentId || undefined,
            expiresAt: values.expiresAt || undefined,
            description: values.description || undefined,
            geographicBounds: values.geographicBounds || undefined,
            conditions: values.conditions || undefined,
          }),
        )}
      >
        <select className="rounded-xl border px-4 py-3" {...register('type')}>
          {(['PART_108', 'WAIVER', 'COA', 'OTHER'] as AuthorizationType[]).map((value) => (
            <option key={value} value={value}>
              {humanizeEnum(value)}
            </option>
          ))}
        </select>
        <select className="rounded-xl border px-4 py-3" {...register('status')}>
          {(['ACTIVE', 'EXPIRED', 'SUSPENDED', 'REVOKED', 'PENDING'] as AuthorizationStatus[]).map((value) => (
            <option key={value} value={value}>
              {humanizeEnum(value)}
            </option>
          ))}
        </select>
        <div>
          <input className="w-full rounded-xl border px-4 py-3" placeholder="Approval number" {...register('approvalNumber')} />
          {errors.approvalNumber && <p className="mt-1 text-xs text-red-600">{errors.approvalNumber.message}</p>}
        </div>
        <div>
          <input className="w-full rounded-xl border px-4 py-3" placeholder="Title" {...register('title')} />
          {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
        </div>
        <input type="date" className="rounded-xl border px-4 py-3" {...register('effectiveAt')} />
        <input type="date" className="rounded-xl border px-4 py-3" {...register('expiresAt')} />
        <input type="number" className="rounded-xl border px-4 py-3" placeholder="Max altitude (ft)" {...register('maxAltitudeFt')} />
        <select className="rounded-xl border px-4 py-3" {...register('documentId')}>
          <option value="">Linked document (optional)</option>
          {documents.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.name}
            </option>
          ))}
        </select>
        <input className="rounded-xl border px-4 py-3 md:col-span-2" placeholder="Geographic bounds" {...register('geographicBounds')} />
        <textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={2} placeholder="Description" {...register('description')} />
        <textarea className="rounded-xl border px-4 py-3 md:col-span-2" rows={2} placeholder="Conditions" {...register('conditions')} />
        <div className="flex justify-end gap-3 md:col-span-2">
          <button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>
            Cancel
          </button>
          <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>
            {loading ? 'Saving...' : 'Save authorization'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
