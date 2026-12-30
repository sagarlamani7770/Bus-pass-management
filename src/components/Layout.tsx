import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  Search,
  Layers,
  BarChart3,
  Users,
  LogOut,
  Menu,
  X,
  Bus,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/new-application', label: 'New Application', icon: FilePlus2 },
  { to: '/applications', label: 'Applications', icon: ClipboardList },
  { to: '/search', label: 'Search & Deliver', icon: Search },
  { to: '/status', label: 'Status Board', icon: Layers },
  { to: '/reports', label: 'Reports', icon: BarChart3, adminOnly: true },
  { to: '/workers', label: 'Workers', icon: Users, adminOnly: true },
];

interface SidebarContentProps {
  navItems: NavItem[];
  profileName: string;
  isAdmin: boolean;
  onClose: () => void;
  onSignOut: () => void;
}

function SidebarContent({
  navItems,
  profileName,
  isAdmin,
  onClose,
  onSignOut,
}: SidebarContentProps) {
  return (
    <div className="flex flex-col h-full bg-navy-900 text-white">
      <div className="flex items-center justify-between px-5 py-5 border-b border-navy-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center border border-white/15">
            <Bus className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight leading-tight">BusPass Centre</h1>
            <p className="text-[11px] text-navy-200">Student Pass Portal</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-navy-200 hover:text-white hover:bg-navy-800"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-navy-100 hover:bg-navy-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-navy-800">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-navy-800/60">
          <div className="w-8 h-8 rounded-full bg-navy-700 flex items-center justify-center text-xs font-bold uppercase">
            {profileName.slice(0, 2) || 'ST'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{profileName}</p>
            <p className="text-[11px] text-navy-200 flex items-center gap-1 capitalize">
              {isAdmin ? (
                <>
                  <ShieldCheck className="w-3 h-3 text-emerald-400" /> Admin
                </>
              ) : (
                <>
                  <UserCheck className="w-3 h-3 text-sky-300" /> Worker
                </>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-navy-100 hover:bg-red-600/20 hover:text-red-200 border border-navy-700 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function Layout() {
  const { profile, isAdmin, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const currentTitle =
    visibleNavItems.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    )?.label ?? 'Bus Pass Portal';

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 no-print">
        <div className="fixed inset-y-0 left-0 w-64">
          <SidebarContent
            navItems={visibleNavItems}
            profileName={profile?.full_name || 'Staff Member'}
            isAdmin={isAdmin}
            onClose={() => setSidebarOpen(false)}
            onSignOut={() => signOut()}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-64 z-50 shadow-xl">
            <SidebarContent
              navItems={visibleNavItems}
              profileName={profile?.full_name || 'Staff Member'}
              isAdmin={isAdmin}
              onClose={() => setSidebarOpen(false)}
              onSignOut={() => signOut()}
            />
          </div>
        </div>
      )}

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold text-navy-900">{currentTitle}</h2>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
