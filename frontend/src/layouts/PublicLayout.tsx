import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Phone, Mail, MapPin, Instagram, Youtube, Globe } from 'lucide-react';
import { OFFICIAL_INFO } from '../services/constants';
import { apiRequest, resolveMediaUrl } from '../services/api';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/videos', label: 'Videos' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    apiRequest<Record<string, string>>('/public/settings')
      .then((s) => {
        if (s.logo_url) setLogoUrl(resolveMediaUrl(s.logo_url));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-beige/80 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 group">
            {logoUrl ? (
              <img src={logoUrl} alt={OFFICIAL_INFO.businessName} className="h-11 w-auto object-contain" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-gold/60 bg-dark font-serif text-lg font-medium tracking-wider text-gold">
                VP
              </div>
            )}
            <div className="leading-tight">
              <span className="block font-serif text-xl font-semibold tracking-wide text-dark sm:text-2xl">
                {OFFICIAL_INFO.businessName}
              </span>
              <span className="hidden text-[10px] uppercase tracking-[0.26em] text-gold sm:block">
                Since 1989
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-xs uppercase tracking-[0.2em] transition-colors ${
                    isActive ? 'font-semibold text-gold-dark' : 'text-charcoal/80 hover:text-gold-dark'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="ml-2 flex items-center gap-3 border-l border-beige pl-5">
              <Link
                to="/client/login"
                className="text-xs uppercase tracking-[0.18em] text-charcoal/75 transition hover:text-dark"
              >
                Client Portal
              </Link>
              <Link to="/contact" className="btn-primary !px-4 !py-2.5">
                Book Now
              </Link>
            </div>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-beige text-dark lg:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="border-t border-beige bg-ivory px-4 py-5 lg:hidden">
            <nav className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `rounded-sm px-3 py-2 text-xs uppercase tracking-[0.2em] ${
                      isActive ? 'bg-beige/70 font-semibold text-dark' : 'text-charcoal/80'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-beige pt-3">
                <Link to="/client/login" className="btn-secondary w-full">
                  Client Login
                </Link>
                <Link to="/admin/login" className="btn-ghost w-full">
                  Admin Login
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-dark text-ivory/90">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            {/* Brand */}
            <div className="lg:col-span-1">
              <h3 className="font-serif text-2xl font-medium tracking-wide text-ivory">
                {OFFICIAL_INFO.businessName}
              </h3>
              <p className="mt-1 text-xs uppercase tracking-[0.22em] text-gold">
                {OFFICIAL_INFO.tagline}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ivory/70">
                Professional photography and live videography studio since 1989. Serving families, industries, and institutions with timeless imagery.
              </p>
              <div className="mt-5 flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-ivory/70">
                <Globe className="h-3.5 w-3.5 text-gold" />
                <span>India | Canada | United Kingdom</span>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-serif text-lg tracking-wide text-ivory">Navigation</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-ivory/70">
                {NAV_LINKS.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="transition hover:text-gold">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h4 className="font-serif text-lg tracking-wide text-ivory">Contact</h4>
              <ul className="mt-4 space-y-3 text-sm text-ivory/75">
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <a href={`tel:${OFFICIAL_INFO.phoneTel}`} className="transition hover:text-gold">
                    {OFFICIAL_INFO.phone}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <a href={`mailto:${OFFICIAL_INFO.email}`} className="break-all transition hover:text-gold">
                    {OFFICIAL_INFO.email}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <a
                    href={OFFICIAL_INFO.googleMaps}
                    target="_blank"
                    rel="noreferrer"
                    className="leading-relaxed transition hover:text-gold"
                  >
                    {OFFICIAL_INFO.address}
                  </a>
                </li>
              </ul>
            </div>

            {/* Social & Portals */}
            <div>
              <h4 className="font-serif text-lg tracking-wide text-ivory">Connect</h4>
              <div className="mt-4 flex flex-col gap-2.5 text-sm">
                <a
                  href={OFFICIAL_INFO.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 text-ivory/75 transition hover:text-gold"
                >
                  <Instagram className="h-4 w-4 text-gold" />
                  Instagram
                </a>
                <a
                  href={OFFICIAL_INFO.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 text-ivory/75 transition hover:text-gold"
                >
                  <Youtube className="h-4 w-4 text-gold" />
                  YouTube Channel
                </a>
              </div>
              <div className="mt-6 border-t border-ivory/15 pt-4 flex flex-col gap-2 text-xs uppercase tracking-[0.18em]">
                <Link to="/client/login" className="text-ivory/70 transition hover:text-gold">
                  Client Login
                </Link>
                <Link to="/admin/login" className="text-ivory/50 transition hover:text-gold">
                  Admin Login
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-ivory/10 pt-6 text-xs text-ivory/50 sm:flex-row">
            <p>© {new Date().getFullYear()} {OFFICIAL_INFO.businessName}. All rights reserved.</p>
            <p>Bharuch, Gujarat • India | Canada | United Kingdom</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
