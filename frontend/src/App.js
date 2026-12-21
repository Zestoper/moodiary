import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ServerWakeGate from './components/ServerWakeGate';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import OAuthCallbackPage from './pages/OAuthCallbackPage';
import DiaryPage from './pages/DiaryPage';
import RecapPage from './pages/RecapPage';
import ChatPage from './pages/ChatPage';
import CalendarPage from './pages/CalendarPage';
import ConsultPage from './pages/ConsultPage';
import ProfilePage from './pages/ProfilePage';
import OnboardingPage from './pages/OnboardingPage';
import PaymentPage from './pages/PaymentPage';
import AdminPage from './pages/AdminPage';
import AppLayout from './components/AppLayout';
import './App.css';

function App() {
  return (
    <ServerWakeGate>
      <AuthProvider>
        {}
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/"         element={<LandingPage />} />
              <Route path="/login"    element={<LoginPage />} />
              <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
              {/* 로그인한 뒤 화면: 왼쪽 메뉴 · 아래 탭이 있는 공통 틀 */}
              <Route element={<AppLayout />}>
                <Route path="/diary"    element={<DiaryPage />} />
                <Route path="/chat"     element={<ChatPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/recap"    element={<RecapPage />} />
                <Route path="/consult"  element={<ConsultPage />} />
                <Route path="/profile"  element={<ProfilePage />} />
                <Route path="/payment"  element={<PaymentPage />} />
                <Route path="/admin"    element={<AdminPage />} />
              </Route>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="*"         element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ServerWakeGate>
  );
}

export default App;
