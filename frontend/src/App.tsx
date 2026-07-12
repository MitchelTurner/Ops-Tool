import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { AcceptInvitePage } from './pages/auth/AcceptInvitePage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { AircraftPage } from './pages/aircraft/AircraftPage';
import { AircraftDetailPage } from './pages/aircraft/AircraftDetailPage';
import { FlightsPage } from './pages/flights/FlightsPage';
import { AuthorizationsPage } from './pages/authorizations/AuthorizationsPage';
import { IncidentsPage } from './pages/incidents/IncidentsPage';
import { MaintenancePage } from './pages/maintenance/MaintenancePage';
import { PilotsPage } from './pages/pilots/PilotsPage';
import { PilotDetailPage } from './pages/pilots/PilotDetailPage';
import { DocumentsPage } from './pages/documents/DocumentsPage';
import { AuditPage } from './pages/audit/AuditPage';
import { SettingsLayout } from './pages/settings/SettingsLayout';
import { TeamSettingsPage } from './pages/settings/TeamSettingsPage';
import { BillingSettingsPage } from './pages/settings/BillingSettingsPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/accept-invite" element={<AcceptInvitePage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/aircraft" element={<AircraftPage />} />
        <Route path="/aircraft/:id" element={<AircraftDetailPage />} />
        <Route path="/flights" element={<FlightsPage />} />
        <Route path="/authorizations" element={<AuthorizationsPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="/pilots" element={<PilotsPage />} />
        <Route path="/pilots/:id" element={<PilotDetailPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/audit" element={<AuditPage />} />
        <Route path="/settings" element={<SettingsLayout />}>
          <Route index element={<Navigate to="team" replace />} />
          <Route path="team" element={<TeamSettingsPage />} />
          <Route path="billing" element={<BillingSettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
