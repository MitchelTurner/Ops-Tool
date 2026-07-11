import { ChartBarSquareIcon, ClipboardDocumentListIcon, Cog6ToothIcon, DocumentDuplicateIcon, HomeIcon, IdentificationIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';
import { NavLink } from 'react-router-dom';
import { classNames } from '../lib/utils';

const links = [
  { to: '/', label: 'Dashboard', icon: HomeIcon },
  { to: '/aircraft', label: 'Aircraft', icon: PaperAirplaneIcon },
  { to: '/flights', label: 'Flights', icon: ChartBarSquareIcon },
  { to: '/maintenance', label: 'Maintenance', icon: Cog6ToothIcon },
  { to: '/pilots', label: 'Pilots', icon: IdentificationIcon },
  { to: '/documents', label: 'Documents', icon: DocumentDuplicateIcon },
  { to: '/audit', label: 'Audit', icon: ClipboardDocumentListIcon },
];

export const Sidebar = () => (
  <aside className="flex w-full flex-col border-r border-slate-200 bg-slate-900 text-slate-100 md:w-64">
    <div className="border-b border-slate-800 px-6 py-5">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Ops Tool</p>
      <h1 className="mt-2 text-xl font-semibold">Drone Compliance</h1>
    </div>
    <nav className="flex-1 space-y-1 px-3 py-4">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              classNames(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition',
                isActive ? 'bg-brand-500 text-white shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white',
              )
            }
          >
            <Icon className="h-5 w-5" />
            <span>{link.label}</span>
          </NavLink>
        );
      })}
    </nav>
  </aside>
);
