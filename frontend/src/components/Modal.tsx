import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { classNames } from '../lib/utils';

export const Modal = ({
  open,
  onClose,
  title,
  children,
  className,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
  wide?: boolean;
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onClick={onClose}>
      <div
        className={classNames(
          'max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-xl',
          wide ? 'max-w-4xl' : 'max-w-2xl',
          className,
        )}
        onClick={(event) => event.stopPropagation()}
      >
        {title && <h3 className="text-lg font-semibold text-slate-900">{title}</h3>}
        <div className={title ? 'mt-5' : undefined}>{children}</div>
      </div>
    </div>
  );
};
