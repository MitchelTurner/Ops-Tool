import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { Aircraft, AircraftStatus } from '../../types';
import { humanizeEnum } from '../../lib/utils';
import { Modal } from '../../components/Modal';

interface AircraftFormValues {
  make: string;
  model: string;
  serialNumber: string;
  registrationNumber: string;
  nickname?: string;
  purchaseDate?: string;
  status: AircraftStatus;
  remoteIdSerial?: string;
  daaSystem?: string;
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
    defaultValues: {
      make: '',
      model: '',
      serialNumber: '',
      registrationNumber: '',
      nickname: '',
      purchaseDate: '',
      status: 'ACTIVE',
      remoteIdSerial: '',
      daaSystem: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      reset({
        make: initial.make,
        model: initial.model,
        serialNumber: initial.serialNumber,
        registrationNumber: initial.registrationNumber,
        nickname: initial.nickname || '',
        purchaseDate: initial.purchaseDate?.slice(0, 10) || '',
        status: initial.status,
        remoteIdSerial: initial.remoteIdSerial || '',
        daaSystem: initial.daaSystem || '',
      });
    } else {
      reset({
        make: '',
        model: '',
        serialNumber: '',
        registrationNumber: '',
        nickname: '',
        purchaseDate: '',
        status: 'ACTIVE',
        remoteIdSerial: '',
        daaSystem: '',
      });
    }
  }, [initial, open, reset]);

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit aircraft' : 'Add aircraft'}>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={handleSubmit((values) =>
          onSubmit({
            ...values,
            nickname: values.nickname || undefined,
            purchaseDate: values.purchaseDate || undefined,
            remoteIdSerial: values.remoteIdSerial || undefined,
            daaSystem: values.daaSystem || undefined,
          }),
        )}
      >
        <input className="rounded-xl border px-4 py-3" placeholder="Make" {...register('make')} />
        <input className="rounded-xl border px-4 py-3" placeholder="Model" {...register('model')} />
        <input className="rounded-xl border px-4 py-3" placeholder="Serial Number" {...register('serialNumber')} />
        <input className="rounded-xl border px-4 py-3" placeholder="FAA Registration" {...register('registrationNumber')} />
        <input className="rounded-xl border px-4 py-3" placeholder="Nickname" {...register('nickname')} />
        <input type="date" className="rounded-xl border px-4 py-3" {...register('purchaseDate')} />
        <input className="rounded-xl border px-4 py-3" placeholder="Remote ID serial" {...register('remoteIdSerial')} />
        <input className="rounded-xl border px-4 py-3" placeholder="DAA system" {...register('daaSystem')} />
        <select className="rounded-xl border px-4 py-3 md:col-span-2" {...register('status')}>
          {(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'RETIRED'] as AircraftStatus[]).map((status) => (
            <option key={status} value={status}>
              {humanizeEnum(status)}
            </option>
          ))}
        </select>
        <div className="flex justify-end gap-3 md:col-span-2">
          <button type="button" className="rounded-xl border px-4 py-3" onClick={onClose}>
            Cancel
          </button>
          <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading}>
            {loading ? 'Saving...' : 'Save aircraft'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
