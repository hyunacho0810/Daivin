import {
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import http from '@/api/http'; // /api/me 호출용

export type User = {
  name?: string;
  email?: string;
  picture?: string;
};

type AuthContextType = {
  user: User | null;
  setUser: (u: User | null) => void;
  updateUser: (updates: Partial<User>) => void;
  initializing: boolean; // "로그인 상태 복구중인지" 여부 (true면 판단 보류)
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * 앱 전체를 감싸면서 로그인 상태를 공급하는 Provider
 * - 마운트 시 sessionStorage에서 토큰을 읽고, 존재하면 /api/me로 사용자 정보를 복구
 * - 복구가 끝날 때까지 initializing=true로 유지되어, 라우트 가드가 리다이렉트를 보류하도록 함
 */
function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // initializing: "초기 복구(토큰검사 + /api/me)가 진행 중"임을 표시
  // true: 가드/리다이렉트 보류
  // false: user 값으로 판단
  const [initializing, setInitializing] = useState(true);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  useEffect(() => {
    // 1) 브라우저 저장소에서 엑세스 토큰 읽기
    const token = sessionStorage.getItem('access_token');

    // 2) 토큰이 없으면 복구할 것이 없으므로 바로 초기화 종료
    if (!token) {
      setInitializing(false);
      return;
    }

    // 3) 토큰이 있으면 내 정보 요청으로 user 복구 시도
    http
      .get('/api/me')
      .then((r) => {
        // API 응답에서 필요한 필드를 뽑아 user 상태에 저장
        setUser({
          name: (r.data?.name as string) || undefined,
          email: (r.data?.email as string) || undefined,
          picture: (r.data?.picture as string) || undefined,
        });
      })
      .catch(() => {
        // 토큰이 만료/무효이거나 API 실패 시
        // 저장된 토큰 제거
        // user를 null로 설정
        sessionStorage.removeItem('access_token');
        setUser(null);
      })
      .finally(() => {
        setInitializing(false);
      });
  }, []);

  const value = useMemo(
    () => ({ user, setUser, updateUser, initializing }),
    [user, updateUser, initializing],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { AuthProvider, useAuth };
