interface NotificationRowProps {
  title: string;
  submittedAt: string;
  onClick?: () => void;
}

function getRelativeTime(submittedAt: string): string {
  const now = new Date();
  const submitted = new Date(submittedAt);
  const diffMs = now.getTime() - submitted.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffHours >= 24) {
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}일 전`;
  } else if (diffHours >= 1) {
    return `${diffHours}시간 전`;
  } else if (diffMinutes >= 1) {
    return `${diffMinutes}분 전`;
  } else {
    return '방금 전';
  }
}

export default function NotificationRow({ title, submittedAt, onClick }: NotificationRowProps) {
  const relativeTime = getRelativeTime(submittedAt);

  return (
    <div
      onClick={onClick}
      style={{
        padding: '12px 16px',
        borderBottom: '1px solid #f1f1f1',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = '#f8f9fa';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, marginRight: '12px' }}>
          <p style={{
            margin: 0,
            fontSize: '14px',
            color: '#333',
            lineHeight: '1.4'
          }}>
            <strong>{title}</strong>면접에 대한 레포드가 생성되었습니다
          </p>
        </div>
        <span style={{
          fontSize: '12px',
          color: '#666',
          whiteSpace: 'nowrap'
        }}>
          {relativeTime}
        </span>
      </div>
    </div>
  );
}