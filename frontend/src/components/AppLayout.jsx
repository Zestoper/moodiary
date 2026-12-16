import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CalendarDays, ChartLine, HeartHandshake, LogOut, MessageCircle, Moon, NotebookPen, Shield, Sparkles, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import BottomNav from './BottomNav';
import './AppLayout.css';

// 로그인한 뒤의 모든 화면 공통 틀: 넓은 화면은 왼쪽 메뉴 · 좁은 화면은 아래 탭
export const MENU = [
  { label: '일기', path: '/diary', icon: NotebookPen },
  { label: '캘린더', path: '/calendar', icon: CalendarDays },
  { label: '채팅', path: '/chat', icon: MessageCircle },
  { label: '상담', path: '/consult', icon: HeartHandshake },
  { label: '결산', path: '/recap', icon: ChartLine },
  { label: '프로필', path: '/profile', icon: User },
];

export default function AppLayout() {
  const navigate = useNavigate();
  const { user, token, logout, refreshUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  // 새로고침 직후에는 user가 비어 있으니 크레딧 · 관리자 표시를 위해 한 번 불러온다
  useEffect(() => {
    if (token && !user) refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="side" aria-label="메뉴">
        <button className="side-logo" onClick={() => navigate('/diary')}>Moodiary</button>
        <nav className="side-menu">
          {MENU.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} className={({ isActive }) => `side-item${isActive ? ' active' : ''}`}>
              <Icon size={20} strokeWidth={1.8} />
              {label}
            </NavLink>
          ))}
          {user?.is_admin && (
            <NavLink to="/admin" className={({ isActive }) => `side-item${isActive ? ' active' : ''}`}>
              <Shield size={20} strokeWidth={1.8} />
              관리자
            </NavLink>
          )}
        </nav>

        <div className="side-bottom">
          <NavLink to="/payment" className="side-credit">
            <Sparkles size={16} />
            크레딧
            <b>{user?.credits ?? 0}</b>
          </NavLink>
          <button className="side-charge" onClick={() => navigate('/payment')}>크레딧 충전</button>
          <div className="side-theme" role="group" aria-label="화면 밝기">
            <button className={!isDark ? 'on' : ''} onClick={() => isDark && toggleTheme()} aria-pressed={!isDark}>
              <Sun size={14} /> 밝게
            </button>
            <button className={isDark ? 'on' : ''} onClick={() => !isDark && toggleTheme()} aria-pressed={isDark}>
              <Moon size={14} /> 어둡게
            </button>
          </div>
          <button className="side-logout" onClick={handleLogout}>
            <LogOut size={15} /> 로그아웃
          </button>
        </div>
      </aside>

      <div className="app-main">
        <Outlet />
      </div>

      <BottomNav />
    </div>
  );
}
