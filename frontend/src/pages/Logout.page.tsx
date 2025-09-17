import { useEffect } from 'react';
import http from '../api/http';
import { useAuth } from '../auth/AuthContext';

function Logout() {
  const { setUser } = useAuth();
  useEffect(() => {
    http.post('/auth/logout').finally(() => {
      sessionStorage.removeItem('access_token');
      setUser(null);
      window.location.replace('/');
    });
  }, [setUser]);
  return null;
}

export default Logout;
