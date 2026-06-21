import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './context/authStore';

// ── Lazy pages ────────────────────────────────────────────────────
const LandingPage        = lazy(() => import('./pages/LandingPage'));
const LoginPage          = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage       = lazy(() => import('./pages/auth/RegisterPage'));
const AgentLoginPage     = lazy(() => import('./pages/auth/AgentLoginPage'));
const AgentRegisterPage  = lazy(() => import('./pages/auth/AgentRegisterPage'));
const VerifyEmailPage    = lazy(() => import('./pages/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/VerifyEmailPage').then(m => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage  = lazy(() => import('./pages/auth/VerifyEmailPage').then(m => ({ default: m.ResetPasswordPage })));

const MemberDashboard  = lazy(() => import('./pages/member/Dashboard'));
const MemberInvestment = lazy(() => import('./pages/member/Investment'));
const MemberPayments   = lazy(() => import('./pages/member/Payments'));
const MemberProfile    = lazy(() => import('./pages/member/Profile'));

const AgentDashboard   = lazy(() => import('./pages/agent/Dashboard'));
const AgentMembers     = lazy(() => import('./pages/agent/Members'));
const AgentCommissions = lazy(() => import('./pages/agent/Members').then(m => ({ default: m.AgentCommissions })));

const AdminDashboard   = lazy(() => import('./pages/admin/Dashboard'));
const AdminFactories   = lazy(() => import('./pages/admin/Factories'));
const AdminMembers     = lazy(() => import('./pages/admin/Members'));
const AdminAgents      = lazy(() => import('./pages/admin/Agents'));

const FactoriesPage    = lazy(() => import('./pages/FactoriesPage'));
const FactoryDetailPage = lazy(() => import('./pages/FactoryDetailPage'));
const ChatPage         = lazy(() => import('./pages/ChatPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 1000 * 60 * 2 },
  },
});

// ── Route guards ──────────────────────────────────────────────────
/**
 * RequireAuth — reads token from localStorage directly (not just Zustand state).
 * This prevents the redirect loop where WelcomeSplash unmounts and Zustand
 * briefly loses hydration before the dashboard mounts.
 */
const RequireAuth = ({ roles }) => {
  // Primary check: Zustand persisted state
  const { user, accessToken } = useAuthStore();

  // Fallback check: read directly from localStorage
  // This covers the brief window between splash unmount and dashboard mount
  const tokenInStorage = localStorage.getItem('access_token');

  const isLoggedIn = !!(accessToken || tokenInStorage) && !!user;

  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (roles && user && !roles.includes(user.role)) {
    // Redirect to correct portal instead of login
    if (user.role === 'agent')       return <Navigate to="/agent/dashboard" replace />;
    if (user.role === 'member')      return <Navigate to="/dashboard" replace />;
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <Outlet />;
};

/**
 * RedirectIfAuth — if already logged in, go to the right dashboard.
 */
const RedirectIfAuth = () => {
  const { user, accessToken } = useAuthStore();
  const tokenInStorage = localStorage.getItem('access_token');
  const isLoggedIn = !!(accessToken || tokenInStorage) && !!user;

  if (!isLoggedIn) return <Outlet />;
  if (user?.role === 'member')  return <Navigate to="/dashboard"       replace />;
  if (user?.role === 'agent')   return <Navigate to="/agent/dashboard" replace />;
  return <Navigate to="/admin/dashboard" replace />;
};

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-white">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-navy-800 border-t-gold-500 rounded-full animate-spin" />
      <p className="text-navy-700 font-semibold tracking-wide text-sm">Loading…</p>
    </div>
  </div>
);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* ── Public ── */}
            <Route path="/"              element={<LandingPage />} />
            <Route path="/factories"     element={<FactoriesPage />} />
            <Route path="/factories/:id" element={<FactoryDetailPage />} />

            {/* ── Auth (redirect if already logged in) ── */}
            <Route element={<RedirectIfAuth />}>
              <Route path="/login"           element={<LoginPage />} />
              <Route path="/register"        element={<RegisterPage />} />
              <Route path="/agent/login"     element={<AgentLoginPage />} />
              <Route path="/agent/register"  element={<AgentRegisterPage />} />
              <Route path="/verify-email"    element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password"  element={<ResetPasswordPage />} />
            </Route>

            {/* ── Member portal ── */}
            <Route element={<RequireAuth roles={['member']} />}>
              <Route path="/dashboard"   element={<MemberDashboard />} />
              <Route path="/investment"  element={<MemberInvestment />} />
              <Route path="/payments"    element={<MemberPayments />} />
              <Route path="/profile"     element={<MemberProfile />} />
            </Route>

            {/* ── Agent portal ── */}
            <Route element={<RequireAuth roles={['agent']} />}>
              <Route path="/agent/dashboard"   element={<AgentDashboard />} />
              <Route path="/agent/members"     element={<AgentMembers />} />
              <Route path="/agent/commissions" element={<AgentCommissions />} />
            </Route>

            {/* ── Admin portal ── */}
            <Route element={<RequireAuth roles={['manager', 'super_admin']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/factories" element={<AdminFactories />} />
              <Route path="/admin/members"   element={<AdminMembers />} />
              <Route path="/admin/agents"    element={<AdminAgents />} />
            </Route>

            {/* ── Chat (all authenticated roles) ── */}
            <Route element={<RequireAuth roles={['member', 'agent', 'manager', 'super_admin']} />}>
              <Route path="/chat" element={<ChatPage />} />
            </Route>

            {/* ── Catch-all ── */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { fontFamily: "'DM Sans', sans-serif", fontSize: '14px' },
          success: { iconTheme: { primary: '#f5c518', secondary: '#0f2942' } },
        }}
      />
    </QueryClientProvider>
  );
}