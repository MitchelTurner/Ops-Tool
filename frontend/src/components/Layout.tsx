import { ArrowLeftStartOnRectangleIcon } from '@heroicons/react/24/outline';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Sidebar } from './Sidebar';

export const Layout = () => {
  const { auth, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <Sidebar />
      <div className="flex-1">
        <header className="border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">{auth?.organization.name}</p>
              <p className="text-xs text-slate-500">{auth?.user.name} · {auth?.user.role}</p>
            </div>
            <button className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600" onClick={logout}>
              <ArrowLeftStartOnRectangleIcon className="h-4 w-4" />
              Logout
            </button>
          </div>
        </header>
        <main className="p-6"><Outlet /></main>
      </div>
    </div>
  );
};
