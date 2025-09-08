const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function Home() {
  const onLogin = () => {
    window.location.href = `${API_BASE}/oauth2/authorization/google`;
  };
  return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center'}}>
      <button onClick={onLogin} style={{padding:'12px 20px',fontSize:16}}>구글 로그인하기</button>
    </div>
  );
}
