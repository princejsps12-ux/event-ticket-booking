import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { AdminRoute, GuestRoute, ProtectedRoute } from '@/auth/ProtectedRoute';
import { AdminEventsPage } from '@/pages/admin/AdminEventsPage';
import { CreateEventPage } from '@/pages/admin/CreateEventPage';
import { BookingsPage } from '@/pages/BookingsPage';
import { EventsPage } from '@/pages/EventsPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';

export function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<EventsPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminEventsPage />} />
            <Route path="/admin/events/new" element={<CreateEventPage />} />
            {/* Unknown admin addresses are still behind the guard: users are sent home first. */}
            <Route path="/admin/*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
