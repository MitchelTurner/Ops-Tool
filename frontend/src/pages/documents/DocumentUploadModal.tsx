import { useState } from 'react';
import type { DocumentCategory } from '../../types';

export const DocumentUploadModal = ({ open, onClose, onSubmit, loading }: { open: boolean; onClose: () => void; onSubmit: (payload: { file: File; category: DocumentCategory; name: string; description?: string; expiresAt?: string }) => void; loading?: boolean; }) => {
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<DocumentCategory>('REGISTRATION');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"><h3 className="text-lg font-semibold">Upload document</h3><div className="mt-5 grid gap-4"><input type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} /><select className="rounded-xl border px-4 py-3" value={category} onChange={(event) => setCategory(event.target.value as DocumentCategory)}>{['REGISTRATION','INSURANCE','WAIVER','COA','REMOTE_ID','MAINTENANCE_LOG','PILOT_CERT','OTHER'].map((value) => <option key={value}>{value}</option>)}</select><input className="rounded-xl border px-4 py-3" placeholder="Document name" value={name} onChange={(event) => setName(event.target.value)} /><input className="rounded-xl border px-4 py-3" placeholder="Description" value={description} onChange={(event) => setDescription(event.target.value)} /><input type="date" className="rounded-xl border px-4 py-3" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} /><div className="flex justify-end gap-3"><button className="rounded-xl border px-4 py-3" onClick={onClose}>Cancel</button><button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={loading || !file || !name} onClick={() => file && onSubmit({ file, category, name, description: description || undefined, expiresAt: expiresAt || undefined })}>{loading ? 'Uploading...' : 'Upload'}</button></div></div></div></div>;
};
