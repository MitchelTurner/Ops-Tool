import { NavLink, Outlet } from 'react-router-dom';
import { classNames } from '../../lib/utils';
import { PageHeader } from '../../components/PageHeader';

const tabs = [
  { to: '/settings/team', label: 'Team' },
  { to: '/settings/billing', label: 'Billing' },
];

export const SettingsLayout = () => (
  <div>
    <PageHeader title="Settings" description="Manage organization members, invites, and billing." />
    <div className="mb-6 flex gap-2 border-b border-slate-200">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            classNames(
              'border-b-2 px-4 py-2 text-sm font-medium transition',
              isActive ? 'border-brand-500 text-brand-500' : 'border-transparent text-slate-500 hover:text-slate-800',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
    <Outlet />
  </div>
);
