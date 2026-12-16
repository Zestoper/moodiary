// 백엔드 services/quota.py FREE_LIMITS의 기능 이름
export const QUOTA_LABELS = {
  solution: '맞춤 솔루션',
  consult: '연애 상담',
  monthly_report: '월간 리포트',
};

// 쿼터 API가 실패해도 보여줄 기본 한도
export const FREE_LIMITS = { solution: 3, consult: 5, monthly_report: 1 };
