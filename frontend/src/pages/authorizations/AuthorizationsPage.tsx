import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate, humanizeEnum } from '../../lib/utils';
import type { Authorization, DocumentRecord } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ExpirationBadge } from '../../components/ExpirationBadge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { AuthorizationFormModal, type AuthorizationFormValues } from './AuthorizationFormModal';

export const AuthorizationsPage = () => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [selected, setSelected] = useState<Authorization | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Authorization | null>(null);

  const authorizationsQuery = useQuery({
    queryKey: ['authorizations'],
    queryFn: async () => (await api.get<Authorization[]>('/authorizations')).data,
  });
  const documentsQuery = useQuery({
    queryKey: ['documents'],
    queryFn: async () => (await api.get<DocumentRecord[]>('/documents')).data,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: AuthorizationFormValues) => {
      if (selected) return api.patch(`/authorizations/${selected.id}`, payload);
      return api.post('/authorizations', payload);
    },
    onSuccess: () => {
      toast.success(selected ? 'Authorization updated' : 'Authorization created');
      queryClient.invalidateQueries({ queryKey: ['authorizations'] });
      setShowForm(false);
      setSelected(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Save failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/authorizations/${id}`),
    onSuccess: () => {
      toast.success('Authorization deleted');
      queryClient.invalidateQueries({ queryKey: ['authorizations'] });
      setPendingDelete(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Delete failed'),
  });

  if (authorizationsQuery.isLoading) return <LoadingSpinner label="Loading authorizations" />;
  if (authorizationsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load authorizations"
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => authorizationsQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  const items = authorizationsQuery.data ?? [];

  return (
    <div>
      <PageHeader
        title="Authorizations"
        description="Track Part 108 approvals, waivers, and COAs linked to flight operations."
        action={
          canWrite ? (
            <button
              className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => {
                setSelected(null);
                setShowForm(true);
              }}
            >
              Add authorization
            </button>
          ) : undefined
        }
      />

      {!items.length ? (
        <EmptyState
          title="No authorizations yet"
          description="Add waivers, COAs, or Part 108 approvals before logging BVLOS flights."
          action={
            canWrite ? (
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white" onClick={() => setShowForm(true)}>
                Add authorization
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Effective</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <div className="font-medium">{item.approvalNumber}</div>
                    <div className="text-xs text-slate-400">{item.title}</div>
                  </td>
                  <td className="px-4 py-3">{humanizeEnum(item.type)}</td>
                  <td className="px-4 py-3">{humanizeEnum(item.status)}</td>
                  <td className="px-4 py-3">{formatDate(item.effectiveAt)}</td>
                  <td className="px-4 py-3">
                    <div>{formatDate(item.expiresAt)}</div>
                    <div className="mt-1">
                      <ExpirationBadge date={item.expiresAt} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {canWrite && (
                      <div className="flex gap-3">
                        <button
                          className="text-brand-500"
                          onClick={() => {
                            setSelected(item);
                            setShowForm(true);
                          }}
                        >
                          Edit
                        </button>
                        <button className="text-red-600" onClick={() => setPendingDelete(item)}>
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AuthorizationFormModal
        open={showForm}
        initial={selected}
        documents={documentsQuery.data ?? []}
        onClose={() => {
          setShowForm(false);
          setSelected(null);
        }}
        onSubmit={(values) => saveMutation.mutate(values)}
        loading={saveMutation.isPending}
      />
      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)}
        loading={deleteMutation.isPending}
        description={`Delete authorization ${pendingDelete?.approvalNumber}?`}
      />
    </div>
  );
};
