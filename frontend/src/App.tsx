import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { AircraftPage } from './pages/aircraft/AircraftPage';
import { FlightsPage } from './pages/flights/FlightsPage';
import { MaintenancePage } from './pages/maintenance/MaintenancePage';
import { PilotsPage } from './pages/pilots/PilotsPage';
import { DocumentsPage } from './pages/documents/DocumentsPage';
import { AuditPage } from './pages/audit/AuditPage';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/aircraft" element={<AircraftPage />} />
        <Route path="/flights" element={<FlightsPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="/pilots" element={<PilotsPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/audit" element={<AuditPage />} />
      </Route>
    </Routes>
  );
}

export default App;
