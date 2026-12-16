// 감정 10가지와 색 (백엔드 감정 분석이 고르는 목록과 같다: backend/app/services/groq.py)
// 캘린더 · 칩 · 결산 카드 등 감정이 나오는 곳은 모두 이 색을 쓴다
export const EMOTIONS = ['기쁨', '설렘', '감사', '평온', '희망', '슬픔', '외로움', '불안', '분노', '우울'];

export const EMOTION_COLORS = {
  기쁨: '#FFC93C',
  설렘: '#FF8DB4',
  감사: '#6FD6A0',
  평온: '#7EC3FF',
  희망: '#B8E35A',
  슬픔: '#5C7CFA',
  외로움: '#A98BFF',
  불안: '#FF9B52',
  분노: '#FF5D5D',
  우울: '#8A93A6',
};

// "기쁨,설렘" 같은 태그 문자열에서 첫 감정 색을 꺼낸다 (모르는 감정이면 회색)
export const emotionColor = (tag) => EMOTION_COLORS[(tag || '').split(',')[0].trim()] || '#C9C5D6';

// 감정 색 위에 올리는 글자는 항상 진한 남색 (밝은 색이라 흰 글자는 안 읽힌다)
export const ON_EMOTION = '#1B1838';
