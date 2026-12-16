import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login, register } from '../api/auth';
import { BookHeart, CalendarDays, ChartLine, Sparkles } from 'lucide-react';
import { EMOTIONS, EMOTION_COLORS, ON_EMOTION } from '../constants/emotions';
import './LoginPage.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

// 왼쪽 소개 패널: 실제 기능만 적는다
const FEATURES = [
  { icon: Sparkles, title: '감정 분석', desc: '일기를 쓰면 AI가 감정 10가지 중 최대 3개와 점수를 붙여요' },
  { icon: CalendarDays, title: '감정 캘린더', desc: '날마다 느낀 감정이 색으로 쌓여요' },
  { icon: BookHeart, title: '기억하는 AI 친구', desc: '예전 일기를 떠올려서 먼저 안부를 물어요' },
  { icon: ChartLine, title: '감정 결산', desc: '한 달 · 한 해의 감정을 카드로 넘겨 봐요' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login: authLogin } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  // 소셜 로그인이 실패하면 백엔드가 /login?oauth_error=... 로, 콜백 페이지가 state.error 로 알려준다
  const [error, setError] = useState(
    () => new URLSearchParams(location.search).get('oauth_error') || location.state?.error || ''
  );

  const [serverStatus, setServerStatus] = useState('checking');

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/`);
        setServerStatus(res.ok ? 'ok' : 'error');
      } catch {
        setServerStatus('error');
      }
    };
    check();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegister) {
      if (!username.trim()) {
        setError('닉네임을 입력해주세요.');
        return;
      }
      if (password.length < 6) {
        setError('비밀번호는 6자 이상 입력해주세요.');
        return;
      }
    }

    try {
      if (isRegister) {
        await register(email, username, password);

        const loginData = await login(email, password);
        authLogin(null, loginData.access_token);
        navigate('/onboarding');
      } else {
        const data = await login(email, password);
        authLogin(null, data.access_token);
        navigate('/diary');
      }
    } catch (err) {
      setError(err.response?.data?.detail || '오류가 발생했습니다.');
    }
  };

  return (
    <div className="login-page">
      <aside className="login-intro">
        <b className="login-intro-logo">Moodiary</b>
        <div className="login-intro-body">
          <h2>일기를 쓸수록<br />나를 더 잘 아는 AI 친구</h2>
          <ul className="login-features">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <li key={title}>
                <span className="login-feature-icon"><Icon size={18} strokeWidth={1.8} /></span>
                <span><b>{title}</b>{desc}</span>
              </li>
            ))}
          </ul>
          <div className="login-emotions" aria-label="Moodiary가 기록하는 감정 10가지">
            {EMOTIONS.map((e) => (
              <span key={e} style={{ background: EMOTION_COLORS[e], color: ON_EMOTION }}>{e}</span>
            ))}
          </div>
        </div>
      </aside>

      <main className="login-main">
        <div className="login-box">
          <b className="login-logo">Moodiary</b>
          <h1>오늘의 감정을 기록해요</h1>

          <div className="login-tabs" role="tablist">
            {['로그인', '회원가입'].map((label, i) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={isRegister === (i === 1)}
                className={isRegister === (i === 1) ? 'on' : ''}
                onClick={() => setIsRegister(i === 1)}
              >{label}</button>
            ))}
          </div>

          {/* 카카오 공식 가이드: 노란 배경 + 검은 글자 · 구글 공식 가이드: 흰 배경 + 회색 테두리 */}
          <a href={`${API_URL}/api/auth/kakao/login`} className="login-social login-kakao">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.48 3 2 6.58 2 11c0 2.85 1.86 5.35 4.66 6.77l-.95 3.48c-.08.3.26.54.52.37l4.16-2.75c.53.07 1.06.11 1.61.11 5.52 0 10-3.58 10-8S17.52 3 12 3z" /></svg>
            카카오로 시작하기
          </a>
          <a href={`${API_URL}/api/auth/google/login`} className="login-social login-google">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>
            Google로 시작하기
          </a>

          <div className="login-divider">또는 이메일로</div>

          <form onSubmit={handleSubmit} className="login-form">
            <label>
              이메일
              <input type="email" placeholder="name@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {isRegister && (
              <label>
                닉네임
                <input type="text" placeholder="닉네임" autoComplete="nickname" value={username} onChange={(e) => setUsername(e.target.value)} />
              </label>
            )}
            <label>
              비밀번호
              <input type="password" placeholder={isRegister ? '6자 이상' : '비밀번호'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>

            {error && <p className="login-error" role="alert">{error}</p>}

            <button type="submit" className="login-submit">{isRegister ? '가입하기' : '로그인'}</button>
          </form>

          <p className={`login-server ${serverStatus}`}>
            <i />
            {serverStatus === 'checking' && '서버 연결 중...'}
            {serverStatus === 'ok' && '서버 연결됨'}
            {serverStatus === 'error' && '서버 연결 실패'}
          </p>
        </div>
      </main>
    </div>
  );
}
