import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Heart, MessageCircle, Music, PenLine } from 'lucide-react';
import { hasPendingDiary, savePendingDiary } from '../constants/pendingDiary';
import './TypingPrompt.css';

// 안내 문구로 돌아가는 예시 문장 (입력값이 아니라 placeholder)
const EXAMPLES = [
  '면접 끝나고 친구랑 저녁 먹었다',
  '오랜만에 혼자 산책을 했다',
  '팀플 때문에 하루 종일 신경 쓰였다',
];

// 저장하면 AI가 붙여 주는 것 (실제 기능)
const STEPS = [
  { icon: Heart, title: '감정 · 점수', desc: 'AI가 10가지 중 골라요' },
  { icon: Music, title: '오늘의 노래', desc: '감정에 맞춰 추천' },
  { icon: MessageCircle, title: 'AI 친구 대화', desc: '이 일기로 이야기해요' },
];

// 예시 문장을 한 글자씩 쓰고 지우는 placeholder
function useTypingPlaceholder(active) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (!active) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setText(EXAMPLES[0]);
      return undefined;
    }
    let i = 0;
    let len = 0;
    let deleting = false;
    let timer;
    const tick = () => {
      const full = EXAMPLES[i];
      if (!deleting) {
        len += 1;
        setText(full.slice(0, len));
        if (len === full.length) {
          deleting = true;
          timer = setTimeout(tick, 1800);
          return;
        }
        timer = setTimeout(tick, 90);
      } else {
        len -= 1;
        setText(full.slice(0, len));
        if (len === 0) {
          deleting = false;
          i = (i + 1) % EXAMPLES.length;
          timer = setTimeout(tick, 500);
          return;
        }
        timer = setTimeout(tick, 35);
      }
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [active]);
  return text;
}

export default function TypingPrompt({ onSaved }) {
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState(hasPendingDiary);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  const placeholder = useTypingPlaceholder(!value && !focused);

  const submit = (e) => {
    e.preventDefault();
    const text = value.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    savePendingDiary(text);
    setSaved(true);
    onSaved?.();
  };

  return (
    <form className="tp" onSubmit={submit}>
      <label className="tp-label" htmlFor="tp-input"><PenLine size={14} /> 오늘 하루를 한 줄로 적어 보세요</label>
      <div className="tp-box">
        <input
          id="tp-input"
          ref={inputRef}
          value={value}
          onChange={(e) => { setValue(e.target.value); setSaved(false); }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={focused ? '오늘 있었던 일을 적어 보세요' : placeholder}
          maxLength={200}
          autoComplete="off"
        />
        {!value && !focused && <i className="tp-caret" aria-hidden="true" />}
        <button type="submit" aria-label="이 문장으로 일기 시작하기">
          {saved ? <Check size={18} /> : <ArrowUp size={18} />}
        </button>
      </div>
      <div className="tp-steps">
        {STEPS.map(({ icon: Icon, title, desc }, k) => (
          <span key={title} style={{ animationDelay: `${k * 0.4}s` }}>
            <Icon size={16} />
            <b>{title}</b>
            <small>{desc}</small>
          </span>
        ))}
      </div>
      <p className={`tp-note${saved ? ' on' : ''}`} role="status">
        {saved
          ? '좋아요 · 로그인하면 이 문장으로 오늘 일기를 이어서 써요'
          : '적고 로그인하면 이 문장으로 오늘 일기를 바로 이어서 써요'}
      </p>
    </form>
  );
}
