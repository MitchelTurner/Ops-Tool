import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { downloadBlob, formatDate, humanizeEnum } from '../../lib/utils';
import type { DocumentRecord } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ExpirationBadge } from '../../components/ExpirationBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { DocumentUploadModal } from './DocumentUploadModal';

export const DocumentsPage = () => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [showUpload, setShowUpload] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<DocumentRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const documentsQuery = useQuery({
    queryKey: ['documents'],
    queryFn: async () => (await api.get<DocumentRecord[]>('/documents')).data,
  });

  const uploadMutation = useMutation({
    mutationFn: async (payload: {
      file: File;
      category: string;
      name: string;
      description?: string;
      expiresAt?: string;
    }) => {
      const formData = new FormData();
      formData.append('file', payload.file);
      formData.append('category', payload.category);
      formData.append('name', payload.name);
      if (payload.description) formData.append('description', payload.description);
      if (payload.expiresAt) formData.append('expiresAt', payload.expiresAt);
      return api.post('/documents', formData);
    },
    onSuccess: () => {
      toast.success('Document uploaded');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setShowUpload(false);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Upload failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      toast.success('Document deleted');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Delete failed'),
  });

  const downloadDocument = async (document: DocumentRecord) => {
    setDownloadingId(document.id);
    try {
      const response = await api.get(`/documents/${document.id}/download`, { responseType: 'blob' });
      const header = response.headers['content-type'];
      const contentType = (typeof header === 'string' ? header : undefined) || document.mimeType || 'application/octet-stream';
      downloadBlob(new Blob([response.data], { type: contentType }), document.name);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Download failed');
    } finally {
      setDownloadingId(null);
    }
  };

  const grouped = useMemo(() => {
    const map = new Map<string, DocumentRecord[]>();
    (documentsQuery.data ?? []).forEach((document) =>
      map.set(document.category, [...(map.get(document.category) || []), document]),
    );
    return Array.from(map.entries());
  }, [documentsQuery.data]);

  if (documentsQuery.isLoading) return <LoadingSpinner label="Loading documents" />;
  if (documentsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load documents"
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => documentsQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Store registrations, insurance, waivers, COAs, and supporting compliance records."
        action={
          canWrite ? (
            <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowUpload(true)}>
              Upload document
            </button>
          ) : undefined
        }
      />

      {!grouped.length ? (
        <EmptyState
          title="No documents yet"
          description="Upload registrations, insurance, waivers, and other compliance files."
          action={
            canWrite ? (
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowUpload(true)}>
                Upload document
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, documents]) => (
            <div key={category} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-lg font-semibold">{humanizeEnum(category)}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 text-left text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Expires</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((document) => (
                      <tr key={document.id} className="border-t border-slate-100">
                        <td className="px-4 py-3">
                          <div className="font-medium">{document.name}</div>
                          <div className="text-xs text-slate-400">{document.mimeType || 'Unknown format'}</div>
                        </td>
                        <td className="px-4 py-3">{formatDate(document.expiresAt)}</td>
                        <td className="px-4 py-3">
                          <ExpirationBadge date={document.expiresAt} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-3">
                            <button
                              className="text-brand-500"
                              onClick={() => void downloadDocument(document)}
                              disabled={downloadingId === document.id}
                            >
                              {downloadingId === document.id ? 'Downloading...' : 'Download'}
                            </button>
                            {canWrite && (
                              <button className="text-red-600" onClick={() => setPendingDelete(document)}>
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      <DocumentUploadModal
        open={showUpload}
        onClose={() => setShowUpload(false)}
        onSubmit={(payload) => uploadMutation.mutate(payload)}
        loading={uploadMutation.isPending}
      />
      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)}
        loading={deleteMutation.isPending}
        description={`Delete ${pendingDelete?.name}?`}
      />
    </div>
  );
};
