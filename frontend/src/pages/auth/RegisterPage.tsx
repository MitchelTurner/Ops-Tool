import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { AuthShell } from '../../components/AuthShell';
import { useAuth } from '../../hooks/useAuth';

const schema = z.object({
  orgName: z.string().min(2, 'Organization name is required'),
  userName: z.string().min(2, 'Your name is required'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormValues = z.infer<typeof schema>;

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { register: registerUser, isAuthenticated } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const onSubmit = async (values: FormValues) => {
    try {
      await registerUser(values);
      toast.success('Workspace created');
      navigate('/dashboard');
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Registration failed';
      toast.error(message);
    }
  };

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Spin up an organization account and start tracking compliance records immediately."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-500">
            Sign in
          </Link>
        </>
      }
    >
      <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium text-slate-700">Organization name</label>
          <input
            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none ring-brand-500 focus:ring-2"
            placeholder="AeroOps LLC"
            {...register('orgName')}
          />
          {errors.orgName && <p className="mt-1 text-xs text-red-600">{errors.orgName.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Your name</label>
          <input
            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none ring-brand-500 focus:ring-2"
            {...register('userName')}
          />
          {errors.userName && <p className="mt-1 text-xs text-red-600">{errors.userName.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input
            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none ring-brand-500 focus:ring-2"
            autoComplete="email"
            {...register('email')}
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
          <input
            type="password"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none ring-brand-500 focus:ring-2"
            autoComplete="new-password"
            {...register('password')}
          />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
        </div>
        <button
          className="md:col-span-2 rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Creating workspace...' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
};
