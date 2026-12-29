import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  Home,
  BookOpen,
  Images,
  Video,
  CreditCard,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const clientLinks = [
  { to: '/client', label: 'Dashboard', icon: Home, end: true },
  { to: '/client/bookings', label: 'My Bookings', icon: BookOpen },
  { to: '/client/albums', label: 'My Albums', icon: Images },
  { to: '/client/videos', label: 'My Videos', icon: Video },
  { to: '/client/payments', label: 'My Payments', icon: CreditCard },
  { to: '/client/profile', label: 'My Profile', icon: User },
];

export function ClientLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/client/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-white">
        <div className="section-container flex h-20 items-center justify-between">
          <Link to="/client" className="flex flex-col">
            <span className="font-serif text-xl font-medium text-charcoal">Vivah Photos</span>
            <span className="text-[10px] uppercase tracking-[0.26em] text-gold">
              Client Portal
            </span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            {clientLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                    isActive ? 'text-gold' : 'text-charcoal/70 hover:text-gold'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-4 lg:flex">
            <span className="text-xs text-charcoal/60">{user?.fullName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-sm border border-charcoal/20 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-charcoal hover:border-gold hover:text-gold"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>

          <button
            type="button"
            className="p-2 text-charcoal lg:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-charcoal/10 bg-white px-6 py-4 lg:hidden">
            <div className="flex flex-col gap-3">
              {clientLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 text-sm ${
                        isActive ? 'font-medium text-gold' : 'text-charcoal/75'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex items-center gap-2 border-t border-charcoal/10 pt-3 text-sm text-red-700"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="section-container flex-1 py-10">
        <Outlet />
      </main>
    </div>
  );
}
