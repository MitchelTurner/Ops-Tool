import type { ReactNode } from 'react';

export const ErrorState = ({
  title = 'Something went wrong',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) => (
  <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
    <h3 className="text-lg font-semibold text-red-800">{title}</h3>
    {description && <p className="mx-auto mt-2 max-w-md text-sm text-red-700">{description}</p>}
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);
