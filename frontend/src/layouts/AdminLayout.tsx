import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  Users,
  Images,
  CreditCard,
  UserCheck,
  Youtube,
  Settings,
  FileSpreadsheet,
  MessageSquare,
  Bell,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Camera,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const adminLinks = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: BookOpen },
  { to: '/admin/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/admin/clients', label: 'Clients', icon: Users },
  { to: '/admin/albums', label: 'Albums & Media', icon: Images },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/team', label: 'Team', icon: UserCheck },
  { to: '/admin/portfolio', label: 'Portfolio', icon: Camera },
  { to: '/admin/videos', label: 'YouTube', icon: Youtube },
  { to: '/admin/cms', label: 'Website CMS', icon: Settings },
  { to: '/admin/exports', label: 'Excel Exports', icon: FileSpreadsheet },
  { to: '/admin/messages', label: 'Inquiries', icon: MessageSquare },
  { to: '/admin/notifications', label: 'Notifications & Logs', icon: Bell },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-dark-charcoal text-white">
      <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
        <Link to="/admin" className="flex flex-col">
          <span className="font-serif text-lg font-medium tracking-wide text-white">
            Vivah Photos
          </span>
          <span className="text-[10px] uppercase tracking-[0.24em] text-gold">
            Studio Admin
          </span>
        </Link>
        <button
          type="button"
          className="text-white/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {adminLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-gold text-white'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 px-2">
          <p className="truncate text-sm font-medium text-white">{user?.fullName}</p>
          <p className="truncate text-xs text-white/50">{user?.email}</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-white/15 px-3 py-2 text-xs text-white/80 hover:border-gold hover:text-gold"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-white/15 px-3 py-2 text-xs text-white/80 hover:border-red-400 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-charcoal/10 bg-white px-5 lg:px-8">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-sm p-1.5 text-charcoal lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu className="h-6 w-6" />
          </button>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-charcoal/55">
            Vivah Photos Bharuch · Management Console
          </p>
          <div className="hidden text-xs text-charcoal/60 sm:block">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
