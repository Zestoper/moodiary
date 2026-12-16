// 각 화면 맨 위 제목 줄: 제목 · 한 줄 설명 · 오른쪽 버튼 자리
export default function PageHeader({ title, sub, children }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="page-head-actions">{children}</div>}
    </header>
  );
}
