import {
  Bars3Icon,
  ChartBarSquareIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  DocumentDuplicateIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  IdentificationIcon,
  PaperAirplaneIcon,
  ShieldCheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { NavLink } from 'react-router-dom';
import { classNames } from '../lib/utils';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: HomeIcon },
  { to: '/aircraft', label: 'Aircraft', icon: PaperAirplaneIcon },
  { to: '/flights', label: 'Flights', icon: ChartBarSquareIcon },
  { to: '/authorizations', label: 'Authorizations', icon: ShieldCheckIcon },
  { to: '/incidents', label: 'Incidents', icon: ExclamationTriangleIcon },
  { to: '/maintenance', label: 'Maintenance', icon: Cog6ToothIcon },
  { to: '/pilots', label: 'Pilots', icon: IdentificationIcon },
  { to: '/documents', label: 'Documents', icon: DocumentDuplicateIcon },
  { to: '/audit', label: 'Audit', icon: ClipboardDocumentListIcon },
  { to: '/settings/team', label: 'Settings', icon: ClipboardDocumentCheckIcon },
];

export const Sidebar = ({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) => (
  <>
    <div
      className={classNames(
        'fixed inset-0 z-40 bg-slate-950/40 transition md:hidden',
        open ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
      onClick={onClose}
    />
    <aside
      className={classNames(
        'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-slate-900 text-slate-100 transition-transform md:static md:z-auto md:w-64 md:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Ops Tool</p>
          <h1 className="mt-2 text-xl font-semibold">Drone Compliance</h1>
        </div>
        <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 md:hidden" onClick={onClose} aria-label="Close menu">
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/dashboard'}
              onClick={onClose}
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
  </>
);

export const MobileMenuButton = ({ onClick }: { onClick: () => void }) => (
  <button className="rounded-lg border border-slate-200 p-2 text-slate-600 md:hidden" onClick={onClick} aria-label="Open menu">
    <Bars3Icon className="h-5 w-5" />
  </button>
);
