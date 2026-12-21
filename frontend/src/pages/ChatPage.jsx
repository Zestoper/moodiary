import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getChatHistory, clearChatHistory } from '../api/chat';
import { useToast } from '../context/ToastContext';
import { ArrowUp, BookHeart, NotebookPen } from 'lucide-react';
import { getDiaries } from '../api/diary';
import EmotionChips, { emotionBackground } from '../components/EmotionChips';
import './ChatPage.css';
import { PERSONA_ICONS } from '../icons';

// AI 답장이 떠올린 예전 일기 목록 — 실시간 응답은 배열, 저장된 대화는 JSON 문자열로 온다
function memoryRefs(msg) {
  if (Array.isArray(msg.memory_refs)) return msg.memory_refs;
  if (typeof msg.memory_refs === 'string') {
    try { return JSON.parse(msg.memory_refs) || []; } catch { return []; }
  }
  return [];
}

export default function ChatPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const diaryId = searchParams.get('diary_id') ? Number(searchParams.get('diary_id')) : null;
  const { addToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const bottomRef = useRef(null);

  const [persona, setPersona] = useState(() => localStorage.getItem('ai_persona') || 'friend');
  const [diaries, setDiaries] = useState([]);
  const PERSONA_LABELS  = { friend: '친구', mentor: '선배', counselor: '상담사', cheerleader: '응원단', simsimi: '심심이', realist: '현실러' };

  const now = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const today = `${now.getMonth() + 1}월 ${now.getDate()}일 ${days[now.getDay()]}요일`;

  useEffect(() => { fetchHistory(); }, [diaryId]);

  // 오른쪽 목록 · 위쪽 일기 카드용 (일기마다 대화방이 따로 있다)
  useEffect(() => {
    getDiaries().then(setDiaries).catch(() => {});
  }, []);

  const changePersona = (key) => {
    setPersona(key);
    localStorage.setItem('ai_persona', key);
  };

  const currentDiary = diaryId ? diaries.find((d) => d.id === diaryId) : null;
  const PersonaIcon = PERSONA_ICONS[persona] || PERSONA_ICONS.friend;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });

  }, [messages]);

  const fetchHistory = async () => {
    try {
      const data = await getChatHistory(diaryId);
      setMessages(data);
    } catch { if (!localStorage.getItem('token')) navigate('/login'); }
  };

  const handleClear = async () => {
    try {
      await clearChatHistory(diaryId);
      setMessages([]);
      setConfirmClear(false);
      addToast('대화가 초기화됐어', 'success');
    } catch {
      addToast('삭제 실패', 'error');
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const myMessage = input;
    setInput('');
    setLoading(true);

    const tempId = Date.now();
    const tempUserMsg = { id: `temp-u-${tempId}`, role: 'user', content: myMessage };
    const tempAiMsg   = { id: `temp-a-${tempId}`, role: 'assistant', content: '' };

    setMessages((prev) => [...prev, tempUserMsg, tempAiMsg]);

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ content: myMessage, persona, diary_id: diaryId }),
      });

      if (!response.ok) throw new Error('전송 실패');

      const reader = response.body.getReader();

      const decoder = new TextDecoder();

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6);
          try {
            const data = JSON.parse(jsonStr);

            if (data.type === 'memory') {
              // 답장보다 먼저 온다 — 이번 답장이 어떤 예전 일기를 떠올렸는지
              setMessages((prev) => {
                const newMsgs = [...prev];
                newMsgs[newMsgs.length - 1] = { ...newMsgs[newMsgs.length - 1], memory_refs: data.refs };
                return newMsgs;
              });
            } else if (data.type === 'chunk') {

              setMessages((prev) => {
                const newMsgs = [...prev];
                const last = newMsgs[newMsgs.length - 1];
                newMsgs[newMsgs.length - 1] = { ...last, content: last.content + data.content };
                return newMsgs;

              });
            } else if (data.type === 'done') {

              setMessages((prev) => {
                const newMsgs = [...prev];
                newMsgs[newMsgs.length - 2] = { ...newMsgs[newMsgs.length - 2], id: data.user_msg_id };
                newMsgs[newMsgs.length - 1] = { ...newMsgs[newMsgs.length - 1], id: data.ai_msg_id };
                return newMsgs;
              });
            } else if (data.type === 'error') {
              addToast('AI 응답에 실패했어', 'error');
            }
          } catch {
            // 아직 완전히 수신되지 않은 청크는 무시
          }
        }
      }
    } catch {

      setMessages((prev) => prev.filter((m) => !String(m.id).startsWith('temp-')));
      setInput(myMessage);
      addToast('전송 실패. 다시 시도해봐', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-page">
      <section className="chat-col">
        <header className="chat-head">
          <span className="chat-avatar"><PersonaIcon size={22} strokeWidth={1.8} /></span>
          <div className="chat-head-text">
            <h1>{PERSONA_LABELS[persona]}</h1>
            <p>{currentDiary ? `${currentDiary.title} 일기에 대해 이야기해요` : `${today} · 지난 일기를 기억하고 이야기해요`}</p>
          </div>
          <div className="chat-head-actions">
            {messages.length > 0 && !confirmClear && (
              <button onClick={() => setConfirmClear(true)} className="btn-soft">대화 초기화</button>
            )}
            {confirmClear && (
              <>
                <button onClick={handleClear} className="chat-danger">삭제</button>
                <button onClick={() => setConfirmClear(false)} className="btn-soft">취소</button>
              </>
            )}
          </div>
        </header>

        <div className="chat-personas" role="group" aria-label="AI 친구 말투">
          {Object.entries(PERSONA_LABELS).map(([key, label]) => (
            <button key={key} className={persona === key ? 'on' : ''} aria-pressed={persona === key} onClick={() => changePersona(key)}>
              {label}
            </button>
          ))}
        </div>

        {currentDiary && (
          <article className="chat-diary">
            <div className="chat-diary-top">
              <span>이 일기에 대한 대화방 · {new Date(currentDiary.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</span>
              {currentDiary.emotion_score && <b>{currentDiary.emotion_score}점</b>}
            </div>
            <b className="chat-diary-title">{currentDiary.title}</b>
            <p>{currentDiary.content}</p>
            <EmotionChips tags={currentDiary.emotion_tags} size="sm" />
          </article>
        )}

        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="chat-empty">
              <span className="chat-avatar big"><PersonaIcon size={30} strokeWidth={1.6} /></span>
              <p>{currentDiary ? '이 일기를 쓰면서 든 생각을 이야기해 보세요' : 'AI 친구에게 오늘 하루를 이야기해 보세요'}</p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`chat-row ${msg.role}`}>
              {msg.role === 'assistant' && memoryRefs(msg).length > 0 && (
                <div className="memory-chips" title="AI 친구가 예전 일기에서 떠올린 기억">
                  <BookHeart size={13} strokeWidth={2} />
                  <span>떠올린 기억</span>
                  {memoryRefs(msg).map((r) => (
                    <span key={r.diary_id} className="memory-chip">{r.when} · {r.title}</span>
                  ))}
                </div>
              )}
              <div className="chat-bubble-row">
                {msg.role === 'assistant' && <span className="chat-avatar"><PersonaIcon size={18} strokeWidth={1.8} /></span>}
                <div className="chat-bubble">
                  {msg.content}
                  {msg.role === 'assistant' && msg.content === '' && <span className="chat-typing" />}
                </div>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input-bar">
          <div className="chat-input">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`${PERSONA_LABELS[persona]}에게 이야기하기`}
              title="Enter 전송 · Shift+Enter 줄바꿈"
              rows={1}
              aria-label="메시지"
            />
            <button onClick={handleSend} disabled={loading || !input.trim()} aria-label="보내기">
              <ArrowUp size={18} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </section>

      <aside className="chat-side">
        <button className="btn-ink chat-write" onClick={() => navigate('/diary', { state: { write: true } })}>
          <NotebookPen size={16} /> 오늘 일기 쓰기
        </button>
        <section className="panel">
          <h2 className="panel-title">대화방</h2>
          <p className="panel-sub chat-side-sub">일기마다 대화방이 따로 있어요</p>
          <ul className="chat-rooms">
            <li>
              <button className={!diaryId ? 'on' : ''} onClick={() => navigate('/chat')}>
                <i className="chat-room-dot all" />
                <span><b>자유 대화</b><small>특정 일기 없이 이야기해요</small></span>
              </button>
            </li>
            {diaries.slice(0, 8).map((d) => (
              <li key={d.id}>
                <button className={diaryId === d.id ? 'on' : ''} onClick={() => navigate(`/chat?diary_id=${d.id}`)}>
                  <i className="chat-room-dot" style={{ background: emotionBackground(d.emotion_tags, 180) }} />
                  <span><b>{d.title}</b><small>{new Date(d.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
