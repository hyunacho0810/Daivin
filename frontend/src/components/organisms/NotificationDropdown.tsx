import { useState, useEffect, useRef } from 'react';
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

const mockNotifications: Notification[] = [
  { interviewId: 1, interviewTitle: 'Frontend Developer Interview', status: 'COMPLETED', submittedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
  { interviewId: 2, interviewTitle: 'React Developer Assessment', status: 'COMPLETED', submittedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString() },
  { interviewId: 3, interviewTitle: 'Senior Software Engineer', status: 'COMPLETED', submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
  { interviewId: 4, interviewTitle: 'Backend Developer Position', status: 'COMPLETED', submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
  { interviewId: 5, interviewTitle: 'Full Stack Developer Role', status: 'COMPLETED', submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
  { interviewId: 6, interviewTitle: 'UI/UX Designer Interview', status: 'COMPLETED', submittedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
];

export default function NotificationDropdown({ isOpen, onClose }: NotificationDropdownProps) {
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
              onClick={() => setNotifications([])}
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
                key={`${n.interviewId}-${i}`}
                title={n.interviewTitle}
                submittedAt={n.submittedAt}
                onClick={() => onClose()}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
