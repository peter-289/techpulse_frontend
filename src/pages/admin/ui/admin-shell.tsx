import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tags,
  Users,
  UserCircle,
  X,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { ROUTE_PATHS } from '../../../app/router/route-paths';
import { useClickOutside } from '@/shared/lib/use-click-outside';

const groups = [
  { label: 'Workspace', links: [{ section: 'overview', label: 'Dashboard overview', Icon: LayoutDashboard }] },
  { label: 'Marketplace', links: [{ section: 'software', label: 'Software review', Icon: ClipboardList }, { section: 'categories', label: 'Categories', Icon: Tags }] },
  { label: 'People & reports', links: [{ section: 'users', label: 'User management', Icon: Users }, { section: 'analytics', label: 'Reports & analytics', Icon: BarChart3 }] },
  { label: 'Operations', links: [{ section: 'health', label: 'System health', Icon: Activity }, { section: 'logs', label: 'Activity logs', Icon: ClipboardList }, { section: 'events', label: 'Domain events', Icon: Activity }, { section: 'security', label: 'Security monitoring', Icon: ShieldAlert }, { section: 'notifications', label: 'Notifications', Icon: Bell }] },
  { label: 'Administration', links: [{ section: 'settings', label: 'System settings', Icon: Settings }, { section: 'profile', label: 'Admin profile', Icon: UserCircle }] },
] as const;

export default function AdminShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const activeLinkRef = useRef<HTMLAnchorElement>(null);
  const currentSection = location.hash.slice(1) || 'overview';
  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 768;
  const isCompactScreen = typeof window !== 'undefined' && window.innerWidth < 1024;

  const closeMenu = useCallback((restoreFocus = false) => {
    setExpanded(false);
    if (restoreFocus) menuButtonRef.current?.focus();
  }, []);

  useClickOutside(expanded, [sidebarRef, menuButtonRef], () => closeMenu());

  useEffect(() => {
    if (expanded) {
      activeLinkRef.current?.focus();
      return undefined;
    }
    return undefined;
  }, [expanded]);

  useEffect(() => {
    if (!isSmallScreen) return undefined;
    document.body.style.overflow = expanded ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [expanded, isSmallScreen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && expanded) closeMenu(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [closeMenu, expanded]);

  return (
    <div className="min-h-screen bg-admin-bg font-admin text-admin-text">
      <button
        ref={menuButtonRef}
        type="button"
        className="fixed left-4 top-4 z-40 inline-flex min-h-11 min-w-11 items-center justify-center rounded-admin-control border border-admin-border bg-admin-surface text-admin-text shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary"
        aria-label={expanded ? 'Close navigation' : 'Open navigation'}
        aria-controls="admin-navigation"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
      </button>
      {expanded && isSmallScreen && <button type="button" className="fixed inset-0 z-20 bg-slate-950/40" aria-label="Close navigation" onClick={() => closeMenu()} />}
      <aside ref={sidebarRef} id="admin-navigation" className={`fixed inset-y-0 left-0 z-30 flex w-16 flex-col border-r border-admin-border bg-admin-surface px-2 py-5 text-admin-text transition-[width,transform] duration-150 ease-out ${expanded ? 'w-64' : ''} ${isSmallScreen && !expanded ? '-translate-x-full' : ''} `}>
        <div className={`flex items-center gap-2 pb-6 ${expanded ? 'px-2' : 'justify-center'}`}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-admin-control border border-admin-primary/30 text-admin-primary"><ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" /></span>
          <div className={expanded ? '' : 'hidden'}><p className="m-0 text-sm font-semibold">TechPulse</p><span className="text-xs text-admin-text-muted">Administration</span></div>
        </div>
        <div className={`mb-4 ${expanded ? '' : 'hidden'}`}>
          <button type="button" className="flex min-h-9 w-full items-center gap-2 rounded-admin-control border border-admin-border bg-admin-surface-muted px-2 text-xs text-admin-text-secondary hover:bg-admin-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary" onClick={() => closeMenu()} aria-label="Collapse navigation">
            <PanelLeftClose size={16} aria-hidden="true" /> Collapse menu
          </button>
        </div>
        <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto">
          {groups.map((group) => <div key={group.label} className="mb-5">
            <p className={`mb-2 px-2 text-xs font-medium uppercase tracking-wide text-admin-text-muted ${expanded ? '' : 'hidden'}`}>{group.label}</p>
            <div className="grid gap-1">
              {group.links.map(({ section, label, Icon }, index) => {
                const active = location.pathname === ROUTE_PATHS.admin && currentSection === section;
                return <NavLink key={section} ref={index === 0 && group.label === 'Workspace' ? activeLinkRef : undefined} to={`${ROUTE_PATHS.admin}#${section}`} onClick={() => { if (isCompactScreen) closeMenu(); }} title={expanded ? undefined : label} className={`relative flex min-h-9 items-center gap-2 rounded-admin-control border px-2 text-sm no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary ${expanded ? '' : 'justify-center'} ${active ? 'border-transparent bg-admin-primary-soft font-medium text-admin-primary before:absolute before:left-0 before:h-5 before:w-0.5 before:bg-admin-primary' : 'border-transparent text-admin-text-secondary hover:bg-admin-surface-muted hover:text-admin-text'}`} aria-current={active ? 'page' : undefined}>
                  <Icon size={18} strokeWidth={1.75} aria-hidden="true" /><span className={expanded ? '' : 'hidden'}>{label}</span>
                </NavLink>;
              })}
            </div>
          </div>)}
        </nav>
        <div className={`border-t border-admin-border px-2 pt-4 text-xs leading-4 text-admin-text-muted ${expanded ? '' : 'hidden'}`}>Restricted administrator workspace</div>
        {expanded && <button type="button" className="mt-3 flex min-h-9 items-center gap-2 rounded-admin-control px-2 text-left text-xs text-admin-text-secondary hover:bg-admin-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary" onClick={() => closeMenu()}>Admin profile</button>}
      </aside>
      <main className="min-w-0 pl-16">{children}</main>
    </div>
  );
}
