import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/atoms/ui/Button';
import serviceLogo from '../../components/atoms/Icon/service_logo.png';
import profileIcon from '../../components/atoms/Icon/profile.png';
import alarmIcon from '../../components/atoms/Icon/alarm.png';
import UnreadDot from '../atoms/Icon/UnreadDot';
import NotificationDropdown from './NotificationDropdown';
import { startNotificationStream } from '../features/notifications/sse';

export default function Header() {
  const { user } = useAuth();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  useEffect(() => {
    if (!user?.name) return;

    // Comment out SSE for now since API is not ready
    // const abort = startNotificationStream(() => {
    //   setHasUnreadNotifications(true);
    // });
    // return abort;

    // For testing, show unread dot
    setHasUnreadNotifications(true);
  }, [user?.name]);

  const handleNotificationClick = () => {
    setIsNotificationOpen(!isNotificationOpen);
    if (!isNotificationOpen) {
      setHasUnreadNotifications(false);
    }
  };

  return (
    <div
      style={{
        height: 56,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        borderBottom: '1px solid #eee',
      }}
    >
      <Link
        to="/"
        style={{
          textDecoration: 'none',
          color: '#222',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <img
          src={serviceLogo}
          alt="Daivin"
          style={{ height: 32, marginRight: 8 }}
        />
      </Link>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        {user?.name ? (
          <>
            <span className="typo-body cursor-default">Hello, {user.name}</span>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <img
                src={alarmIcon}
                alt="Notifications"
                style={{
                  width: 20,
                  height: 24,
                  cursor: 'pointer',
                  objectFit: 'contain',
                  objectPosition: 'center'
                }}
                onClick={handleNotificationClick}
              />
              <UnreadDot visible={hasUnreadNotifications} />
              <NotificationDropdown
                isOpen={isNotificationOpen}
                onClose={() => setIsNotificationOpen(false)}
              />
            </div>
            <Link
              to="/mypage"
              style={{ display: 'flex', alignItems: 'center' }}
            >
              <img
                src={profileIcon}
                alt="Profile"
                style={{ width: 24, height: 24 }}
              />
            </Link>
            <Link to="/logout">
              <Button variant="outline" size="sm">
                로그아웃
              </Button>
            </Link>
          </>
        ) : null}
      </div>
    </div>
  );
}
