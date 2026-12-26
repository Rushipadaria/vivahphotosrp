import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, Calendar, Users, Image,
  CreditCard, UserCog, UserPlus, Globe, FileSpreadsheet, Film, User,
} from 'lucide-react';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

// Public Pages
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { VideosPage } from './pages/VideosPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';

// Admin Pages
import { AdminOverview } from './admin/AdminOverview';
import { AdminBookings } from './admin/AdminBookings';
import { AdminCalendar } from './admin/AdminCalendar';
import { AdminClients } from './admin/AdminClients';
import { AdminAlbums } from './admin/AdminAlbums';
import { AdminPayments } from './admin/AdminPayments';
import { AdminTeam } from './admin/AdminTeam';
import { AdminRegisterPanel } from './admin/AdminRegisterPanel';
import { AdminCMS } from './admin/AdminCMS';
import { AdminExports } from './admin/AdminExports';

// Client Pages
import { ClientHome } from './client/ClientHome';
import { ClientBookings } from './client/ClientBookings';
import { ClientAlbums } from './client/ClientAlbums';
import { ClientVideos } from './client/ClientVideos';
import { ClientPayments } from './client/ClientPayments';
import { ClientProfile } from './client/ClientProfile';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: <CalendarDays className="h-4 w-4" /> },
  { to: '/admin/calendar', label: 'Calendar', icon: <Calendar className="h-4 w-4" /> },
  { to: '/admin/clients', label: 'Clients', icon: <Users className="h-4 w-4" /> },
  { to: '/admin/albums', label: 'Client Albums', icon: <Image className="h-4 w-4" /> },
  { to: '/admin/payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
  { to: '/admin/team', label: 'Team & Staff', icon: <UserCog className="h-4 w-4" /> },
  { to: '/admin/register', label: 'Register Panel', icon: <UserPlus className="h-4 w-4" /> },
  { to: '/admin/cms', label: 'Website CMS', icon: <Globe className="h-4 w-4" /> },
  { to: '/admin/exports', label: 'Excel Exports', icon: <FileSpreadsheet className="h-4 w-4" /> },
];

const CLIENT_NAV = [
  { to: '/client', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/client/bookings', label: 'My Bookings', icon: <CalendarDays className="h-4 w-4" /> },
  { to: '/client/albums', label: 'My Albums', icon: <Image className="h-4 w-4" /> },
  { to: '/client/videos', label: 'My Videos', icon: <Film className="h-4 w-4" /> },
  { to: '/client/payments', label: 'My Payments', icon: <CreditCard className="h-4 w-4" /> },
  { to: '/client/profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Website */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          {/* Separate Login Experiences */}
          <Route path="/admin/login" element={<LoginPage mode="admin" />} />
          <Route path="/client/login" element={<LoginPage mode="client" />} />

          {/* Admin Dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <DashboardLayout
                  title="Admin Dashboard"
                  subtitle="Studio Management"
                  navItems={ADMIN_NAV}
                />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminOverview />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="calendar" element={<AdminCalendar />} />
            <Route path="clients" element={<AdminClients />} />
            <Route path="albums" element={<AdminAlbums />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="team" element={<AdminTeam />} />
            <Route path="register" element={<AdminRegisterPanel />} />
            <Route path="cms" element={<AdminCMS />} />
            <Route path="exports" element={<AdminExports />} />
          </Route>

          {/* Client Portal */}
          <Route
            path="/client"
            element={
              <ProtectedRoute role="client">
                <DashboardLayout
                  title="Client Portal"
                  subtitle="Private Gallery"
                  navItems={CLIENT_NAV}
                />
              </ProtectedRoute>
            }
          >
            <Route index element={<ClientHome />} />
            <Route path="bookings" element={<ClientBookings />} />
            <Route path="albums" element={<ClientAlbums />} />
            <Route path="videos" element={<ClientVideos />} />
            <Route path="payments" element={<ClientPayments />} />
            <Route path="profile" element={<ClientProfile />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
