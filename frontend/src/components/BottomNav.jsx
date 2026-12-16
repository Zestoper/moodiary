import { CalendarDays, HeartHandshake, MessageCircle, NotebookPen, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';

// 좁은 화면(900px 이하) 아래 탭. 결산은 캘린더 화면 안 버튼으로 들어간다
const NAV_ITEMS = [
  { label: '일기',    path: '/diary',    icon: NotebookPen },
  { label: '캘린더',  path: '/calendar', icon: CalendarDays },
  { label: '채팅',    path: '/chat',     icon: MessageCircle },
  { label: '상담',    path: '/consult',  icon: HeartHandshake },
  { label: '프로필',  path: '/profile',  icon: User },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="하단 메뉴">
      {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
        <NavLink key={path} to={path} className={({ isActive }) => `bottom-nav-item${isActive ? ' active' : ''}`}>
          <span className="bottom-nav-item-icon"><Icon size="1em" strokeWidth={1.8} /></span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
