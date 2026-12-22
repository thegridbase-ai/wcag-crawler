import type { ReactNode } from 'react';
import { Navigate, Routes, Route } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { ScanProgressPage } from './pages/ScanProgressPage';
import { ReportPage } from './pages/ReportPage';
import { ScanHistoryPage } from './pages/ScanHistoryPage';
import { PricingPage } from './pages/PricingPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { useAuth } from './contexts/AuthContext';

/** Pricing and the test checkout are drafts that only admins can see. */
function AdminOnly({ children }: { children: ReactNode }) {
  const { viewAs, loading } = useAuth();
  if (loading) return null;
  return viewAs ? children : <Navigate to="/" replace />;
}

function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/scans/:id/progress" element={<ScanProgressPage />} />
        <Route path="/scans/:id/report" element={<ReportPage />} />
        <Route path="/history" element={<ScanHistoryPage />} />
        <Route path="/pricing" element={<AdminOnly><PricingPage /></AdminOnly>} />
        <Route path="/checkout" element={<AdminOnly><CheckoutPage /></AdminOnly>} />
      </Routes>
    </AppShell>
  );
}

export default App;
