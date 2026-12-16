import { EMOTION_COLORS, ON_EMOTION } from '../constants/emotions';

// "기쁨,설렘" → ['기쁨', '설렘']
export const tagsOf = (tags) => (tags || '').split(',').map((t) => t.trim()).filter(Boolean);

// 감정 태그들로 만든 배경 (하나면 단색 · 여러 개면 그라데이션)
export const emotionBackground = (tags, angle = 135) => {
  const colors = tagsOf(tags).map((t) => EMOTION_COLORS[t]).filter(Boolean);
  if (colors.length === 0) return 'var(--primary-light)';
  if (colors.length === 1) return colors[0];
  return `linear-gradient(${angle}deg, ${colors.join(', ')})`;
};

// 감정 칩: 감정마다 정해진 색 위에 진한 글자
export default function EmotionChips({ tags, size = 'md' }) {
  const list = tagsOf(tags);
  if (list.length === 0) return null;
  return (
    <span className={`emo-chips emo-chips-${size}`}>
      {list.map((t) => (
        <span key={t} className="emo-chip" style={{ background: EMOTION_COLORS[t] || 'var(--primary-light)', color: ON_EMOTION }}>
          {t}
        </span>
      ))}
    </span>
  );
}
