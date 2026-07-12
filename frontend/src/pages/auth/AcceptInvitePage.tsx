import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormValues = z.infer<typeof schema>;

export const AcceptInvitePage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { acceptInvite } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    if (!token) {
      toast.error('Invite token is missing');
      return;
    }
    try {
      await acceptInvite({ token, name: values.name, password: values.password });
      toast.success('Welcome to the team');
      navigate('/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Unable to accept invite');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-500">Ops Tool</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">Accept invite</h1>
        <p className="mt-2 text-sm text-slate-500">Create your account to join the organization.</p>
        {!token && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">This invite link is missing a token.</p>}
        <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
            <input className="w-full rounded-xl border border-slate-200 px-4 py-3" {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <input type="password" className="w-full rounded-xl border border-slate-200 px-4 py-3" {...register('password')} />
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>
          <button className="w-full rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white" disabled={isSubmitting || !token}>
            {isSubmitting ? 'Creating account...' : 'Join organization'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-500">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
