import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/atoms/ui/Button';
import serviceLogo from '../../components/atoms/Icon/service_logo.png';
import profileIcon from '../../components/atoms/Icon/profile.png';
import alarmIcon from '../../components/atoms/Icon/alarm.png';

export default function Header() {
  const { user } = useAuth();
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
            <span className="typo-body cursor-default">{user.name}님 안녕하세요</span>
            <img
              src={alarmIcon}
              alt="알림"
              style={{ width: 20, height: 24, cursor: 'pointer' }}
            />
            <Link
              to="/mypage"
              style={{ display: 'flex', alignItems: 'center' }}
            >
              <img
                src={profileIcon}
                alt="프로필"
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
