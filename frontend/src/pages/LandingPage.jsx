import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BookHeart, CalendarDays, ChartLine, HeartHandshake, Lightbulb, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import TypingPrompt from '../components/TypingPrompt';
import { EMOTIONS, EMOTION_COLORS, ON_EMOTION } from '../constants/emotions';
import { AI_PERSONAS } from '../constants/persona';
import { FREE_LIMITS, QUOTA_LABELS } from '../constants/quota';
import './LandingPage.css';

// 메인 페이지에 적는 기능은 지금 코드에 있는 것만
const FEATURES = [
  { icon: Sparkles, title: '감정 분석', desc: '일기를 저장하면 AI가 감정 10가지 중 최대 3개와 1~5점 점수를 붙여요' },
  { icon: CalendarDays, title: '감정 캘린더', desc: '날마다 그날 감정 색이 칠해져서 한 달 기분 흐름이 한눈에 보여요' },
  { icon: BookHeart, title: '기억하는 AI 친구', desc: '예전 일기를 떠올려서 이야기하고 지난 일을 먼저 물어봐요' },
  { icon: Lightbulb, title: '맞춤 솔루션 · 노래', desc: '힘든 날엔 할 만한 일 3가지를 · 감정에 맞는 노래를 추천해요' },
  { icon: HeartHandshake, title: '연애 상담', desc: '상황을 적으면 잘잘못을 판정하고 보낼 만한 화해 문자를 써 줘요' },
  { icon: ChartLine, title: '감정 결산', desc: '이번 달 · 지난 달 · 올해를 카드로 돌아보고 이미지로 저장해요' },
];

const STEPS = [
  { title: '일기 쓰기', desc: '글로 쓰거나 말로 써요 · 날씨는 자동으로 기록돼요' },
  { title: 'AI가 읽기', desc: '감정 · 점수 · 노래가 붙고 힘든 날엔 솔루션이 와요' },
  { title: '친구와 대화 · 돌아보기', desc: '그 일기로 AI 친구와 이야기하고 캘린더 · 결산으로 흐름을 봐요' },
];

// 백엔드 payment.py PACKAGES와 같은 값
const PACKAGES = [
  { credits: 5, amount: 1500 },
  { credits: 10, amount: 2900 },
  { credits: 30, amount: 7900 },
];

const FAQ = [
  { q: '감정은 제가 고르나요?', a: '아니요. 일기를 저장하면 AI가 내용을 읽고 10가지 감정 중 최대 3개와 1~5점 점수를 붙여요.' },
  {
    q: '무료로 어디까지 쓸 수 있나요?',
    a: `일기 · 감정 분석 · 캘린더 · AI 친구 대화 · 결산은 무료예요. ${Object.keys(QUOTA_LABELS).map((f) => `${QUOTA_LABELS[f]} 월 ${FREE_LIMITS[f]}회`).join(' · ')}가 무료이고 넘으면 1회에 1크레딧을 써요.`,
  },
  { q: 'AI 친구는 어떻게 예전 일을 기억하나요?', a: '일기를 저장할 때 한두 문장 요약과 핵심어를 따로 남겨요. 대화할 때 지금 이야기와 관련 있는 기억만 골라서 AI 친구에게 건네줘요.' },
  { q: '어떻게 가입하나요?', a: '카카오 · Google 계정이나 이메일로 가입해요.' },
  { q: '어두운 화면도 되나요?', a: '네. 왼쪽 메뉴 아래 밝게 · 어둡게 버튼으로 바꿀 수 있어요.' },
];

export default function LandingPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  // 로그인한 사람은 메인 대신 바로 일기로
  if (token) return <Navigate to="/diary" replace />;

  const start = () => navigate('/login', { state: { register: true } });

  return (
    <div className="ld">
      <header className="ld-nav">
        <div className="ld-wrap ld-nav-in">
          <Link to="/" className="ld-logo">Moodiary</Link>
          <nav className="ld-links" aria-label="메인 메뉴">
            <a href="#features">기능</a>
            <a href="#how">이용 방법</a>
            <a href="#pricing">요금</a>
            <a href="#faq">자주 묻는 질문</a>
          </nav>
          <Link to="/login" className="ld-login">로그인</Link>
          <button type="button" className="ld-btn-ink ld-sm" onClick={start}>무료로 시작하기</button>
        </div>
      </header>

      <section className="ld-wrap ld-hero">
        <div className="ld-hero-text">
          <span className="ld-badge">AI 감정 일기</span>
          <h1>일기를 쓸수록<br />나를 더 잘 아는<br />AI 친구</h1>
          <p>오늘 있었던 일을 적으면 AI가 감정을 읽고 캘린더에 색으로 남겨요. 예전 일기를 기억하는 친구가 먼저 안부를 물어요.</p>
          <div className="ld-hero-cta">
            <button type="button" className="ld-btn-ink" onClick={start}>무료로 시작하기</button>
            <a href="#features" className="ld-btn-line">기능 살펴보기</a>
          </div>
          <small>카카오 · Google · 이메일로 가입 · 매달 무료 횟수 제공</small>
        </div>
        <div className="ld-hero-try">
          <TypingPrompt onSaved={start} />
        </div>
      </section>

      <section className="ld-emo">
        <div className="ld-wrap ld-emo-in">
          <div>
            <span className="ld-kicker light">감정 10가지 · 10색</span>
            <h2>기분마다 색이 있어요</h2>
            <p>고를 필요 없어요. AI가 일기에서 감정을 찾아 붙이고 같은 색이 캘린더 · 결산 · 프로필에 그대로 쓰여요.</p>
          </div>
          <div className="ld-emo-chips">
            {EMOTIONS.map((e) => (
              <span key={e} style={{ background: EMOTION_COLORS[e], color: ON_EMOTION }}>{e}</span>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="ld-wrap ld-sec">
        <div className="ld-head">
          <span className="ld-kicker">기능</span>
          <h2>쓰기만 하면 나머지는 AI가 해요</h2>
        </div>
        <div className="ld-features">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <article key={title} className="ld-card">
              <span className="ld-icon"><Icon size={22} strokeWidth={1.8} /></span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
        <div className="ld-card ld-personas">
          <b>AI 친구 6명</b>
          {AI_PERSONAS.map((p) => (
            <span key={p.key}><b>{p.name}</b><small>{p.desc}</small></span>
          ))}
        </div>
      </section>

      <section id="how" className="ld-band">
        <div className="ld-wrap ld-sec">
          <div className="ld-head">
            <span className="ld-kicker">이용 방법</span>
            <h2>하루 3분이면 충분해요</h2>
          </div>
          <ol className="ld-steps">
            {STEPS.map(({ title, desc }, i) => (
              <li key={title}>
                <span>{i + 1}</span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="pricing" className="ld-wrap ld-sec">
        <div className="ld-head">
          <span className="ld-kicker">요금</span>
          <h2>기본은 무료 · 더 쓰고 싶을 때만 크레딧</h2>
        </div>
        <div className="ld-pricing">
          <article className="ld-card ld-free">
            <h3>무료</h3>
            <p>일기 · 감정 분석 · 캘린더 · AI 친구 대화 · 결산</p>
            <div className="ld-quota">
              <b>매달 무료 횟수</b>
              {Object.keys(QUOTA_LABELS).map((f) => (
                <span key={f}><span>{QUOTA_LABELS[f]}</span><b>월 {FREE_LIMITS[f]}회</b></span>
              ))}
            </div>
          </article>
          <article className="ld-credit">
            <h3>크레딧</h3>
            <p>무료 횟수를 다 쓰면 1회에 1크레딧</p>
            {PACKAGES.map((p) => (
              <span key={p.credits}><b>{p.credits} 크레딧</b><span>{p.amount.toLocaleString()}원</span></span>
            ))}
          </article>
        </div>
      </section>

      <section id="faq" className="ld-wrap ld-sec ld-faq-sec">
        <div className="ld-head">
          <span className="ld-kicker">자주 묻는 질문</span>
          <h2>궁금한 점</h2>
        </div>
        <div className="ld-faq">
          {FAQ.map(({ q, a }, i) => (
            <details key={q} className="ld-card" open={i === 0}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="ld-wrap ld-sec ld-cta-sec">
        <div className="ld-cta">
          <div>
            <h2>오늘 기분부터 적어 볼까요?</h2>
            <p>카카오나 Google로 바로 시작해요</p>
          </div>
          <button type="button" onClick={start}>무료로 시작하기</button>
        </div>
      </section>

      <footer className="ld-foot">
        <div className="ld-wrap ld-foot-in">
          <b>Moodiary</b>
          <span>AI 감정 일기</span>
        </div>
      </footer>
    </div>
  );
}
