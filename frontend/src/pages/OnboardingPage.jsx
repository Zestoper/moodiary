import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Sprout } from 'lucide-react';
import { HOBBY_ICONS } from '../icons';
import './OnboardingPage.css';

const MUSIC_GENRES = [
  '팝', 'K-POP', '발라드', '힙합', 'R&B', '인디', '재즈', '클래식', '록', 'EDM', '트로트', 'OST',
];

const CATEGORIES = [
  { key: '음악 듣기' },
  { key: '영화/드라마' },
  { key: '운동/스트레칭' },
  { key: '산책/야외활동' },
  { key: '게임' },
  { key: '요리/베이킹' },
  { key: '독서' },
  { key: '그림/그리기' },
  { key: '친구/가족과 대화' },
  { key: '혼자만의 시간' },
  { key: '카페/맛집 탐방' },
  { key: '드라이브' },
];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const [likes, setLikes] = useState(new Set());
  const [dislikes, setDislikes] = useState(new Set());
  const [musicGenres, setMusicGenres] = useState(new Set());
  const [saving, setSaving] = useState(false);

  const toggleLike = (key) => {
    setLikes((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });

    setDislikes((prev) => { const next = new Set(prev); next.delete(key); return next; });
  };

  const toggleDislike = (key) => {
    setDislikes((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
    setLikes((prev) => { const next = new Set(prev); next.delete(key); return next; });
  };

  const toggleGenre = (g) => {
    setMusicGenres((prev) => { const next = new Set(prev); next.has(g) ? next.delete(g) : next.add(g); return next; });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const preferences = JSON.stringify({
        likes: Array.from(likes),
        dislikes: Array.from(dislikes),
        music_genres: Array.from(musicGenres),
      });
      await api.patch('/api/auth/me', { preferences });
    } catch {
      // 저장 실패해도 온보딩은 계속 진행
    }
    navigate('/diary');
  };

  const chip = (key, cls, onClick, sel) => {
    const H = HOBBY_ICONS[key];
    return (
      <button key={key} type="button" className={`pick-chip ${cls}${sel ? ' sel' : ''}`} onClick={() => onClick(key)} aria-pressed={sel}>
        {H && <H size={14} />} {key}
      </button>
    );
  };

  return (
    <div className="ob-page">
      <div className="ob-card">
        <header className="ob-head">
          <span className="ob-icon"><Sprout size={26} strokeWidth={1.75} /></span>
          <p className="ob-brand">Moodiary</p>
          <h1>나에 대해 알려주세요</h1>
          <p>감정이 힘들 때 딱 맞는 활동과 노래를 추천해 드릴게요<br />나중에 프로필에서 언제든 바꿀 수 있어요</p>
        </header>

        <section className="ob-group">
          <h2>좋아하는 것 <small>(여러 개 선택 가능)</small></h2>
          <div className="ob-chips">{CATEGORIES.map(({ key }) => chip(key, 'like', toggleLike, likes.has(key)))}</div>
        </section>

        <section className="ob-group">
          <h2>싫어하거나 하기 싫은 것 <small>(선택 사항)</small></h2>
          <div className="ob-chips">{CATEGORIES.map(({ key }) => chip(key, 'dislike', toggleDislike, dislikes.has(key)))}</div>
        </section>

        <section className="ob-group">
          <h2>좋아하는 음악 장르 <small>(선택 사항)</small></h2>
          <div className="ob-chips">{MUSIC_GENRES.map((g) => chip(g, 'genre', toggleGenre, musicGenres.has(g)))}</div>
        </section>

        <button onClick={handleSave} disabled={saving} className="btn-ink ob-submit">
          {saving ? '저장 중...' : likes.size === 0 && musicGenres.size === 0 ? '건너뛰기' : '저장하고 시작하기'}
        </button>
      </div>
    </div>
  );
}
