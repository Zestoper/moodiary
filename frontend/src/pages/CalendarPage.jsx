import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDiaries } from '../api/diary';
import { getMonthlyReport } from '../api/report';
import { useToast } from '../context/ToastContext';
import { ChartLine, ChevronLeft, ChevronRight, FileText, MessageCircle, NotebookPen } from 'lucide-react';
import { emotionBackground, tagsOf } from '../components/EmotionChips';
import { EMOTIONS, EMOTION_COLORS, ON_EMOTION } from '../constants/emotions';
import './CalendarPage.css';
import { weatherIcon } from '../icons';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function CalendarPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const todayDate = new Date();
  const [year, setYear] = useState(todayDate.getFullYear());
  const [month, setMonth] = useState(todayDate.getMonth());
  const [diaries, setDiaries] = useState([]);
  const [selectedDiary, setSelectedDiary] = useState(null);

  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => { setReport(null); }, [year, month]);

  const weekdayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const todayStr = `${todayDate.getMonth() + 1}월 ${todayDate.getDate()}일 ${weekdayNames[todayDate.getDay()]}요일`;

  useEffect(() => {

    const fetchDiaries = async () => {
      try {
        const data = await getDiaries();
        setDiaries(data);
      } catch {
        // 401은 axios가 토큰을 지우고 보낸다 · 서버가 잠깐 안 될 때는 머문다 (메인 ↔ 일기 무한 이동 방지)
        if (!localStorage.getItem('token')) navigate('/login');
      }
    };
    fetchDiaries();
  }, []);

  // 그날 첫 감정의 색 (감정 분석 전이면 없음)
  const diaryColor = (d) => (d && tagsOf(d.emotion_tags)[0] ? EMOTION_COLORS[tagsOf(d.emotion_tags)[0]] : null);

  const toLocalDateKey = (isoStr) => {
    const d = new Date(isoStr);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const diaryMap = {};
  diaries.forEach((d) => {
    const dateKey = toLocalDateKey(d.created_at);
    if (!diaryMap[dateKey]) diaryMap[dateKey] = d;

  });

  const monthDiaries = diaries.filter((d) => {
    const date = new Date(d.created_at);
    return date.getFullYear() === year && date.getMonth() === month;

  });

  const scoredDiaries = monthDiaries.filter((d) => d.emotion_score);

  const avgScore = scoredDiaries.length > 0
    ? (scoredDiaries.reduce((sum, d) => sum + d.emotion_score, 0) / scoredDiaries.length).toFixed(1)
    : null;

  const allTags = monthDiaries
    .filter((d) => d.emotion_tags)
    .flatMap((d) => d.emotion_tags.split(',').map((t) => t.trim()));

  const tagCount = {};
  allTags.forEach((t) => { tagCount[t] = (tagCount[t] || 0) + 1; });

  const topTag = Object.entries(tagCount).sort((a, b) => b[1] - a[1])[0]?.[0];

  const weatherGroups = {};
  monthDiaries.forEach((d) => {
    if (d.weather_code == null || !d.emotion_score) return;
    const Icon = weatherIcon(d.weather_code);
    const key = Icon.displayName || String(d.weather_code);
    if (!weatherGroups[key]) weatherGroups[key] = { Icon, scores: [] };
    weatherGroups[key].scores.push(d.emotion_score);
  });
  const weatherStats = Object.entries(weatherGroups)
    .map(([key, { Icon, scores }]) => ({
      key,
      Icon,
      avg: (scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(1),
      count: scores.length,
    }))
    .sort((a, b) => b.avg - a.avg);

  const handleGenerateReport = async () => {
    setReportLoading(true);
    try {
      const data = await getMonthlyReport(year, month + 1);
      setReport(data.report);
      if (!data.report) addToast('이번 달 일기가 없어요', 'info');
    } catch (e) {
      if (e?.response?.status === 402) {
        addToast('이번 달 무료 횟수를 모두 사용했어요. 크레딧을 충전해주세요.', 'error');
        navigate('/payment');
      } else {
        addToast('리포트 생성에 실패했어요', 'error');
      }
    } finally {
      setReportLoading(false);
    }
  };

  const prevMonth = () => {
    setSelectedDiary(null);
    if (month === 0) { setYear((y) => y - 1); setMonth(11); }

    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    setSelectedDiary(null);
    if (month === 11) { setYear((y) => y + 1); setMonth(0); }

    else setMonth((m) => m + 1);
  };

  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);

  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  while (cells.length % 7 !== 0) cells.push(null);

  const getDateKey = (day) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const isToday = (day) =>
    day === todayDate.getDate() &&
    month === todayDate.getMonth() &&
    year === todayDate.getFullYear();

  const tagList = Object.entries(tagCount).sort((x, y) => y[1] - x[1]);

  return (
    <div className="page-body mobile-pad cal-page">
      <div className="cal-cols">
        <section className="cal-main">
          <header className="cal-head">
            <h1>{year}년 {month + 1}월</h1>
            <div className="cal-nav">
              <button onClick={prevMonth} aria-label="이전 달"><ChevronLeft size={20} /></button>
              <button onClick={nextMonth} aria-label="다음 달"><ChevronRight size={20} /></button>
            </div>
            <button className="btn-soft cal-recap" onClick={() => navigate('/recap')}><ChartLine size={16} /> 감정 결산 보기</button>
          </header>
          <p className="cal-today">오늘 {todayStr}</p>

          <div className="cal-grid" role="grid" aria-label={`${year}년 ${month + 1}월 감정 캘린더`}>
            {WEEKDAYS.map((d) => <span key={d} className="cal-weekday">{d}</span>)}
            {cells.map((day, idx) => {
              if (!day) return <span key={idx} />;
              const diary = diaryMap[getDateKey(day)];
              const color = diaryColor(diary);
              const firstTag = diary ? tagsOf(diary.emotion_tags)[0] : null;
              const todayFlag = isToday(day);
              const isSelected = !!diary && selectedDiary?.id === diary.id;
              return (
                <button
                  key={idx}
                  className={`cal-cell${diary ? ' has' : ''}${todayFlag ? ' today' : ''}${isSelected ? ' selected' : ''}`}
                  style={color ? { background: `${color}38` } : undefined}
                  disabled={!diary}
                  onClick={() => setSelectedDiary(isSelected ? null : diary)}
                  aria-label={`${month + 1}월 ${day}일${firstTag ? ` ${firstTag}` : ''}`}
                >
                  <span className="cal-day">{day}</span>
                  {diary && (
                    <span className="cal-emo">
                      {color ? <i style={{ background: color }} /> : <i className="cal-emo-none" />}
                      <span>{firstTag || '분석 전'}</span>
                    </span>
                  )}
                  {diary?.weather_code != null && (
                    <span className="cal-weather">{(() => { const W = weatherIcon(diary.weather_code); return <W size={12} />; })()}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="cal-legend">
            {EMOTIONS.map((e) => (
              <span key={e}><i style={{ background: EMOTION_COLORS[e] }} />{e}</span>
            ))}
          </div>

          {(() => {
            const chartData = monthDiaries
              .filter((d) => d.emotion_score)
              .map((d) => ({ day: new Date(d.created_at).getDate(), score: d.emotion_score, color: diaryColor(d) }))
              .sort((x, y) => x.day - y.day);
            if (chartData.length < 2) return null;
            const W = 600;
            const H = 110;
            const PL = 28;
            const PB = 18;
            const PT = 10;
            const xScale = (day) => PL + ((day - 1) / (daysInMonth - 1)) * (W - PL - 10);
            const yScale = (score) => H - PB - ((score - 1) / 4) * (H - PT - PB);
            const pts = chartData.map((d) => ({ ...d, x: xScale(d.day), y: yScale(d.score) }));
            const polylinePoints = pts.map((pt) => `${pt.x},${pt.y}`).join(' ');
            const areaPath = `M${pts[0].x},${pts[0].y} ${pts.map((pt) => `L${pt.x},${pt.y}`).join(' ')} L${pts[pts.length - 1].x},${H - PB} L${pts[0].x},${H - PB} Z`;
            return (
              <section className="panel">
                <h2 className="panel-title">이번 달 감정 점수 흐름</h2>
                <svg viewBox={`0 0 ${W} ${H}`} className="cal-chart" role="img" aria-label="날짜별 감정 점수 그래프">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <g key={score}>
                      <line x1={PL} y1={yScale(score)} x2={W - 10} y2={yScale(score)} stroke="var(--border)" strokeWidth="0.8" strokeDasharray="4,4" />
                      <text x={PL - 6} y={yScale(score) + 4} textAnchor="end" fontSize="9" fill="var(--text-muted)">{score}</text>
                    </g>
                  ))}
                  <path d={areaPath} fill="var(--primary)" fillOpacity="0.1" />
                  <polyline points={polylinePoints} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                  {pts.map((pt) => (
                    <g key={pt.day}>
                      <circle cx={pt.x} cy={pt.y} r="5" fill={pt.color || 'var(--primary)'} stroke="var(--surface)" strokeWidth="2" />
                      <text x={pt.x} y={H - 2} textAnchor="middle" fontSize="8" fill="var(--text-muted)">{pt.day}일</text>
                    </g>
                  ))}
                </svg>
              </section>
            );
          })()}
        </section>

        <aside className="cal-side">
          {selectedDiary ? (
            <section className="cal-selected">
              <header style={{ background: emotionBackground(selectedDiary.emotion_tags) }}>
                <span>
                  {new Date(selectedDiary.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}
                  {selectedDiary.emotion_score ? ` · ${selectedDiary.emotion_score}점` : ''}
                </span>
                <h2>{selectedDiary.title}</h2>
                {tagsOf(selectedDiary.emotion_tags).length > 0 && <b>{tagsOf(selectedDiary.emotion_tags).join(' · ')}</b>}
              </header>
              <div className="cal-selected-body">
                <p>{selectedDiary.content.length > 200 ? `${selectedDiary.content.slice(0, 200)}...` : selectedDiary.content}</p>
                <button className="btn-ink" onClick={() => navigate(`/chat?diary_id=${selectedDiary.id}`)}>
                  <MessageCircle size={16} /> 이 일기로 AI 친구와 대화
                </button>
                <button className="btn-soft" onClick={() => navigate('/diary', { state: { openId: selectedDiary.id } })}>
                  일기 전체 보기
                </button>
              </div>
            </section>
          ) : (
            <section className="panel cal-hint">
              <NotebookPen size={22} />
              <p>{monthDiaries.length > 0 ? '날짜를 누르면 그날 일기가 여기에 보여요' : '이번 달은 아직 일기가 없어요'}</p>
              {monthDiaries.length === 0 && <button className="btn-ink" onClick={() => navigate('/diary', { state: { write: true } })}>일기 쓰기</button>}
            </section>
          )}

          {monthDiaries.length > 0 && (
            <section className="panel">
              <h2 className="panel-title">{month + 1}월 요약</h2>
              <div className="cal-stats">
                <div><span>작성한 일기</span><b>{monthDiaries.length}개</b></div>
                {avgScore && <div><span>평균 감정</span><b>{avgScore}점</b></div>}
                {topTag && (
                  <div>
                    <span>가장 많이 느낀 감정</span>
                    <b><em style={{ background: EMOTION_COLORS[topTag] || 'var(--primary-light)', color: ON_EMOTION }}>{topTag}</em></b>
                  </div>
                )}
              </div>
              {tagList.length > 0 && (
                <>
                  <div className="week-bar cal-ratio">
                    {tagList.map(([t, n]) => <i key={t} style={{ flex: n, background: EMOTION_COLORS[t] || 'var(--border)' }} title={`${t} ${n}`} />)}
                  </div>
                  <p className="panel-sub">{tagList.map(([t, n]) => `${t} ${n}`).join(' · ')}</p>
                </>
              )}
            </section>
          )}

          {weatherStats.length > 0 && (
            <section className="panel">
              <h2 className="panel-title">날씨별 평균 감정</h2>
              <div className="cal-weather-list">
                {weatherStats.map(({ key, Icon, avg, count }) => (
                  <span key={key}><Icon size={16} /> <b>{avg}점</b> <small>{count}일</small></span>
                ))}
              </div>
            </section>
          )}

          {monthDiaries.length > 0 && (
            <section className="panel">
              <h2 className="panel-title"><FileText size={16} /> {month + 1}월 감정 리포트</h2>
              {report ? (
                <>
                  <p className="cal-report">{report}</p>
                  <button className="btn-soft" onClick={() => setReport(null)}>닫기</button>
                </>
              ) : (
                <>
                  <p className="panel-sub">이번 달 일기를 AI가 읽고 감정 흐름을 글로 정리해요 (월 1회 무료)</p>
                  <button className="btn-ink cal-full" onClick={handleGenerateReport} disabled={reportLoading}>
                    {reportLoading ? '분석 중...' : '리포트 만들기'}
                  </button>
                </>
              )}
            </section>
          )}

        </aside>
      </div>
    </div>
  );
}
