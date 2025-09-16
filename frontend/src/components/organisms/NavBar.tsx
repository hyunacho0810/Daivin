import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';

export default function NavBar() {
  const { user } = useAuth();
  return (
    <div style={{height:56,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 16px',borderBottom:'1px solid #eee'}}>
      <Link to="/" style={{textDecoration:'none',color:'#222',fontWeight:700}}>Daivin</Link>
      <div style={{display:'flex',gap:16,alignItems:'center'}}>
        {user?.name ? (
          <>
            <span>{user.name} 님 안녕하세요</span>
            <Link to="/mypage">마이페이지</Link>
            <Link to="/logout">로그아웃</Link>
          </>
        ) : null}
      </div>  
    </div>
  );
}
