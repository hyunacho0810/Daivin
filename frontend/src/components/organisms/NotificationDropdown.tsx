import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import NotificationRow from '../molecules/NotificationRow';
import { startNotificationStream } from '../features/notifications/sse';
import { notificationApi, type NotificationItem } from '../../utils/api';

type Notification = NotificationItem;
interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onNotificationUpdate?: () => void;
}


export default function NotificationDropdown({ isOpen, onClose, onNotificationUpdate }: NotificationDropdownProps) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await notificationApi.getNotifications();
      setNotifications(response.items || []);
    } catch (error) {
      console.error('Failed to load notifications:', error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);


  const handleDeleteNotification = useCallback(async (notificationId: number) => {
    try {
      await notificationApi.deleteNotification(notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      onNotificationUpdate?.();
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  }, [onNotificationUpdate]);

  const handleDeleteAllNotifications = useCallback(async () => {
    try {
      // 먼저 일괄 삭제 API 시도
      await notificationApi.deleteAllNotifications();
      setNotifications([]);
      onNotificationUpdate?.();
    } catch (error) {
      console.error('Failed to delete all notifications via bulk API:', error);

      // 일괄 삭제가 실패하면 개별 삭제로 fallback
      try {
        const deletePromises = notifications.map(notification =>
          notificationApi.deleteNotification(notification.id)
        );
        await Promise.all(deletePromises);
        setNotifications([]);
        onNotificationUpdate?.();
        console.log('Successfully deleted all notifications via individual API calls');
      } catch (fallbackError) {
        console.error('Failed to delete notifications even with fallback:', fallbackError);
        // 사용자에게 에러 알림 (선택사항)
        alert('알림 삭제에 실패했습니다. 다시 시도해주세요.');
      }
    }
  }, [notifications, onNotificationUpdate]);

  useEffect(() => {
    const abort = startNotificationStream((message) => {
      const newNotification: Notification = {
        id: Date.now(),
        eventType: 'INTERVIEW_EVALUATION_COMPLETED',
        interviewId: message.interviewId,
        interviewTitle: message.interviewTitle,
        status: 'COMPLETED',
        notifiedAt: message.submittedAt,
      };
      setNotifications(prev => [newNotification, ...prev]);
    });
    return abort;
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadNotifications();
    }
  }, [isOpen, loadNotifications]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    // 바깥 래퍼: overflow 숨기지 않기 (꼬리가 밖으로 나와야 함)
    <div
      className="
        absolute mt-2 right-[-36px] z-[1000]
        drop-shadow-[0_4px_6px_rgba(0,0,0,0.1)]
      "
    >
      {/* 패널 (꼬리 위치 기준이 되도록 relative) */}
      <div
        ref={dropdownRef}
        className="
          relative w-80 max-h-[400px]
          rounded-lg border border-neutral-200 bg-white
        "
      >
        {/* ▲ 꼬리: 외곽선(바깥 삼각형) */}
        <div
          aria-hidden
          className="
            pointer-events-none
            absolute -top-[11px] right-9   /* 👈 더 위로 올림: 11px */
            w-0 h-0
            border-l-[10px] border-l-transparent
            border-r-[10px] border-r-transparent
            border-b-[10px] border-b-neutral-200
          "
        />
        {/* ▲ 꼬리: 내부(흰색) */}
        <div
          aria-hidden
          className="
            pointer-events-none
            absolute -top-[10px] right-9   /* 👈 외곽보다 1px 낮춰서 테두리 두께 맞춤 */
            w-0 h-0
            border-l-[9px] border-l-transparent
            border-r-[9px] border-r-transparent
            border-b-[9px] border-b-white
          "
        />

        {/* 헤더 */}
        <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center justify-between rounded-t-lg">
          <h3 className="m-0 text-[16px] font-semibold text-neutral-800">알림</h3>
          {notifications.length > 0 && (
            <button
              type="button"
              className="text-xs text-neutral-600 px-2 py-1 rounded hover:bg-neutral-200/60 transition"
              onClick={handleDeleteAllNotifications}
            >
              모두 읽음
            </button>
          )}
        </div>

        {/* 리스트(여기에만 overflow) */}
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-neutral-600">
              새로운 알림이 없습니다.
            </div>
          ) : (
            notifications.map((n, i) => (
              <NotificationRow
                key={`${n.id}-${i}`}
                title={n.interviewTitle}
                submittedAt={n.notifiedAt}
                onClick={() => {
                  console.log(`알림 클릭: ${n.interviewTitle} (interviewId: ${n.interviewId}) -> /report/${n.interviewId}로 이동`);
                  navigate(`/report/${n.interviewId}`);
                  onClose();
                }}
                onDelete={() => handleDeleteNotification(n.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
