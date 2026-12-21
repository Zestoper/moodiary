import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getMe } from '../api/auth';
import { getDiaries } from '../api/diary';
import api from '../api/axios';
import { LogOut, Pencil, Sparkles } from 'lucide-react';
import { tagsOf } from '../components/EmotionChips';
import { EMOTIONS, EMOTION_COLORS, ON_EMOTION } from '../constants/emotions';
import './ProfilePage.css';
import { HOBBY_ICONS, avatarIcon, AVATAR_ICONS } from '../icons';

const AVATARS = Object.keys(AVATAR_ICONS).slice(0, 12);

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

export default function ProfilePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { addToast } = useToast();

  const [user, setUser] = useState(null);
  const [diaries, setDiaries] = useState([]);
  const [editingName, setEditingName] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [avatar, setAvatar] = useState(() => {
    // 예전 버전에서 저장된 이모지 값은 기본 아이콘으로 대체
    const saved = localStorage.getItem('profile_avatar');
    return saved && AVATAR_ICONS[saved] ? saved : 'leaf';
  });
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const [likes, setLikes] = useState(new Set());
  const [dislikes, setDislikes] = useState(new Set());
  const [musicGenres, setMusicGenres] = useState(new Set());
  const [editingPrefs, setEditingPrefs] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const now = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const today = `${now.getMonth() + 1}월 ${now.getDate()}일 ${days[now.getDay()]}요일`;

  useEffect(() => {
    const load = async () => {
      try {
        const [me, diaryData] = await Promise.all([getMe(), getDiaries()]);

        setUser(me);
        setDiaries(diaryData);
        setNewUsername(me.username);
      } catch {
        // 401은 axios가 토큰을 지우고 보낸다 · 서버가 잠깐 안 될 때는 머문다 (메인 ↔ 일기 무한 이동 방지)
        if (!localStorage.getItem('token')) navigate('/login');
      }
    };
    load();
  }, []);

  const scoredDiaries = diaries.filter((d) => d.emotion_score);
  const avgScore = scoredDiaries.length > 0
    ? (scoredDiaries.reduce((sum, d) => sum + d.emotion_score, 0) / scoredDiaries.length).toFixed(1)
    : null;

  const allTags = diaries
    .filter((d) => d.emotion_tags)
    .flatMap((d) => d.emotion_tags.split(',').map((t) => t.trim()));
  const tagCount = {};
  allTags.forEach((t) => { tagCount[t] = (tagCount[t] || 0) + 1; });
  const topTag = Object.entries(tagCount).sort((a, b) => b[1] - a[1])[0]?.[0];

  const streak = (() => {
    const writtenDays = new Set(diaries.map((d) => {
      const date = new Date(d.created_at);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }));
    let count = 0;
    const check = new Date();
    while (true) {
      const key = `${check.getFullYear()}-${String(check.getMonth() + 1).padStart(2, '0')}-${String(check.getDate()).padStart(2, '0')}`;
      if (!writtenDays.has(key)) break;
      count++;
      check.setDate(check.getDate() - 1);
    }
    return count;
  })();

  useEffect(() => {
    if (!user?.preferences) return;
    try {
      const prefs = JSON.parse(user.preferences);
      setLikes(new Set(prefs.likes || []));
      setDislikes(new Set(prefs.dislikes || []));
      setMusicGenres(new Set(prefs.music_genres || []));
    } catch {}
  }, [user]);

  const toggleLike = (key) => {
    setLikes((prev) => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });
    setDislikes((prev) => { const next = new Set(prev); next.delete(key); return next; });
  };

  const toggleGenre = (g) => {
    setMusicGenres((prev) => { const next = new Set(prev); next.has(g) ? next.delete(g) : next.add(g); return next; });
  };

  const toggleDislike = (key) => {
    setDislikes((prev) => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });
    setLikes((prev) => { const next = new Set(prev); next.delete(key); return next; });
  };

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const preferences = JSON.stringify({ likes: Array.from(likes), dislikes: Array.from(dislikes), music_genres: Array.from(musicGenres) });
      const res = await api.patch('/api/auth/me', { preferences });
      setUser(res.data);
      setEditingPrefs(false);
      addToast('관심사가 업데이트됐어요', 'success');
    } catch {
      addToast('저장에 실패했어요', 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleCancelPrefs = () => {
    setEditingPrefs(false);
    try {
      const prefs = user?.preferences ? JSON.parse(user.preferences) : {};
      setLikes(new Set(prefs.likes || []));
      setDislikes(new Set(prefs.dislikes || []));
      setMusicGenres(new Set(prefs.music_genres || []));
    } catch {}
  };

  const handleSaveName = async () => {
    if (!newUsername.trim()) return;
    setSaving(true);
    try {
      const res = await api.patch('/api/auth/me', { username: newUsername.trim() });

      setUser(res.data);
      setEditingName(false);
      addToast('닉네임이 변경됐어요', 'success');
    } catch {
      addToast('변경에 실패했어요', 'error');
    } finally {
      setSaving(false);
    }
  };


  const handleAvatarSelect = (key) => {
    setAvatar(key);
    localStorage.setItem('profile_avatar', key);
    setShowAvatarPicker(false);
  };

  const toLocalKey = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  const grassGrid = (() => {
    // 날짜별 그날 첫 일기의 첫 감정 (분석 전이면 빈 문자열)
    const writtenMap = {};
    [...diaries]
      .sort((x, y) => new Date(x.created_at) - new Date(y.created_at))
      .forEach((d) => {
        const key = toLocalKey(new Date(d.created_at));
        if (!(key in writtenMap)) writtenMap[key] = tagsOf(d.emotion_tags)[0] || '';
      });

    const weeks = 13;
    const cells = [];
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (weeks * 7 - 1) - today.getDay());

    for (let w = 0; w < weeks; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + w * 7 + d);
        const key = toLocalKey(date);
        week.push({ key, tag: writtenMap[key] ?? null, isFuture: date > today });
      }
      cells.push(week);
    }
    return cells;
  })();

  const grassColor = (tag, isFuture) => {
    if (isFuture) return 'transparent';
    if (tag === null) return 'var(--border)';
    return EMOTION_COLORS[tag] || 'var(--text-muted)';
  };

  if (!user) return null;

  const Avatar = avatarIcon(avatar);
  const chip = (key, cls, onClick, sel) => {
    const H = HOBBY_ICONS[key];
    const inner = <>{H && <H size={14} />} {key}</>;
    return onClick
      ? <button key={key} type="button" className={`pick-chip ${cls}${sel ? ' sel' : ''}`} onClick={() => onClick(key)}>{inner}</button>
      : <span key={key} className={`pick-chip ${cls} sel`}>{inner}</span>;
  };

  return (
    <div className="page-body mobile-pad pf-page">
      <section className="panel pf-top">
        <div className="pf-avatar-wrap">
          <button
            type="button"
            className="pf-avatar"
            onClick={() => setShowAvatarPicker((v) => !v)}
            aria-label="아바타 변경"
            aria-expanded={showAvatarPicker}
          >
            <Avatar size={34} strokeWidth={1.75} />
          </button>
          {showAvatarPicker && (
            <div className="pf-avatar-picker">
              {AVATARS.map((e) => {
                const A = avatarIcon(e);
                return (
                  <button key={e} type="button" onClick={() => handleAvatarSelect(e)} className={avatar === e ? 'on' : ''} aria-label={e}>
                    <A size={22} strokeWidth={1.75} />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pf-who">
          {editingName ? (
            <div className="pf-name-edit">
              <input
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                placeholder="새 닉네임"
                autoFocus
              />
              <button onClick={handleSaveName} disabled={saving} className="btn-ink">{saving ? '저장 중...' : '저장'}</button>
              <button onClick={() => { setEditingName(false); setNewUsername(user.username); }} className="btn-soft">취소</button>
            </div>
          ) : (
            <h1>{user.username}</h1>
          )}
          <p className="pf-email">{user.email}</p>
          <p className="pf-meta">
            {today}
            {user.created_at && ` · 가입일 ${new Date(user.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}`}
          </p>
          {!editingName && (
            <div className="pf-actions">
              <button className="btn-soft" onClick={() => setShowAvatarPicker((v) => !v)}>아바타 변경</button>
              <button className="btn-soft" onClick={() => setEditingName(true)}><Pencil size={14} /> 닉네임 변경</button>
            </div>
          )}
        </div>

        <Link to="/payment" className="pf-credit"><Sparkles size={16} /> 크레딧 {user.credits ?? 0}</Link>
      </section>

      <section className="pf-stats">
        <div className="panel"><span>총 일기</span><b>{diaries.length}개</b></div>
        <div className="panel"><span>연속 작성</span><b>{streak}일</b></div>
        <div className="panel"><span>평균 감정</span><b>{avgScore ? `${avgScore}점` : '-'}</b></div>
        <div className="panel">
          <span>대표 감정</span>
          {topTag
            ? <b><em style={{ background: EMOTION_COLORS[topTag] || 'var(--primary-light)', color: ON_EMOTION }}>{topTag}</em></b>
            : <b>-</b>}
        </div>
      </section>

      {diaries.length > 0 && (
        <section className="panel">
          <h2 className="panel-title">최근 13주 일기 작성 기록</h2>
          <p className="panel-sub">칸 색은 그날 첫 감정 · 회색은 안 쓴 날</p>
          <div className="pf-grass-wrap">
            <div className="pf-grass-days">
              {['일', '월', '화', '수', '목', '금', '토'].map((d) => <span key={d}>{d}</span>)}
            </div>
            <div className="pf-grass">
              {grassGrid.map((week, wi) => (
                <div key={wi} className="pf-grass-week">
                  {week.map(({ key, tag, isFuture }) => (
                    <i
                      key={key}
                      title={tag !== null ? `${key} · ${tag || '분석 전'}` : key}
                      style={{ background: grassColor(tag, isFuture) }}
                      className={isFuture ? 'future' : ''}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="pf-legend">
            {EMOTIONS.map((e) => <span key={e}><i style={{ background: EMOTION_COLORS[e] }} />{e}</span>)}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="pf-prefs-head">
          <div>
            <h2 className="panel-title">관심사</h2>
            <p className="panel-sub">노래 추천과 맞춤 솔루션에 써요</p>
          </div>
          {!editingPrefs && (
            <button onClick={() => setEditingPrefs(true)} className="btn-soft"><Pencil size={14} /> 수정</button>
          )}
        </div>

        {!editingPrefs ? (
          <>
            {likes.size > 0 && (
              <div className="pf-group">
                <h3>좋아하는 것</h3>
                <div className="pf-chips">{Array.from(likes).map((k) => chip(k, 'like'))}</div>
              </div>
            )}
            {dislikes.size > 0 && (
              <div className="pf-group">
                <h3>싫어하는 것</h3>
                <div className="pf-chips">{Array.from(dislikes).map((k) => chip(k, 'dislike'))}</div>
              </div>
            )}
            {musicGenres.size > 0 && (
              <div className="pf-group">
                <h3>음악 장르</h3>
                <div className="pf-chips">{Array.from(musicGenres).map((g) => chip(g, 'genre'))}</div>
              </div>
            )}
            {likes.size === 0 && dislikes.size === 0 && musicGenres.size === 0 && (
              <p className="pf-none">아직 관심사를 설정하지 않았어요</p>
            )}
          </>
        ) : (
          <>
            <div className="pf-group">
              <h3>좋아하는 것</h3>
              <div className="pf-chips">{CATEGORIES.map(({ key }) => chip(key, 'like', toggleLike, likes.has(key)))}</div>
            </div>
            <div className="pf-group">
              <h3>싫어하는 것 <small>(선택 사항)</small></h3>
              <div className="pf-chips">{CATEGORIES.map(({ key }) => chip(key, 'dislike', toggleDislike, dislikes.has(key)))}</div>
            </div>
            <div className="pf-group">
              <h3>음악 장르 <small>(선택 사항)</small></h3>
              <div className="pf-chips">{MUSIC_GENRES.map((g) => chip(g, 'genre', toggleGenre, musicGenres.has(g)))}</div>
            </div>
            <div className="pf-save">
              <button onClick={handleCancelPrefs} className="btn-soft">취소</button>
              <button onClick={handleSavePrefs} disabled={savingPrefs} className="btn-ink">{savingPrefs ? '저장 중...' : '저장하기'}</button>
            </div>
          </>
        )}
      </section>

      <button onClick={logout} className="btn-danger-soft pf-logout"><LogOut size={16} /> 로그아웃</button>
    </div>
  );
}
