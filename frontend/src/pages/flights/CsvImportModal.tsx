import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import type { Aircraft, FlightType, Pilot } from '../../types';

export const CsvImportModal = ({
  open,
  aircraft,
  pilots,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  aircraft: Aircraft[];
  pilots: Pilot[];
  loading?: boolean;
  onClose: () => void;
  onSubmit: (payload: { file: File; aircraftId: string; pilotId?: string; flightType: FlightType; purpose?: string; location?: string }) => void;
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [aircraftId, setAircraftId] = useState('');
  const [pilotId, setPilotId] = useState('');
  const [flightType, setFlightType] = useState<FlightType>('PART_107');
  const [purpose, setPurpose] = useState('Imported from CSV');
  const [location, setLocation] = useState('');

  const columns = useMemo(() => (preview[0] ? Object.keys(preview[0]) : []), [preview]);

  const handleFile = (selected: File | null) => {
    setFile(selected);
    if (!selected) return;
    Papa.parse(selected, {
      header: true,
      skipEmptyLines: true,
      complete: (result: { data: Record<string, string>[] }) => setPreview(result.data.slice(0, 5)),
    });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">Import DJI / Autel CSV</h3>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-dashed border-slate-300 p-6">
            <input type="file" accept=".csv" onChange={(event) => handleFile(event.target.files?.[0] || null)} />
            <p className="mt-3 text-sm text-slate-500">Supports DJI Go 4 and Autel Sky exports. Column detection is automatic.</p>
          </div>
          <div className="grid gap-3">
            <select className="rounded-xl border px-4 py-3" value={aircraftId} onChange={(event) => setAircraftId(event.target.value)}>
              <option value="">Select aircraft</option>
              {aircraft.map((item) => <option key={item.id} value={item.id}>{item.registrationNumber}</option>)}
            </select>
            <select className="rounded-xl border px-4 py-3" value={pilotId} onChange={(event) => setPilotId(event.target.value)}>
              <option value="">Select pilot (optional)</option>
              {pilots.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select className="rounded-xl border px-4 py-3" value={flightType} onChange={(event) => setFlightType(event.target.value as FlightType)}>
              {['RECREATIONAL', 'PART_107', 'PART_108_BVLOS', 'WAIVER', 'COA'].map((value) => <option key={value}>{value}</option>)}
            </select>
            <input className="rounded-xl border px-4 py-3" placeholder="Purpose override" value={purpose} onChange={(event) => setPurpose(event.target.value)} />
            <input className="rounded-xl border px-4 py-3" placeholder="Location override" value={location} onChange={(event) => setLocation(event.target.value)} />
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-700">Detected columns</p>
          <p className="mt-2 text-xs text-slate-500">{columns.length ? columns.join(', ') : 'Upload a CSV to preview detected telemetry columns.'}</p>
          {preview.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead><tr>{columns.map((column) => <th key={column} className="px-2 py-2 text-left">{column}</th>)}</tr></thead>
                <tbody>
                  {preview.map((row, index) => (
                    <tr key={index} className="border-t border-slate-200">{columns.map((column) => <td key={column} className="px-2 py-2">{row[column]}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button className="rounded-xl border px-4 py-3" onClick={onClose}>Cancel</button>
          <button
            className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white"
            disabled={loading || !file || !aircraftId}
            onClick={() => file && onSubmit({ file, aircraftId, pilotId: pilotId || undefined, flightType, purpose, location: location || undefined })}
          >
            {loading ? 'Importing...' : 'Import CSV'}
          </button>
        </div>
      </div>
    </div>
  );
};
