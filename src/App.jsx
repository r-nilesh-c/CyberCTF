import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import { ScoreProvider } from "./contexts/ScoreContext";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import ToastContainer from "./components/Toast/ToastContainer";
import NetworkStatus from "./components/NetworkStatus/NetworkStatus";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminRoute from "./components/auth/AdminRoute";
import Navigation from "./components/Navigation/Navigation";
import LoginPage from "./pages/LoginPage";
import ProblemsPage from "./pages/ProblemsPage";
import ProblemDetail from "./pages/ProblemDetail";
import AdminDashboard from "./pages/AdminDashboard";
import UserDashboard from "./pages/UserDashboard";
import "./App.css";

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <ScoreProvider>
            <Router>
            <div className="app">
              <NetworkStatus />
              <Navigation />
              <main className="main-content">
                <Routes>
                  {/* Public routes */}
                  <Route path="/login" element={<LoginPage />} />

                  {/* Protected routes for authenticated users */}
                  <Route
                    path="/problems"
                    element={
                      <ProtectedRoute>
                        <ProblemsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/problems/:id"
                    element={
                      <ProtectedRoute>
                        <ProblemDetail />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <UserDashboard />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin-only routes */}
                  <Route
                    path="/admin"
                    element={
                      <AdminRoute>
                        <AdminDashboard />
                      </AdminRoute>
                    }
                  />

                  {/* Default redirects */}
                  <Route path="/" element={<Navigate to="/problems" replace />} />
                  <Route path="*" element={<Navigate to="/problems" replace />} />
                </Routes>
              </main>
              <ToastContainer />
            </div>
          </Router>
          </ScoreProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
