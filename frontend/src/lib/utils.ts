import { differenceInCalendarDays, format } from 'date-fns';

export const formatDate = (value?: string | null, fallback = '—') => {
  if (!value) return fallback;
  return format(new Date(value), 'MMM d, yyyy');
};

export const daysUntil = (value?: string | null) => {
  if (!value) return null;
  return differenceInCalendarDays(new Date(value), new Date());
};

export const classNames = (...classes: Array<string | false | undefined | null>) =>
  classes.filter(Boolean).join(' ');
