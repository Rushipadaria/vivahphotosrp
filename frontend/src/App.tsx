import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { ClientLayout } from './layouts/ClientLayout';
import { LoginPage } from './layouts/LoginPage';

import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { VideosPage } from './pages/VideosPage';
import { ContactPage } from './pages/ContactPage';

import { AdminOverviewPage } from './admin/AdminOverviewPage';
import { AdminBookingsPage } from './admin/AdminBookingsPage';
import { AdminCalendarPage } from './admin/AdminCalendarPage';
import { AdminClientsPage } from './admin/AdminClientsPage';
import { AdminAlbumsPage } from './admin/AdminAlbumsPage';
import { AdminPaymentsPage } from './admin/AdminPaymentsPage';
import { AdminTeamPage } from './admin/AdminTeamPage';
import { AdminPortfolioPage } from './admin/AdminPortfolioPage';
import { AdminVideosPage } from './admin/AdminVideosPage';
import { AdminCmsPage } from './admin/AdminCmsPage';
import { AdminExportsPage } from './admin/AdminExportsPage';
import { AdminMessagesPage } from './admin/AdminMessagesPage';
import { AdminNotificationsPage } from './admin/AdminNotificationsPage';

import { ClientHomePage } from './client/ClientHomePage';
import { ClientBookingsPage } from './client/ClientBookingsPage';
import { ClientAlbumsPage } from './client/ClientAlbumsPage';
import { ClientVideosPage } from './client/ClientVideosPage';
import { ClientPaymentsPage } from './client/ClientPaymentsPage';
import { ClientProfilePage } from './client/ClientProfilePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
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

            {/* Separate Auth Portals */}
            <Route path="/admin/login" element={<LoginPage portal="admin" />} />
            <Route path="/client/login" element={<LoginPage portal="client" />} />

            {/* Protected Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="calendar" element={<AdminCalendarPage />} />
              <Route path="clients" element={<AdminClientsPage />} />
              <Route path="albums" element={<AdminAlbumsPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="team" element={<AdminTeamPage />} />
              <Route path="portfolio" element={<AdminPortfolioPage />} />
              <Route path="videos" element={<AdminVideosPage />} />
              <Route path="cms" element={<AdminCmsPage />} />
              <Route path="exports" element={<AdminExportsPage />} />
              <Route path="messages" element={<AdminMessagesPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
            </Route>

            {/* Protected Client Portal */}
            <Route
              path="/client"
              element={
                <ProtectedRoute role="client">
                  <ClientLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<ClientHomePage />} />
              <Route path="bookings" element={<ClientBookingsPage />} />
              <Route path="albums" element={<ClientAlbumsPage />} />
              <Route path="videos" element={<ClientVideosPage />} />
              <Route path="payments" element={<ClientPaymentsPage />} />
              <Route path="profile" element={<ClientProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
