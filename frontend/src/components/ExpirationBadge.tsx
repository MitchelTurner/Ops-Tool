import { daysUntil } from '../lib/utils';
import { classNames } from '../lib/utils';

export const ExpirationBadge = ({ date }: { date?: string | null }) => {
  const days = daysUntil(date);

  const config =
    days === null
      ? { label: 'N/A', className: 'bg-slate-100 text-slate-600' }
      : days < 0
        ? { label: `Expired ${Math.abs(days)}d`, className: 'bg-red-100 text-red-700' }
        : days <= 30
          ? { label: `${days}d`, className: 'bg-red-100 text-red-700' }
          : days <= 60
            ? { label: `${days}d`, className: 'bg-amber-100 text-amber-700' }
            : days <= 90
              ? { label: `${days}d`, className: 'bg-yellow-100 text-yellow-700' }
              : { label: `${days}d`, className: 'bg-emerald-100 text-emerald-700' };

  return <span className={classNames('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', config.className)}>{config.label}</span>;
};
