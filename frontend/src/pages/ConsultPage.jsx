import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createConsultation, getConsultations, deleteConsultation } from '../api/consult';
import { useToast } from '../context/ToastContext';
import { PERSONA_CONFIRM } from '../constants/persona';
import { getQuota } from '../api/payment';
import { FREE_LIMITS } from '../constants/quota';
import { Check, Copy, HeartHandshake, Plus, Target, Trash2 } from 'lucide-react';
import './ConsultPage.css';

// 백엔드가 판정을 이 넷 중 하나로 정한다 (services/groq.py)
const VERDICTS = ['내 잘못', '상대방 잘못', '둘 다 잘못', '오해'];

const fmtDate = (s, withYear) => new Date(s).toLocaleDateString('ko-KR', withYear
  ? { year: 'numeric', month: 'long', day: 'numeric' }
  : { month: 'long', day: 'numeric' });

export default function ConsultPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [consultations, setConsultations] = useState([]);
  const [situation, setSituation] = useState('');
  const [myAction, setMyAction] = useState('');
  const [partnerAction, setPartnerAction] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [copied, setCopied] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [quota, setQuota] = useState(null);
  const persona = localStorage.getItem('ai_persona') || 'friend';
  const confirm = PERSONA_CONFIRM[persona] || PERSONA_CONFIRM.friend;

  useEffect(() => {
    fetchConsultations();
    fetchQuota();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 이번 달 연애 상담 무료 횟수 (실패하면 표시만 안 함)
  const fetchQuota = async () => {
    try {
      const list = await getQuota();
      setQuota(list.find((q) => q.feature === 'consult') || null);
    } catch {
      setQuota(null);
    }
  };

  const fetchConsultations = async () => {
    try {
      const data = await getConsultations();
      setConsultations(data);
    } catch {
      // 401은 axios가 토큰을 지우고 보낸다 · 서버가 잠깐 안 될 때는 머문다 (메인 ↔ 일기 무한 이동 방지)
      if (!localStorage.getItem('token')) navigate('/login');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!situation) return;

    setLoading(true);
    setResult(null);

    try {
      const data = await createConsultation(situation, myAction, partnerAction);

      setResult(data);

      setConsultations([data, ...consultations]);

      setSituation('');
      setMyAction('');
      setPartnerAction('');
      fetchQuota();
    } catch (e) {
      if (e?.response?.status === 402) {
        addToast('이번 달 무료 횟수를 모두 사용했어요. 크레딧을 충전해주세요.', 'error');
        navigate('/payment');
      } else {
        addToast('상담 요청에 실패했어요', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (consultId) => {
    try {
      await deleteConsultation(consultId);
      setConsultations(consultations.filter((c) => c.id !== consultId));
      if (selected?.id === consultId) setSelected(null);
      setConfirmDeleteId(null);
    } catch {
      addToast('삭제에 실패했어요', 'error');
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);

  };

  // 판정 4가지를 칩으로 보여주고 나온 판정만 진하게
  const Verdict = ({ verdict }) => {
    const hit = VERDICTS.find((v) => verdict === v) || VERDICTS.find((v) => verdict?.includes(v));
    return (
      <div className="cs-verdicts">
        {hit
          ? VERDICTS.map((v) => <span key={v} className={v === hit ? 'on' : ''}>{v}</span>)
          : <span className="on">{verdict}</span>}
      </div>
    );
  };

  const Script = ({ text }) => (
    <div className="cs-script">
      <div className="cs-script-head">
        <span>화해 문자 스크립트</span>
        <button type="button" className="btn-soft" onClick={() => handleCopy(text)}>
          {copied ? <><Check size={14} /> 복사됨</> : <><Copy size={14} /> 복사</>}
        </button>
      </div>
      <p>{text}</p>
    </div>
  );

  const limit = quota?.limit ?? FREE_LIMITS.consult;

  return (
    <div className="page-body mobile-pad cs-page">
      <header className="cs-head">
        <h1>연애 상담</h1>
        {quota && (
          <span className={`cs-quota${quota.remaining_free === 0 ? ' out' : ''}`}>
            {quota.remaining_free > 0
              ? `이번 달 무료 ${quota.remaining_free} / ${limit}회 남음`
              : '이번 달 무료 횟수를 다 썼어요 · 1회에 1크레딧'}
          </span>
        )}
      </header>
      <p className="cs-sub">상황을 적으면 AI가 잘잘못을 판정하고 화해 문자를 써 줘요</p>

      <div className="cs-cols">
        <section className="cs-main">
          {selected ? (
            <article className="panel cs-detail">
              <div className="cs-detail-top">
                <span>{fmtDate(selected.created_at, true)}</span>
                <button className="btn-soft" onClick={() => { setSelected(null); setConfirmDeleteId(null); }}>
                  <Plus size={15} /> 새 상담
                </button>
              </div>

              <dl className="cs-fields">
                <dt>상황</dt>
                <dd>{selected.situation}</dd>
                {selected.my_action && (<><dt>내 행동</dt><dd>{selected.my_action}</dd></>)}
                {selected.partner_action && (<><dt>상대방 행동</dt><dd>{selected.partner_action}</dd></>)}
              </dl>

              {selected.verdict && (
                <>
                  <h2 className="cs-label"><Target size={16} /> AI 판정</h2>
                  <Verdict verdict={selected.verdict} />
                </>
              )}
              {selected.message_script && <Script text={selected.message_script} />}

              <div className="cs-delete">
                {confirmDeleteId === selected.id ? (
                  <>
                    <span>{confirm.deleteMsg}</span>
                    <button onClick={() => handleDelete(selected.id)} className="btn-danger">{confirm.confirmBtn}</button>
                    <button onClick={() => setConfirmDeleteId(null)} className="btn-danger-soft">{confirm.cancelBtn}</button>
                  </>
                ) : (
                  <button onClick={() => setConfirmDeleteId(selected.id)} className="btn-danger-soft">
                    <Trash2 size={14} /> 이 상담 삭제
                  </button>
                )}
              </div>
            </article>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="panel cs-form">
                <label>
                  <span>상황 <b>*</b></span>
                  <textarea
                    placeholder="어떤 일이 있었는지 자세히 적어 주세요"
                    value={situation}
                    onChange={(e) => setSituation(e.target.value)}
                    rows={3}
                  />
                </label>
                <div className="cs-two">
                  <label>
                    <span>내 행동 <small>(선택)</small></span>
                    <textarea placeholder="나는 어떻게 했나요?" value={myAction} onChange={(e) => setMyAction(e.target.value)} rows={2} />
                  </label>
                  <label>
                    <span>상대방 행동 <small>(선택)</small></span>
                    <textarea placeholder="상대방은 어떻게 반응했나요?" value={partnerAction} onChange={(e) => setPartnerAction(e.target.value)} rows={2} />
                  </label>
                </div>
                <button type="submit" disabled={loading || !situation.trim()} className="btn-ink cs-submit">
                  {loading ? 'AI가 판단 중...' : '판정받기'}
                </button>
              </form>

              {result && (
                <article className="panel cs-result">
                  <h2 className="cs-label"><Target size={16} /> AI 판정 결과</h2>
                  <Verdict verdict={result.verdict} />
                  {result.message_script && <Script text={result.message_script} />}
                </article>
              )}
            </>
          )}
        </section>

        <aside className="cs-side">
          <section className="panel">
            <h2 className="panel-title">지난 상담</h2>
            {consultations.length === 0 ? (
              <div className="cs-empty">
                <HeartHandshake size={26} />
                <p>아직 상담 기록이 없어요</p>
              </div>
            ) : (
              <ul className="cs-list">
                {consultations.map((c) => (
                  <li key={c.id}>
                    <button
                      className={`cs-item${selected?.id === c.id ? ' active' : ''}`}
                      onClick={() => { setSelected(c); setConfirmDeleteId(null); }}
                    >
                      <span className="cs-item-date">{fmtDate(c.created_at)}</span>
                      <span className="cs-item-text">{c.situation}</span>
                      {c.verdict && <span className="cs-item-verdict">{c.verdict}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
