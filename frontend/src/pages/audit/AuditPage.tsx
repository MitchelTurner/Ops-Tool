import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';

export const AuditPage = () => {
  const [form, setForm] = useState({ startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10), endDate: new Date().toISOString().slice(0, 10), includeFlightLogs: true, includeMaintenance: true, includePilots: true, includeDocuments: true });
  const [loading, setLoading] = useState(false);

  const generatePdf = async () => {
    setLoading(true);
    try {
      const response = await api.post('/audit/export', form, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'audit-package.pdf';
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success('Audit package generated');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to generate PDF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Audit Package" description="Assemble an FAA-style compliance package covering aircraft, flights, maintenance, pilots, and documents." />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">Start date</label>
            <input type="date" className="w-full rounded-xl border px-4 py-3" value={form.startDate} onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))} />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">End date</label>
            <input type="date" className="w-full rounded-xl border px-4 py-3" value={form.endDate} onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))} />
          </div>
        </div>
        <div className="mt-6 grid gap-3">
          {[
            ['includeFlightLogs', 'Include flight logs'],
            ['includeMaintenance', 'Include maintenance records'],
            ['includePilots', 'Include pilot currency status'],
            ['includeDocuments', 'Include document vault summary'],
          ].map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
              <input type="checkbox" checked={form[key as keyof typeof form] as boolean} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.checked }))} />
              {label}
            </label>
          ))}
        </div>
        <div className="mt-8 flex justify-end">
          <button className="rounded-xl bg-brand-500 px-5 py-3 font-semibold text-white" onClick={generatePdf} disabled={loading}>Generate PDF</button>
        </div>
      </div>
      {loading && <LoadingSpinner label="Generating audit package" />}
    </div>
  );
};
