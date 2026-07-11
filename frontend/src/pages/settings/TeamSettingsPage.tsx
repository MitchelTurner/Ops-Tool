import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { formatDate, humanizeEnum } from '../../lib/utils';
import type { AuditLog, OrgInvite, User, UserRole } from '../../types';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['ADMIN', 'VIEWER']),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

export const TeamSettingsPage = () => {
  const queryClient = useQueryClient();
  const { canWrite, isOwner, auth } = useAuth();
  const [pendingMember, setPendingMember] = useState<User | null>(null);
  const [pendingInvite, setPendingInvite] = useState<OrgInvite | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  const membersQuery = useQuery({
    queryKey: ['org-members'],
    enabled: canWrite,
    queryFn: async () => (await api.get<User[]>('/organizations/me/members')).data,
  });
  const invitesQuery = useQuery({
    queryKey: ['org-invites'],
    enabled: canWrite,
    queryFn: async () => (await api.get<OrgInvite[]>('/organizations/me/invites')).data,
  });
  const auditQuery = useQuery({
    queryKey: ['org-audit-logs'],
    enabled: canWrite,
    queryFn: async () => (await api.get<AuditLog[]>('/organizations/me/audit-logs')).data,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: 'VIEWER' },
  });

  const inviteMutation = useMutation({
    mutationFn: async (payload: InviteFormValues) =>
      (await api.post<{ invite: OrgInvite; inviteUrl: string; token: string }>('/organizations/me/invites', payload)).data,
    onSuccess: (data) => {
      toast.success('Invite created');
      setInviteUrl(data.inviteUrl);
      reset();
      queryClient.invalidateQueries({ queryKey: ['org-invites'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Invite failed'),
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: UserRole }) => api.patch(`/organizations/me/members/${id}`, { role }),
    onSuccess: () => {
      toast.success('Role updated');
      queryClient.invalidateQueries({ queryKey: ['org-members'] });
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Update failed'),
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/organizations/me/members/${id}`),
    onSuccess: () => {
      toast.success('Member removed');
      queryClient.invalidateQueries({ queryKey: ['org-members'] });
      setPendingMember(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Remove failed'),
  });

  const revokeInviteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/organizations/me/invites/${id}`),
    onSuccess: () => {
      toast.success('Invite revoked');
      queryClient.invalidateQueries({ queryKey: ['org-invites'] });
      setPendingInvite(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Revoke failed'),
  });

  if (!canWrite) {
    return (
      <EmptyState
        title="Team settings are restricted"
        description="Only OWNER and ADMIN roles can manage members and invites."
      />
    );
  }

  if ([membersQuery, invitesQuery].some((q) => q.isLoading)) return <LoadingSpinner label="Loading team" />;
  if (membersQuery.isError) {
    return (
      <ErrorState
        title="Unable to load team"
        action={
          <button className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white" onClick={() => membersQuery.refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Invite teammate</h2>
        <form className="mt-4 grid gap-3 md:grid-cols-[2fr_1fr_auto]" onSubmit={handleSubmit((values) => inviteMutation.mutate(values))}>
          <div>
            <input className="w-full rounded-xl border px-4 py-3" placeholder="Email" {...register('email')} />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>
          <select className="rounded-xl border px-4 py-3" {...register('role')}>
            <option value="VIEWER">Viewer</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button className="rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={inviteMutation.isPending}>
            {inviteMutation.isPending ? 'Sending...' : 'Invite'}
          </button>
        </form>
        {inviteUrl && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            Invite link: <code className="break-all">{inviteUrl}</code>
            <button
              className="ml-3 font-semibold underline"
              onClick={() => {
                void navigator.clipboard.writeText(inviteUrl);
                toast.success('Copied');
              }}
            >
              Copy
            </button>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold">Members</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(membersQuery.data ?? []).map((member) => (
                <tr key={member.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium">{member.name}</td>
                  <td className="px-4 py-3">{member.email}</td>
                  <td className="px-4 py-3">
                    {member.role === 'OWNER' || member.id === auth?.user.id ? (
                      humanizeEnum(member.role)
                    ) : (
                      <select
                        className="rounded-lg border px-2 py-1"
                        value={member.role}
                        onChange={(event) =>
                          updateRoleMutation.mutate({ id: member.id, role: event.target.value as UserRole })
                        }
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="VIEWER">Viewer</option>
                        {isOwner && <option value="OWNER">Owner</option>}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {member.role !== 'OWNER' && member.id !== auth?.user.id && (
                      <button className="text-red-600" onClick={() => setPendingMember(member)}>
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold">Pending invites</h2>
        </div>
        {!(invitesQuery.data ?? []).length ? (
          <div className="p-5">
            <EmptyState title="No pending invites" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Expires</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(invitesQuery.data ?? []).map((invite) => (
                  <tr key={invite.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">{invite.email}</td>
                    <td className="px-4 py-3">{humanizeEnum(invite.role)}</td>
                    <td className="px-4 py-3">{humanizeEnum(invite.status)}</td>
                    <td className="px-4 py-3">{formatDate(invite.expiresAt)}</td>
                    <td className="px-4 py-3">
                      {invite.status === 'PENDING' && (
                        <button className="text-red-600" onClick={() => setPendingInvite(invite)}>
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold">Recent audit activity</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {(auditQuery.data ?? []).slice(0, 10).map((log) => (
            <div key={log.id} className="px-5 py-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium text-slate-800">{log.summary}</p>
                <span className="text-xs text-slate-400">{formatDate(log.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {humanizeEnum(log.action)} · {log.entityType}
                {log.user?.name ? ` · ${log.user.name}` : ''}
              </p>
            </div>
          ))}
          {!auditQuery.data?.length && <p className="px-5 py-6 text-sm text-slate-500">No audit logs yet.</p>}
        </div>
      </section>

      <ConfirmDeleteModal
        open={Boolean(pendingMember)}
        title="Remove member"
        description={`Remove ${pendingMember?.name} from the organization?`}
        onCancel={() => setPendingMember(null)}
        onConfirm={() => pendingMember && removeMemberMutation.mutate(pendingMember.id)}
        loading={removeMemberMutation.isPending}
      />
      <ConfirmDeleteModal
        open={Boolean(pendingInvite)}
        title="Revoke invite"
        description={`Revoke invite for ${pendingInvite?.email}?`}
        onCancel={() => setPendingInvite(null)}
        onConfirm={() => pendingInvite && revokeInviteMutation.mutate(pendingInvite.id)}
        loading={revokeInviteMutation.isPending}
      />
    </div>
  );
};
