import { useState, useEffect, useContext } from 'react';
import { getPackages, verifyPayment, getPaymentHistory, getQuota } from '../api/payment';
import { FREE_LIMITS, QUOTA_LABELS } from '../constants/quota';
import { Sparkles } from 'lucide-react';
import './PaymentPage.css';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';



export default function PaymentPage() {
  const { user, refreshUser } = useContext(AuthContext);
  const { addToast } = useToast();

  const [packages, setPackages] = useState([]);
  const [history, setHistory] = useState([]);
  const [paying, setPaying] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quota, setQuota] = useState(null);

  useEffect(() => {

    if (!window.IMP) {
      const script = document.createElement('script');
      script.src = 'https://cdn.iamport.kr/v1/iamport.js';
      document.head.appendChild(script);
    }

    Promise.all([getPackages(), getPaymentHistory()])
      .then(([pkgData, histData]) => {
        setPackages(pkgData.packages || []);
        setHistory(histData.payments || []);
      })
      .catch(() => addToast('데이터를 불러오지 못했어요', 'error'))
      .finally(() => setLoading(false));
    loadQuota();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 이번 달 무료 사용량 (실패하면 한도만 보여준다)
  const loadQuota = () => getQuota().then(setQuota).catch(() => setQuota(null));

  const handlePurchase = async (pkg) => {
    setPaying(pkg.id);
    try {

      const merchant_uid = `moodiary_${Date.now()}`;

      const imp_key = process.env.REACT_APP_PORTONE_IMP_KEY;
      if (!imp_key || imp_key === 'your_imp_key_here') {

        const result = await verifyPayment(`test_${Date.now()}`, merchant_uid, pkg.id);
        if (result.success) {
          await refreshUser();
          addToast(`${pkg.credits} 크레딧이 충전됐어요! (테스트 모드)`, 'success');
          const histData = await getPaymentHistory();
          setHistory(histData.payments || []);
        }
        return;
      }

      if (!window.IMP) {
        addToast('결제 모듈 로딩 중이에요. 잠시 후 다시 시도해주세요.', 'error');
        return;
      }
      window.IMP.init(imp_key);

      await new Promise((resolve, reject) => {
        window.IMP.request_pay(
          {
            pg: 'html5_inicis',
            pay_method: 'card',
            merchant_uid,
            name: `Moodiary ${pkg.label}`,
            amount: pkg.amount,
            buyer_email: user?.email || '',
            buyer_name: user?.username || '',
          },
          async (rsp) => {
            if (rsp.success) {
              try {
                const result = await verifyPayment(rsp.imp_uid, merchant_uid, pkg.id);
                if (result.success) {
                  await refreshUser();
                  addToast(`${pkg.credits} 크레딧이 충전됐어요!`, 'success');
                  const histData = await getPaymentHistory();
                  setHistory(histData.payments || []);
                }
                resolve();
              } catch (e) {
                addToast('결제 검증에 실패했어요. 고객센터에 문의해주세요.', 'error');
                reject(e);
              }
            } else {
              if (rsp.error_msg !== '사용자가 결제를 취소하셨습니다') {
                addToast(rsp.error_msg || '결제에 실패했어요', 'error');
              }
              resolve();
            }
          }
        );
      });
    } catch (e) {
      addToast('결제 중 오류가 발생했어요', 'error');
    } finally {
      setPaying(null);
    }
  };

  const quotaRows = Object.keys(QUOTA_LABELS).map((f) => {
    const q = quota?.find((x) => x.feature === f);
    return { feature: f, label: QUOTA_LABELS[f], limit: q?.limit ?? FREE_LIMITS[f], used: q ? q.used : null };
  });

  return (
    <div className="page-body mobile-pad pay-page">
      <h1 className="pay-title">크레딧</h1>
      <p className="pay-sub">크레딧 1개로 AI 기능 1회를 더 쓸 수 있어요</p>

      <div className="pay-top">
        <section className="pay-balance">
          <span><Sparkles size={16} /> 남은 크레딧</span>
          <b>{user?.credits ?? 0}</b>
          <p>무료 횟수를 다 쓰면 1회에 1크레딧씩 써요</p>
        </section>

        <section className="panel pay-quota">
          <h2 className="panel-title">매달 무료 횟수</h2>
          <ul>
            {quotaRows.map(({ feature, label, limit, used }) => (
              <li key={feature}>
                <div className="pay-quota-row">
                  <b>{label}</b>
                  <span>무료 월 {limit}회</span>
                  {used !== null && <em>이번 달 {used}회 사용</em>}
                </div>
                {used !== null && (
                  <div className="pay-meter"><i style={{ width: `${Math.min(100, (used / Math.max(limit, 1)) * 100)}%` }} /></div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <h2 className="pay-h2">충전하기</h2>
      {loading ? (
        <p className="pay-muted">불러오는 중...</p>
      ) : (
        <div className="pay-packages">
          {packages.map((pkg) => (
            <section key={pkg.id} className="panel pay-pkg">
              <b>{pkg.credits}<small> 크레딧</small></b>
              <span>{pkg.amount.toLocaleString()}원</span>
              <button className="btn-ink" onClick={() => handlePurchase(pkg)} disabled={paying !== null}>
                {paying === pkg.id ? '처리 중...' : '충전하기'}
              </button>
            </section>
          ))}
        </div>
      )}

      <h2 className="pay-h2">결제 내역</h2>
      {history.length === 0 ? (
        <p className="pay-muted">아직 결제 내역이 없어요</p>
      ) : (
        <ul className="panel pay-history">
          {history.map((p) => (
            <li key={p.id}>
              <div>
                <b>{p.credits} 크레딧</b>
                <span>{p.created_at ? new Date(p.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</span>
              </div>
              <div className="pay-history-right">
                <b>{p.amount.toLocaleString()}원</b>
                <em className={p.status === 'paid' ? 'paid' : 'test'}>{p.status === 'paid' ? '결제완료' : '테스트'}</em>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="pay-note">결제는 PortOne으로 처리해요</p>
    </div>
  );
}
