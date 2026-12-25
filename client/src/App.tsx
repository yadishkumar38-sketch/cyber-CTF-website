import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { LandingPage } from './pages/LandingPage';
import { ChallengesPage } from './pages/ChallengesPage';
import { CompetitionsPage } from './pages/CompetitionsPage';
import { CompetitionDetailPage } from './pages/CompetitionDetailPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { PlayerDashboard } from './pages/PlayerDashboard';
import { UserProfilePage } from './pages/UserProfilePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { ShieldAlert } from 'lucide-react';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-mono text-slate-400 text-xs">
        [+] VERIFYING CRYPTOGRAPHIC SESSION TOKEN...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-mono text-slate-400 text-xs">
        [+] VERIFYING PRIVILEGED UPLINK...
      </div>
    );
  }
  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
};

const NotFoundPage: React.FC = () => (
  <div className="min-h-[70vh] flex flex-col items-center justify-center text-center font-mono space-y-4 px-4">
    <ShieldAlert className="w-16 h-16 text-red-500 animate-pulse" />
    <h1 className="text-4xl font-extrabold text-white">404 // NODE NOT FOUND</h1>
    <p className="text-xs text-slate-400 max-w-md font-sans">
      The requested cyber perimeter does not exist or access has been restricted by defensive routing.
    </p>
    <a
      href="/"
      className="px-6 py-2.5 rounded-xl bg-[#00FF88] text-black font-extrabold text-xs shadow-[0_0_15px_rgba(0,255,136,0.3)]"
    >
      Return to Operations Base
    </a>
  </div>
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex flex-col min-h-screen bg-[#060913] text-slate-100 selection:bg-[#00FF88] selection:text-black">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/challenges" element={<ChallengesPage />} />
              <Route path="/competitions" element={<CompetitionsPage />} />
              <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <PlayerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="/profile/:username" element={<UserProfilePage />} />
              
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
