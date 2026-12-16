import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdminStats, getAdminUsers, getAdminAiUsage, getAdminPayments, grantCredits } from '../api/admin';
import { useToast } from '../context/ToastContext';
import './AdminPage.css';

const TABS = ['대시보드', '유저 목록', 'AI 사용량', '결제 내역'];

function StatCard({ label, value, unit = '' }) {
  return (
    <div className="panel ad-stat">
      <span>{label}</span>
      <b>{value?.toLocaleString() ?? '-'}<small>{unit}</small></b>
    </div>
  );
}

function UsageBar({ label, value, max }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="ad-usage">
      <div><span>{label}</span><span>{value}회</span></div>
      <div className="ad-meter"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default function AdminPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [tab, setTab] = useState('대시보드');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [aiUsage, setAiUsage] = useState(null);
  const [payments, setPayments] = useState([]);
  const [grantInputs, setGrantInputs] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const load = async () => {
      try {
        if (tab === '대시보드') {
          const data = await getAdminStats();
          setStats(data);
        } else if (tab === '유저 목록') {
          const data = await getAdminUsers();
          setUsers(data.users || []);
        } else if (tab === 'AI 사용량') {
          const data = await getAdminAiUsage();
          setAiUsage(data);
        } else if (tab === '결제 내역') {
          const data = await getAdminPayments();
          setPayments(data.payments || []);
        }
      } catch (e) {
        if (e?.response?.status === 403) {
          addToast('관리자 권한이 필요해요', 'error');
          navigate('/diary');
        } else {
          addToast('데이터를 불러오지 못했어요', 'error');
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tab]);

  const handleGrantCredits = async (userId) => {
    const amount = parseInt(grantInputs[userId] || '0', 10);
    if (!amount || amount <= 0) {
      addToast('지급할 크레딧 수를 입력해주세요', 'error');
      return;
    }
    try {
      const result = await grantCredits(userId, amount);
      addToast(`${result.credits_granted}크레딧 지급 완료 (총 ${result.total_credits}개)`, 'success');

      const data = await getAdminUsers();
      setUsers(data.users || []);
      setGrantInputs((prev) => ({ ...prev, [userId]: '' }));
    } catch {
      addToast('크레딧 지급에 실패했어요', 'error');
    }
  };

  const maxUsage = aiUsage
    ? Math.max(aiUsage.usage.solution, aiUsage.usage.consult, aiUsage.usage.monthly_report, 1)
    : 1;

  return (
    <div className="page-body mobile-pad ad-page">
      <h1 className="ad-title">관리자</h1>
      <div className="ad-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

        {loading && <p className="ad-muted ad-loading">불러오는 중...</p>}

        {!loading && tab === '대시보드' && stats && (
          <div className="ad-stats">
            <StatCard label="총 가입자" value={stats.total_users} unit="명" />
            <StatCard label="오늘 신규 가입" value={stats.new_today} unit="명" />
            <StatCard label="총 일기 수" value={stats.total_diaries} unit="개" />
            <StatCard label="총 결제 금액" value={stats.total_revenue} unit="원" />
            <StatCard label="AI 사용 횟수" value={stats.total_ai_uses} unit="회" />
          </div>
        )}

        {!loading && tab === '유저 목록' && (
          <div>
            <p className="ad-muted">총 {users.length}명</p>
            <div className="panel ad-table-wrap">
              <table style={{ width: '100%', minWidth: 700, borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    {['ID', '이메일', '닉네임', '일기', '크레딧', '관리자', '가입일', '크레딧 지급'].map((h) => (
                      <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>{u.id}</td>
                      <td style={{ padding: '10px 12px' }}>{u.email}</td>
                      <td style={{ padding: '10px 12px' }}>{u.username}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'center' }}>{u.diary_count}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'center', color: 'var(--primary)', fontWeight: 600 }}>{u.credits}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                        {u.is_admin ? <span className="ad-admin">관리자</span> : '-'}
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>
                        {u.created_at ? new Date(u.created_at).toLocaleDateString('ko-KR') : '-'}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input
                            type="number"
                            min={1}
                            placeholder="개수"
                            value={grantInputs[u.id] || ''}
                            onChange={(e) => setGrantInputs((prev) => ({ ...prev, [u.id]: e.target.value }))}
                            className="ad-grant-input"
                          />
                          <button onClick={() => handleGrantCredits(u.id)} className="btn-ink ad-grant">
                            지급
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && tab === 'AI 사용량' && aiUsage && (
          <div className="panel ad-usage-panel">
            <p className="ad-muted">
              {aiUsage.year}년 {aiUsage.month}월 기준
            </p>
            <UsageBar label="맞춤 솔루션" value={aiUsage.usage.solution} max={maxUsage} />
            <UsageBar label="연애 상담" value={aiUsage.usage.consult} max={maxUsage} />
            <UsageBar label="월간 리포트" value={aiUsage.usage.monthly_report} max={maxUsage} />
            <div className="ad-usage-total">
              <span>이번 달 총 AI 사용</span>
              <span>
                {aiUsage.usage.solution + aiUsage.usage.consult + aiUsage.usage.monthly_report}회
              </span>
            </div>
          </div>
        )}

        {!loading && tab === '결제 내역' && (
          <div>
            <p className="ad-muted">최근 {payments.length}건</p>
            {payments.length === 0 ? (
              <p className="ad-muted">결제 내역이 없어요</p>
            ) : (
              <div className="panel ad-table-wrap">
                <table style={{ width: '100%', minWidth: 580, borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                      {['ID', '이메일', '닉네임', '금액', '크레딧', '상태', '일시'].map((h) => (
                        <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>{p.id}</td>
                        <td style={{ padding: '10px 12px' }}>{p.user_email}</td>
                        <td style={{ padding: '10px 12px' }}>{p.username}</td>
                        <td style={{ padding: '10px 12px' }}>{p.amount?.toLocaleString()}원</td>
                        <td style={{ padding: '10px 12px', textAlign: 'center', color: 'var(--primary)', fontWeight: 600 }}>+{p.credits}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <span className={`ad-status ${p.status === 'paid' ? 'paid' : 'test'}`}>
                            {p.status === 'paid' ? '결제완료' : '테스트'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>
                          {p.created_at ? new Date(p.created_at).toLocaleString('ko-KR') : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
    </div>
  );
}
