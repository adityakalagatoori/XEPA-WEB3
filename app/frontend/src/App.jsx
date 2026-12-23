import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import LiquidBackground from "./components/visual/LiquidBackground";

const WaterField = lazy(() => import("./components/visual/WaterField"));
import AuditPage from "./pages/AuditPage";
import BankDashboard from "./pages/BankDashboard";
import CasePage from "./pages/CasePage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import NetworkPage from "./pages/NetworkPage";
import DecisionsPage from "./pages/DecisionsPage";
import SchemesPage from "./pages/SchemesPage";
import { AuthProvider, useAuth } from "./state/auth";

function ProtectedRoute({ children, roles }) {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/bank" replace />;
  return children;
}

function HomeRedirect() {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role === "bank_user") return <Navigate to="/bank" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<LiquidBackground />}>
        <WaterField />
      </Suspense>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/check" element={<SchemesPage publicMode />} />

        {/* Analyst + Supervisor dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={["analyst", "supervisor"]}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Case pages */}
        <Route
          path="/cases/:caseId"
          element={
            <ProtectedRoute roles={["analyst", "supervisor"]}>
              <CasePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cases/:caseId/audit"
          element={
            <ProtectedRoute roles={["analyst", "supervisor"]}>
              <AuditPage />
            </ProtectedRoute>
          }
        />

        {/* On-chain modules */}
        <Route
          path="/network"
          element={
            <ProtectedRoute roles={["analyst", "supervisor"]}>
              <NetworkPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/decisions"
          element={
            <ProtectedRoute roles={["analyst", "supervisor"]}>
              <DecisionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/schemes"
          element={
            <ProtectedRoute roles={["analyst", "supervisor"]}>
              <SchemesPage />
            </ProtectedRoute>
          }
        />

        {/* Bank portal */}
        <Route
          path="/bank"
          element={
            <ProtectedRoute roles={["bank_user", "supervisor", "analyst"]}>
              <BankDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  );
}
