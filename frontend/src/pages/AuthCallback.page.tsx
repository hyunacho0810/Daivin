import { useEffect } from 'react';
import http from '../api/http';
import { useAuth } from '../auth/AuthContext';

function AuthCallback() {
  const { setUser } = useAuth();
  useEffect(() => {
    const hash = window.location.hash.substring(1); // access=...
    const params = new URLSearchParams(hash);
    const access = params.get('access');
    console.log('AuthCallback - hash:', hash);
    console.log('AuthCallback - access token:', access);

    if (access) {
      sessionStorage.setItem('access_token', access);
      console.log('AuthCallback - calling /api/me...');
      http
        .get('/api/me')
        .then((r) => {
          console.log('AuthCallback - /api/me response:', r.data);
          setUser({
            name: (r.data?.name as string) || undefined,
            email: (r.data?.email as string) || undefined,
            picture: (r.data?.picture as string) || undefined,
          });
        })
        .catch((error) => {
          console.error('AuthCallback - /api/me error:', error);
        })
        .finally(() => {
          window.history.replaceState({}, '', '/');
        });
    } else {
      console.log('AuthCallback - no access token, redirecting to home');
      window.location.replace('/');
    }
  }, [setUser]);
  return <div>로그인 처리 중...</div>;
}

export default AuthCallback;
