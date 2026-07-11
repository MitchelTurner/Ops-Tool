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

const ENUM_ACRONYMS = new Set(['BVLOS', 'COA', 'DAA', 'ADS', 'ID', 'FAA', 'CSV', 'PDF', 'API', 'RID', 'B']);

/** Turns `PART_108_BVLOS` → `Part 108 BVLOS` */
export const humanizeEnum = (value: string) =>
  value
    .split('_')
    .map((part) => {
      if (/^\d+$/.test(part)) return part;
      if (ENUM_ACRONYMS.has(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join(' ');

export const downloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
};
