import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, ExternalLink } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { OFFICIAL_INFO } from '../services/constants';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

export function DashboardLayout({
  title,
  subtitle,
  navItems,
}: {
  title: string;
  subtitle: string;
  navItems: NavItem[];
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const dest = user?.role === 'admin' ? '/admin/login' : '/client/login';
    await logout();
    navigate(dest);
  };

  return (
    <div className="flex min-h-screen bg-ivory text-charcoal">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-dark/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-dark text-ivory transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-ivory/10 px-5">
          <div>
            <p className="font-serif text-lg font-medium tracking-wide text-ivory">
              {OFFICIAL_INFO.businessName}
            </p>
            <p className="text-[10px] uppercase tracking-[0.22em] text-gold">{subtitle}</p>
          </div>
          <button
            type="button"
            className="text-ivory/70 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-sm px-3.5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] transition ${
                  isActive
                    ? 'bg-gold text-white'
                    : 'text-ivory/75 hover:bg-ivory/10 hover:text-ivory'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-ivory/10 p-4 space-y-2">
          <div className="px-2 pb-2">
            <p className="truncate text-sm font-medium text-ivory">{user?.full_name}</p>
            <p className="truncate text-xs text-ivory/50">{user?.email}</p>
          </div>
          <Link
            to="/"
            className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-xs text-ivory/70 transition hover:bg-ivory/10 hover:text-ivory"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-xs text-rose-300 transition hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-beige bg-ivory/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-beige text-dark lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-serif text-xl font-medium text-dark sm:text-2xl">{title}</h1>
          </div>
          <div className="hidden items-center gap-3 text-xs text-charcoal/60 sm:flex">
            <span className="uppercase tracking-[0.18em]">{subtitle}</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
