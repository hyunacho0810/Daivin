import { useState, useEffect, useRef } from 'react';
import { startNotificationStream } from '../features/notifications/sse';
import NotificationRow from '../molecules/NotificationRow';

interface Notification {
  interviewId: number;
  interviewTitle: string;
  status: 'COMPLETED';
  submittedAt: string;
}

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

// Mock data for testing (extended to test scrolling)
const mockNotifications: Notification[] = [
  {
    interviewId: 1,
    interviewTitle: "Frontend Developer Interview",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
  },
  {
    interviewId: 2,
    interviewTitle: "React Developer Assessment",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString() // 6 hours ago
  },
  {
    interviewId: 3,
    interviewTitle: "Senior Software Engineer",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() // 1 day ago
  },
  {
    interviewId: 4,
    interviewTitle: "Backend Developer Position",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() // 2 days ago
  },
  {
    interviewId: 5,
    interviewTitle: "Full Stack Developer Role",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() // 3 days ago
  },
  {
    interviewId: 6,
    interviewTitle: "UI/UX Designer Interview",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() // 4 days ago
  },
  {
    interviewId: 7,
    interviewTitle: "Product Manager Assessment",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() // 5 days ago
  },
  {
    interviewId: 8,
    interviewTitle: "Data Scientist Position",
    status: 'COMPLETED',
    submittedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() // 6 days ago
  }
];

export default function NotificationDropdown({ isOpen, onClose }: NotificationDropdownProps) {
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Comment out SSE for now since API is not ready
    // const abort = startNotificationStream((message) => {
    //   setNotifications(prev => [message, ...prev].slice(0, 10));
    // });
    // return abort;
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={dropdownRef}
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: 0,
        width: '320px',
        maxHeight: '400px',
        backgroundColor: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05)',
        zIndex: 1000,
        overflow: 'hidden',
      }}
    >
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid #f1f1f1',
        backgroundColor: '#fafafa',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h3 style={{
          margin: 0,
          fontSize: '16px',
          fontWeight: 600,
          color: '#333'
        }}>
          알림
        </h3>
        {notifications.length > 0 && (
          <button
            style={{
              background: 'none',
              border: 'none',
              color: '#666',
              fontSize: '12px',
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
              transition: 'background-color 0.2s'
            }}
            onClick={() => setNotifications([])}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#e5e7eb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            모두 읽음
          </button>
        )}
      </div>

      <div style={{
        maxHeight: '320px',
        overflowY: 'auto'
      }}>
        {notifications.length === 0 ? (
          <div style={{
            padding: '32px 16px',
            textAlign: 'center',
            color: '#666',
            fontSize: '14px'
          }}>
            새로운 알림이 없습니다.
          </div>
        ) : (
          notifications.map((notification, index) => (
            <NotificationRow
              key={`${notification.interviewId}-${index}`}
              title={notification.interviewTitle}
              submittedAt={notification.submittedAt}
              onClick={() => {
                onClose();
              }}
            />
          ))
        )}
      </div>

    </div>
  );
}