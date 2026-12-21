import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDiaries, createDiary, updateDiary, deleteDiary, getSolution } from '../api/diary';
import { AI_PERSONAS, PERSONA_CONFIRM } from '../constants/persona';
import { getMe } from '../api/auth';
import { getMusicRecommendation } from '../api/music';
import { useToast } from '../context/ToastContext';
import { ArrowLeft, FileText, Heart, Lightbulb, MessageCircle, Mic, Music, NotebookPen, Pencil, Search, Sparkles, Trash2 } from 'lucide-react';
import EmotionChips, { emotionBackground, tagsOf } from '../components/EmotionChips';
import { EMOTION_COLORS } from '../constants/emotions';
import './DiaryPage.css';
import PageHeader from '../components/PageHeader';
import { PERSONA_ICONS, weatherIcon } from '../icons';
import { takePendingDiary } from '../constants/pendingDiary';

const WMO = {
  0: { text: '맑음' }, 1: { text: '대체로 맑음' },
  2: { text: '구름 조금' }, 3: { text: '흐림' },
  45: { text: '안개' }, 48: { text: '안개' },
  51: { text: '이슬비' }, 53: { text: '이슬비' }, 55: { text: '이슬비' },
  61: { text: '비' }, 63: { text: '비' }, 65: { text: '폭우' },
  71: { text: '눈' }, 73: { text: '눈' }, 75: { text: '폭설' },
  77: { text: '싸락눈' },
  80: { text: '소나기' }, 81: { text: '소나기' }, 82: { text: '강한 소나기' },
  95: { text: '뇌우' }, 96: { text: '뇌우' }, 99: { text: '뇌우' },
};



export default function DiaryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();
  const { addToast } = useToast();

  const [diaries, setDiaries] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const fromPendingRef = useRef(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [username, setUsername] = useState('');
  const [search, setSearch] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const [draftRestored, setDraftRestored] = useState(false);
  const draftTimerRef = useRef(null);

  const [weatherInfo, setWeatherInfo] = useState(null);


  const [persona, setPersona] = useState(() => localStorage.getItem('ai_persona') || 'friend');

  useEffect(() => {
    localStorage.setItem('ai_persona', persona);
  }, [persona]);

  useEffect(() => {
    if (!showForm) return;
    // 로그인 전에 적은 한 줄로 열었으면 임시 저장본으로 덮지 않는다
    if (fromPendingRef.current) {
      fromPendingRef.current = false;
      return;
    }
    const saved = localStorage.getItem('diary_draft');
    if (!saved) return;
    try {
      const { title: t, content: c } = JSON.parse(saved);
      if (t || c) {
        setTitle(t || '');
        setContent(c || '');
        setDraftRestored(true);

        setTimeout(() => setDraftRestored(false), 3000);
      }
    } catch {}
  }, [showForm]);

  useEffect(() => {
    if (!showForm) return;
    clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      if (title || content) {
        localStorage.setItem('diary_draft', JSON.stringify({ title, content }));
      }
    }, 500);
    return () => clearTimeout(draftTimerRef.current);
  }, [title, content, showForm]);

  const [music, setMusic] = useState(null);
  const [musicLoading, setMusicLoading] = useState(false);
  const [musicGenres, setMusicGenres] = useState([]);
  const [solutionLoading, setSolutionLoading] = useState(false);

  const now = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const today = `${now.getMonth() + 1}월 ${now.getDate()}일 ${days[now.getDay()]}요일`;

  useEffect(() => {
    fetchDiaries();
  }, []);

  useEffect(() => {
    const openId = location.state?.openId;
    if (!openId || diaries.length === 0) return;
    const target = diaries.find((d) => d.id === openId);
    if (target) setSelected(target);
  }, [diaries, location.state?.openId]);
  useEffect(() => {
    const loadUser = async () => {
      try {
        const me = await getMe();
        setUsername(me.username);
        if (me.preferences) {
          try {
            const prefs = JSON.parse(me.preferences);
            setMusicGenres(prefs.music_genres || []);
          } catch {}
        }

        refreshUser();
      } catch { }
    };
    loadUser();
  }, []);

  useEffect(() => {
    if (!selected?.emotion_score) { setMusic(null); return; }
    const fetchMusic = async () => {
      setMusicLoading(true);
      try {
        const data = await getMusicRecommendation(selected.emotion_score, selected.emotion_tags, musicGenres);
        setMusic(data);
      } catch { setMusic(null); }
      finally { setMusicLoading(false); }
    };
    fetchMusic();
  }, [selected]);

  const fetchDiaries = async () => {
    try {
      const data = await getDiaries();
      setDiaries(data);
    } catch { if (!localStorage.getItem('token')) navigate('/login'); }
  };

  const fetchWeather = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {

          const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current=temperature_2m,weather_code`;
          const res = await fetch(url);
          const json = await res.json();
          const code = json.current.weather_code;
          const temp = Math.round(json.current.temperature_2m);
          setWeatherInfo({ code, temperature: temp, ...(WMO[code] || { text: '날씨' }) });
        } catch {
          // 날씨 조회 실패는 무시 (선택 기능)
        }
      },
      () => {},
      { timeout: 5000 },
    );
  };

  const filteredDiaries = diaries.filter((d) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.title.toLowerCase().includes(q) ||
      d.content.toLowerCase().includes(q) ||
      (d.emotion_tags && d.emotion_tags.toLowerCase().includes(q))
    );

  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title || !content) return;
    stopListening();
    setLoading(true);
    try {
      const newDiary = await createDiary(title, content, weatherInfo?.code ?? null, weatherInfo?.temperature ?? null);
      setDiaries([newDiary, ...diaries]);
      setTitle(''); setContent(''); setShowForm(false); setWeatherInfo(null); setSearch('');
      localStorage.removeItem('diary_draft');
      addToast('일기가 저장됐어요', 'success');
    } catch {
      addToast('저장에 실패했어요', 'error');
    } finally { setLoading(false); }
  };

  const handleDelete = async (diaryId) => {
    try {
      await deleteDiary(diaryId);
      setDiaries(diaries.filter((d) => d.id !== diaryId));
      if (selected?.id === diaryId) setSelected(null);
      setConfirmDeleteId(null);
      addToast('일기가 삭제됐어요', 'info');
    } catch {
      addToast('삭제에 실패했어요', 'error');
    }
  };

  const handleEditStart = () => {
    setEditTitle(selected.title);
    setEditContent(selected.content);
    setIsEditing(true);
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editTitle || !editContent) return;
    stopListening();
    setLoading(true);
    try {
      const updated = await updateDiary(selected.id, editTitle, editContent);
      setDiaries(diaries.map((d) => d.id === updated.id ? updated : d));
      setSelected(updated);
      setIsEditing(false);
      addToast('일기가 수정됐어요', 'success');
    } catch {
      addToast('수정에 실패했어요', 'error');
    } finally { setLoading(false); }
  };

  const handleGetSolution = async () => {
    setSolutionLoading(true);
    try {
      const updated = await getSolution(selected.id);
      setSelected(updated);
      setDiaries(diaries.map((d) => d.id === updated.id ? updated : d));
    } catch (e) {
      if (e?.response?.status === 402) {
        addToast('이번 달 무료 횟수를 모두 사용했어요. 크레딧을 충전해주세요.', 'error');
        navigate('/payment');
      } else {
        addToast('솔루션 생성에 실패했어요', 'error');
      }
    } finally {
      setSolutionLoading(false);
    }
  };

  const handleVoiceToggle = (setter) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      addToast('이 브라우저는 음성 입력을 지원하지 않아요 (Chrome 권장)', 'error');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();

      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'ko-KR';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (e) => {

      const transcript = e.results[e.results.length - 1][0].transcript;
      setter((prev) => prev + (prev.endsWith('\n') || prev === '' ? '' : ' ') + transcript);

    };
    recognition.onerror = () => {
      addToast('음성 인식에 실패했어요', 'error');
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const escapeHtml = (str) =>

    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const handleExportPDF = (diary) => {
    const date = new Date(diary.created_at).toLocaleDateString('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
    const tagsLine = diary.emotion_tags
      ? `<p class="tags">${escapeHtml(diary.emotion_tags)}${diary.emotion_score ? ` · ${diary.emotion_score}점` : ''}</p>`
      : '';
    const html = `<!DOCTYPE html>
<html><head>
  <meta charset="utf-8">
  <title>${escapeHtml(diary.title)}</title>
  <style>
    body { font-family: 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif; max-width: 580px; margin: 60px auto; color: #2d2016; line-height: 1.9; }
    h1 { font-size: 26px; border-bottom: 1px solid #e0d0c0; padding-bottom: 12px; margin-bottom: 6px; }
    .meta { color: #999; font-size: 13px; margin-bottom: 28px; }
    .content { font-size: 16px; white-space: pre-wrap; }
    .tags { margin-top: 32px; padding: 10px 16px; background: #fdf6f0; border-radius: 8px; font-size: 13px; color: #b07040; }
    .brand { margin-top: 48px; text-align: right; color: #ccc; font-size: 12px; }
  </style>
</head><body>
  <h1>${escapeHtml(diary.title)}</h1>
  <p class="meta">${date}</p>
  <p class="content">${escapeHtml(diary.content).replace(/\n/g, '<br>')}</p>
  ${tagsLine}
  <p class="brand">Moodiary</p>
  <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); }<\/script>
</body></html>`;
    // window.open으로 새 탭을 열고 HTML을 직접 작성 후 print 트리거
    // 브라우저 인쇄 대화상자에서 "PDF로 저장" 선택 → 파일로 저장됨
    // 별도 라이브러리 없이 한글 폰트도 완벽 지원
    // Blob URL 방식: document.write 없이 HTML 파일을 직접 새 탭에서 열기
    // URL.createObjectURL → 브라우저 메모리에 임시 파일 생성 → window.open으로 열기
    const blob = new Blob([html], { type: 'text/html; charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const win = window.open(blobUrl, '_blank', 'width=700,height=900');
    if (!win) { addToast('팝업이 차단됐어요. 팝업 허용 후 다시 시도해줘요', 'error'); return; }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000); // 5초 후 메모리 해제
  };

  // 최근 7일 감정 비율 (내 일기로 계산)
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weekCounts = {};
  diaries
    .filter((d) => new Date(d.created_at).getTime() >= weekAgo)
    .forEach((d) => tagsOf(d.emotion_tags).forEach((t) => { weekCounts[t] = (weekCounts[t] || 0) + 1; }));
  const weekList = Object.entries(weekCounts).sort((a, b) => b[1] - a[1]);

  const formatDate = (iso, withWeekday = false) =>
    new Date(iso).toLocaleDateString('ko-KR', withWeekday
      ? { month: 'long', day: 'numeric', weekday: 'long' }
      : { year: 'numeric', month: 'long', day: 'numeric' });

  const confirmText = PERSONA_CONFIRM[persona] || PERSONA_CONFIRM.friend;

  const openForm = () => {
    fetchWeather();
    setShowForm(true);
  };

  // 로그인 화면에서 적은 한 줄이 있으면 쓰기 칸을 그 문장으로 연다
  useEffect(() => {
    const pending = takePendingDiary();
    if (!pending) return;
    fromPendingRef.current = true;
    setTitle('');
    setContent(pending);
    openForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 다른 화면의 "오늘 일기 쓰기" 버튼으로 들어오면 쓰기 칸을 바로 연다
  useEffect(() => {
    if (location.state?.write) openForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.write]);

  const closeForm = () => {
    stopListening();
    setWeatherInfo(null);
    setTitle('');
    setContent('');
    localStorage.removeItem('diary_draft');
    setShowForm(false);
  };

  // 말로 쓰기 버튼 (쓰기 · 수정 공통)
  const voiceButton = (setter) => (
    <button
      type="button"
      className={`diary-voice${isListening ? ' on' : ''}`}
      onClick={() => handleVoiceToggle(setter)}
      aria-pressed={isListening}
    >
      <Mic size={16} /> {isListening ? '듣는 중... 누르면 멈춰요' : '말로 쓰기'}
    </button>
  );

  // 오른쪽: AI 친구 말투 고르기 (채팅에서 쓰는 페르소나)
  const personaPanel = (
    <section className="panel">
      <h2 className="panel-title"><MessageCircle size={16} /> AI 친구 말투</h2>
      <div className="persona-grid">
        {AI_PERSONAS.map((p) => {
          const P = PERSONA_ICONS[p.key];
          const on = persona === p.key;
          return (
            <button
              key={p.key}
              type="button"
              className={`persona-btn${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => { setPersona(p.key); localStorage.setItem('ai_persona', p.key); }}
            >
              <P size={18} strokeWidth={1.8} />
              <b>{p.name}</b>
              <span>{p.desc}</span>
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="page-body mobile-pad diary-page">
      {selected ? (
        /* ───────── 일기 상세 / 수정 ───────── */
        <>
          <button className="diary-back" onClick={() => { setSelected(null); setIsEditing(false); }}>
            <ArrowLeft size={16} /> 일기 목록
          </button>

          <div className="diary-cols">
            <div className="diary-main">
              {isEditing ? (
                <form onSubmit={handleEditSave} className="diary-write">
                  <input className="diary-title-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="제목" aria-label="제목" />
                  <textarea className="diary-body-input" value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={10} aria-label="일기 내용" />
                  <div className="diary-write-bar">
                    {voiceButton(setEditContent)}
                    <span className="diary-count">{editContent.length}자</span>
                    <button type="button" className="btn-soft" onClick={() => setIsEditing(false)}>취소</button>
                    <button type="submit" className="btn-ink" disabled={loading}>{loading ? '저장 중...' : '저장하기'}</button>
                  </div>
                  <p className="diary-hint">저장하면 AI가 감정을 다시 분석해요</p>
                </form>
              ) : (
                <article className="diary-detail">
                  <header className="diary-detail-head" style={{ background: emotionBackground(selected.emotion_tags) }}>
                    <span>{formatDate(selected.created_at)}{selected.emotion_score ? ` · ${selected.emotion_score}점` : ''}</span>
                    <h1>{selected.title}</h1>
                    {tagsOf(selected.emotion_tags).length > 0 && (
                      <b className="diary-detail-emotions">{tagsOf(selected.emotion_tags).join(' · ')}</b>
                    )}
                  </header>
                  <div className="diary-detail-body">
                    <p className="diary-content">{selected.content}</p>
                    {!selected.emotion_score && (
                      <p className="diary-note">AI가 감정을 분석하지 못했어요. 일기를 수정하면 다시 분석해요.</p>
                    )}
                    <div className="diary-actions">
                      <button className="btn-ink" onClick={() => navigate(`/chat?diary_id=${selected.id}`)}>
                        <MessageCircle size={16} /> 이 일기로 AI 친구와 대화
                      </button>
                      <button className="btn-soft" onClick={handleEditStart}><Pencil size={15} /> 수정</button>
                      <button className="btn-soft" onClick={() => handleExportPDF(selected)} aria-label="PDF로 저장"><FileText size={15} /> PDF</button>
                      {confirmDeleteId === selected.id ? (
                        <span className="diary-confirm">
                          <span>{confirmText.deleteMsg}</span>
                          <button className="diary-danger" onClick={() => handleDelete(selected.id)}>{confirmText.confirmBtn}</button>
                          <button className="btn-soft" onClick={() => setConfirmDeleteId(null)}>{confirmText.cancelBtn}</button>
                        </span>
                      ) : (
                        <button className="btn-soft diary-delete" onClick={() => setConfirmDeleteId(selected.id)}><Trash2 size={15} /> 삭제</button>
                      )}
                    </div>
                  </div>
                </article>
              )}
            </div>

            <aside className="diary-side">
              {selected.emotion_score && selected.emotion_score <= 2 && (
                <section className="panel">
                  <h2 className="panel-title"><Lightbulb size={16} /> 맞춤 솔루션</h2>
                  {selected.solution ? (
                    <p className="diary-solution">{selected.solution}</p>
                  ) : (
                    <>
                      <p className="panel-sub">힘든 하루였네요. 좋아하는 것들로 해 볼 만한 일 3가지를 골라 드려요.</p>
                      <button className="btn-ink diary-full" onClick={handleGetSolution} disabled={solutionLoading}>
                        {solutionLoading ? '만드는 중...' : '맞춤 솔루션 받기'}
                      </button>
                    </>
                  )}
                </section>
              )}

              {(musicLoading || music?.playlists?.length > 0 || (music?.configured === false && selected?.emotion_score)) && (
                <section className="panel">
                  <h2 className="panel-title"><Music size={16} /> 어울리는 노래</h2>
                  {musicLoading && <p className="panel-sub">감정에 맞는 플레이리스트를 찾는 중...</p>}
                  {music?.playlists?.length > 0 && (
                    <div className="music-list">
                      {music.playlists.map((p) => (
                        <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="music-item">
                          {p.image ? <img src={p.image} alt="" /> : <i style={{ background: emotionBackground(selected.emotion_tags) }} />}
                          <span>{p.name}</span>
                        </a>
                      ))}
                      <span className="panel-sub">YouTube 검색 결과예요</span>
                    </div>
                  )}
                  {music?.configured === false && selected?.emotion_score && (
                    // YouTube API 키 없을 때 → 직접 YouTube 검색 링크 제공
                    <div className="music-list">
                      {(() => {
                        const moodKo = selected.emotion_tags?.split(',')[0] || (selected.emotion_score >= 4 ? '기쁨' : selected.emotion_score <= 2 ? '힐링' : '감성');
                        const moodEn = selected.emotion_score >= 4 ? 'happy' : selected.emotion_score <= 2 ? 'healing sad' : 'chill';
                        const genre = musicGenres[0] || '';
                        return [
                          { label: 'YouTube에서 플레이리스트 찾기', query: `${moodKo}${genre ? ' ' + genre : ''} 음악 플레이리스트` },
                          { label: 'YouTube에서 lo-fi 찾기', query: `lofi ${moodEn}${genre ? ' ' + genre : ''} music` },
                        ];
                      })().map(({ label, query }) => (
                        <a key={label} href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer" className="music-item">
                          <i style={{ background: emotionBackground(selected.emotion_tags) }} />
                          <span>{label}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {personaPanel}
            </aside>
          </div>
        </>
      ) : (
        /* ───────── 일기 목록 / 쓰기 ───────── */
        <>
          <PageHeader title={username ? `안녕하세요 ${username}님` : '안녕하세요'} sub={today}>
            {!showForm && (
              <button className="btn-ink" onClick={openForm}><NotebookPen size={16} /> 오늘 일기 쓰기</button>
            )}
          </PageHeader>

          <div className="diary-cols">
            <div className="diary-main">
              {showForm && (
                <form onSubmit={handleCreate} className="diary-write">
                  {draftRestored && (
                    <div className="diary-draft">
                      <span>이전에 쓰던 초안을 불러왔어요</span>
                      <button type="button" onClick={() => { setTitle(''); setContent(''); localStorage.removeItem('diary_draft'); setDraftRestored(false); }}>지우기</button>
                    </div>
                  )}
                  <div className="diary-write-top">
                    <b>오늘 일기</b>
                    {weatherInfo && (
                      <span className="diary-weather">
                        {(() => { const W = weatherIcon(weatherInfo.code); return <W size={15} />; })()} {weatherInfo.text} {weatherInfo.temperature}° 자동 기록
                      </span>
                    )}
                  </div>
                  <input className="diary-title-input" placeholder="제목" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="제목" />
                  <textarea className="diary-body-input" placeholder="오늘 어떤 하루였나요?" value={content} onChange={(e) => setContent(e.target.value)} rows={9} aria-label="일기 내용" />
                  <div className="diary-write-bar">
                    {voiceButton(setContent)}
                    <span className="diary-count">{content.length}자</span>
                    <button type="button" className="btn-soft" onClick={closeForm}>취소</button>
                    <button type="submit" className="btn-ink" disabled={loading || !title || !content}>{loading ? '감정 분석 중...' : '저장하기'}</button>
                  </div>
                </form>
              )}

              <div className="diary-list-head">
                <h2>나의 일기 {diaries.length > 0 && <span>{diaries.length}</span>}</h2>
              </div>

              {diaries.length > 0 && (
                <label className="diary-search">
                  <Search size={16} />
                  <input type="text" placeholder="제목 · 내용 · 감정으로 찾기" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="일기 검색" />
                </label>
              )}

              {filteredDiaries.length === 0 ? (
                <div className="diary-empty">
                  {search ? <Search size={40} strokeWidth={1.5} /> : <NotebookPen size={40} strokeWidth={1.5} />}
                  <p>{search ? `"${search}" 검색 결과가 없어요` : '아직 일기가 없어요. 첫 일기를 써 보세요!'}</p>
                  {!search && !showForm && <button className="btn-ink" onClick={openForm}>첫 일기 쓰기</button>}
                </div>
              ) : (
                <ul className="diary-list">
                  {filteredDiaries.map((diary) => (
                    <li key={diary.id}>
                      <button className="diary-item" onClick={() => setSelected(diary)}>
                        <i className="diary-item-bar" style={{ background: emotionBackground(diary.emotion_tags, 180) }} />
                        <span className="diary-item-body">
                          <span className="diary-item-meta">
                            {formatDate(diary.created_at, true)}
                            {diary.emotion_score ? ` · ${diary.emotion_score}점` : ''}
                          </span>
                          <b>{diary.title}</b>
                          <EmotionChips tags={diary.emotion_tags} size="sm" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <aside className="diary-side">
              {showForm && (
                <section className="panel">
                  <h2 className="panel-title diary-accent"><Sparkles size={16} /> 저장하면 AI가 읽고 붙여 줘요</h2>
                  <ul className="diary-ai-list">
                    <li><Heart size={16} /><span><b>감정 태그 · 점수</b>10가지 중 최대 3개 · 1~5점</span></li>
                    <li><Music size={16} /><span><b>어울리는 노래</b>감정과 좋아하는 장르로 골라요</span></li>
                    <li><Lightbulb size={16} /><span><b>맞춤 솔루션</b>1~2점인 날 해 볼 만한 일 3가지</span></li>
                    <li><MessageCircle size={16} /><span><b>AI 친구와 대화</b>이 일기 전용 대화방이 열려요</span></li>
                  </ul>
                </section>
              )}

              {weekList.length > 0 && (
                <section className="panel">
                  <h2 className="panel-title">최근 7일 감정</h2>
                  <div className="week-bar">
                    {weekList.map(([t, n]) => (
                      <i key={t} style={{ flex: n, background: EMOTION_COLORS[t] || 'var(--border)' }} title={`${t} ${n}`} />
                    ))}
                  </div>
                  <p className="panel-sub">{weekList.map(([t, n]) => `${t} ${n}`).join(' · ')}</p>
                </section>
              )}

              {personaPanel}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
