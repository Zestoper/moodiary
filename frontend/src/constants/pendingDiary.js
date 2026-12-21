// 로그인 전에 왼쪽 입력칸에 적은 한 줄 — 로그인 뒤 일기 쓰기 칸을 이 문장으로 채운다
const KEY = 'moodiary:pending-diary';

export const savePendingDiary = (text) => {
  try { sessionStorage.setItem(KEY, text); } catch {}
};

export const hasPendingDiary = () => {
  try { return !!sessionStorage.getItem(KEY); } catch { return false; }
};

// 꺼내면서 지운다 (한 번만 쓰이게)
export const takePendingDiary = () => {
  try {
    const v = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return v || '';
  } catch {
    return '';
  }
};
