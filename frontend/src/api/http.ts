// http.ts
import axios from 'axios';
import type {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// ---------- Helpers ----------
function getAccess() {
  return sessionStorage.getItem('access_token');
}
function setAccess(tok?: string) {
  if (!tok) return;
  sessionStorage.setItem('access_token', tok);
  // 이후 요청에 자동 반영
  http.defaults.headers.common['Authorization'] = `Bearer ${tok}`;
}
function clearAuthAndReload() {
  try {
    sessionStorage.removeItem('access_token');
  } finally {
    // 필요시 router로 변경 가능: router.replace('/login')
    window.location.reload();
  }
}

// ---------- Axios Instances ----------
export const http = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

// refresh 전용 클라이언트(인터셉터 재귀 방지)
const refreshClient = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

// ---------- Request: attach Authorization ----------
http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccess();
  if (token) {
    config.headers = config.headers || {};
    (config.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// ---------- Response: 401 handler with concurrent queuing ----------
type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let isRefreshing = false;
let refreshPromise: Promise<AxiosResponse<any>> | null = null;

// 동시요청 큐 (리프레시 완료 후 재시도)
type Subscriber = (token: string) => void;
let subscribers: Subscriber[] = [];

function subscribeToken(cb: Subscriber) {
  subscribers.push(cb);
}
function notifySubscribers(token: string) {
  subscribers.forEach((cb) => cb(token));
  subscribers = [];
}

// 401 처리 인터셉터
http.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const response = error.response;
    const original = error.config as RetriableConfig;

    // 401이 아니면 그대로 반환
    if (!response || response.status !== 401) {
      return Promise.reject(error);
    }

    // 리프레시 자체가 401/실패면 즉시 로그아웃
    if (original?.url?.includes('/auth/refresh')) {
      clearAuthAndReload();
      return Promise.reject(error);
    }

    // 이미 한 번 재시도한 요청은 더 시도하지 않음
    if (original?._retry) {
      clearAuthAndReload();
      return Promise.reject(error);
    }

    // ---- 동시 요청 큐잉 시작 ----
    // 최초 1회만 /auth/refresh 수행
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = refreshClient.post('/auth/refresh');
      // refreshPromise 종료 시 상태 정리
      refreshPromise.finally(() => {
        isRefreshing = false;
      });
    }

    try {
      // 모든 동시 요청이 같은 refreshPromise를 공유
      const r = await refreshPromise!;
      const newToken = (r.data as any)?.access as string | undefined;
      if (!newToken) {
        throw new Error('No access token in refresh response');
      }

      // 토큰 저장 및 대기중인 요청들에 전달
      setAccess(newToken);
      notifySubscribers(newToken);

      // 현재 요청 재시도
      original._retry = true;
      original.headers = original.headers || {};
      (original.headers as Record<string, string>)['Authorization'] = `Bearer ${newToken}`;
      return http.request(original);
    } catch (e) {
      // 리프레시 실패: 큐 비우고 전체 클린업
      notifySubscribers(''); // 토큰 없음 알림 (효과는 없지만 큐 청소 목적)
      clearAuthAndReload();
      return Promise.reject(e);
    }

    // (구독형 재시도 버전으로 쓰고 싶다면 아래처럼도 가능)
    // return new Promise((resolve, reject) => {
    //   subscribeToken((tok) => {
    //     if (!tok) return reject(error);
    //     original._retry = true;
    //     original.headers = original.headers || {};
    //     (original.headers as Record<string, string>)['Authorization'] = `Bearer ${tok}`;
    //     http.request(original).then(resolve).catch(reject);
    //   });
    // });
  }
);

// ---------- API Functions ----------
export interface UserStatistics {
  submissionCount: number;
  interviewCount: number;
  averageScore: number;
}

export const getUserStatistics = async (): Promise<UserStatistics> => {
  const response = await http.get('/api/me/statistics');
  return response.data;
};

export default http;
