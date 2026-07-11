import { useState } from 'react';
import { ArrowLeftStartOnRectangleIcon } from '@heroicons/react/24/outline';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { MobileMenuButton, Sidebar } from './Sidebar';

export const Layout = () => {
  const { auth, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <Sidebar open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <MobileMenuButton onClick={() => setMobileNavOpen(true)} />
              <div>
                <p className="text-sm font-semibold text-slate-900">{auth?.organization.name}</p>
                <p className="text-xs text-slate-500">
                  {auth?.user.name} · {auth?.user.role}
                </p>
              </div>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600"
              onClick={() => void logout()}
            >
              <ArrowLeftStartOnRectangleIcon className="h-4 w-4" />
              Logout
            </button>
          </div>
        </header>
        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
