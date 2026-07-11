interface ConfirmDeleteModalProps {
  open: boolean;
  title?: string;
  description?: string;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
}

export const ConfirmDeleteModal = ({
  open,
  title = 'Delete item',
  description = 'This action cannot be undone.',
  onCancel,
  onConfirm,
  loading,
}: ConfirmDeleteModalProps) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="rounded-lg border border-slate-200 px-4 py-2 text-sm" onClick={onCancel}>Cancel</button>
          <button className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};
