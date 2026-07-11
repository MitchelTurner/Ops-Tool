import { useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { humanizeEnum } from '../../lib/utils';
import type { BillingPlan, Organization } from '../../types';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';

export const BillingSettingsPage = () => {
  const { isOwner, auth, setAuth } = useAuth();

  const orgQuery = useQuery({
    queryKey: ['organization-me'],
    queryFn: async () => (await api.get<Organization>('/organizations/me')).data,
  });

  const plansQuery = useQuery({
    queryKey: ['billing-plans'],
    queryFn: async () => (await api.get<{ plans: BillingPlan[] }>('/billing/plans')).data.plans,
  });

  useEffect(() => {
    if (!auth || !orgQuery.data) return;
    if (orgQuery.data.plan !== auth.organization.plan) {
      setAuth({ ...auth, organization: { ...auth.organization, plan: orgQuery.data.plan } });
    }
  }, [auth, orgQuery.data, setAuth]);

  const checkoutMutation = useMutation({
    mutationFn: async (priceId: string) => (await api.post<{ url: string }>('/billing/checkout', { priceId })).data,
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url;
      else toast.error('Checkout URL missing');
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Checkout failed'),
  });

  const portalMutation = useMutation({
    mutationFn: async () => (await api.get<{ url: string }>('/billing/portal')).data,
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url;
      else toast.error('Portal URL missing');
    },
    onError: (error: any) => toast.error(error.response?.data?.message || 'Portal unavailable'),
  });

  if ([orgQuery, plansQuery].some((q) => q.isLoading)) return <LoadingSpinner label="Loading billing" />;
  if (orgQuery.isError || plansQuery.isError) {
    return (
      <ErrorState
        title="Unable to load billing"
        action={
          <button
            className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white"
            onClick={() => {
              void orgQuery.refetch();
              void plansQuery.refetch();
            }}
          >
            Retry
          </button>
        }
      />
    );
  }

  const organization = orgQuery.data!;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-500">Current plan</p>
        <p className="mt-2 text-2xl font-bold text-slate-900">{humanizeEnum(organization.plan)}</p>
        {isOwner && organization.stripeCustomerId && (
          <button
            className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-sm"
            onClick={() => portalMutation.mutate()}
            disabled={portalMutation.isPending}
          >
            {portalMutation.isPending ? 'Opening...' : 'Open billing portal'}
          </button>
        )}
      </div>

      {!isOwner ? (
        <EmptyState title="Billing is OWNER-only" description="Ask an organization owner to manage subscription changes." />
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {(plansQuery.data ?? []).map((plan) => (
            <div key={plan.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                {plan.features.map((feature) => (
                  <li key={feature}>• {feature}</li>
                ))}
              </ul>
              {plan.id !== 'FREE' && plan.priceId && organization.plan !== plan.id && (
                <button
                  className="mt-5 w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
                  onClick={() => checkoutMutation.mutate(plan.priceId!)}
                  disabled={checkoutMutation.isPending}
                >
                  Upgrade
                </button>
              )}
              {organization.plan === plan.id && (
                <p className="mt-5 text-center text-sm font-medium text-brand-500">Current plan</p>
              )}
              {plan.id !== 'FREE' && !plan.priceId && (
                <p className="mt-5 text-center text-xs text-slate-400">Stripe price not configured</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
