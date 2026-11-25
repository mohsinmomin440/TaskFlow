import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const LABEL_MAP = {
  dashboard: 'Dashboard',
  tasks: 'My Tasks',
  projects: 'Projects',
  kanban: 'Kanban Board',
  calendar: 'Calendar',
  team: 'Team',
  notifications: 'Notifications',
  analytics: 'Analytics',
  profile: 'Profile',
  settings: 'Settings',
  workspace: 'Workspace Settings',
};

export default function Breadcrumbs() {
  const location = useLocation();
  const segments = location.pathname.split('/').filter(Boolean);

  if (!segments.length) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#9299AA]">
      <Link to="/dashboard" className="hover:text-[#F5F6FA] inline-flex items-center">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {segments.map((seg, idx) => {
        const path = `/${segments.slice(0, idx + 1).join('/')}`;
        const isLast = idx === segments.length - 1;
        const label =
          LABEL_MAP[seg] || (seg.length === 24 && /^[a-f0-9]+$/i.test(seg) ? 'Details' : seg);

        return (
          <span key={path} className="inline-flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-[#687083]" />
            {isLast ? (
              <span className="font-medium text-[#F5F6FA] capitalize">{label}</span>
            ) : (
              <Link to={path} className="hover:text-[#F5F6FA] capitalize">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
