// src/routes/AppRouter.tsx
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { PrivateRoute } from '@/auth/RouteGuards';
import Header from '@/components/organisms/Header';

import Onboarding from '@/pages/Onboarding.page';
import AuthCallback from '@/pages/AuthCallback.page';
import MyPage from '@/pages/MyPage.page';
import Logout from '@/pages/Logout.page';
import MainPage from '@/pages/MainPage.page';
import FormPage from '@/pages/FormPage.page';
import ReportLayout from '@/layouts/Report.layout';

// 인터뷰 사전설정 (레이아웃 + 스텝)
import InterviewSetupLayout from '@/layouts/InterviewSetup.layout';
import CompanySelectPage from '@/pages/InterviewSetup/CompanySelect.page';
import TypeSelectPage from '@/pages/InterviewSetup/TypeSelect.page';
import DetailsPage from '@/pages/InterviewSetup/Details.page';
import EnvironmentCheckPage from '@/pages/InterviewSetup/EnvironmentCheck.page';
import NoticePage from '@/pages/InterviewSetup/Notice.page';

// 인터뷰 진행
import InterviewLoadingPage from '@/pages/Interview/InterviewLoading.page';
import InterviewPage from '@/pages/Interview/Interview.page';

// ----- 레이아웃 -----
function LayoutWithHeader() {
  return (
    <>
      <Header />
      <Outlet />
    </>
  );
}

function LayoutNoHeader() {
  return <Outlet />;
}

// ----- 루트 리다이렉트 -----
function RootRedirect() {
  const { user, initializing } = useAuth();
  if (initializing) return null;
  return <Navigate to={user ? '/main' : '/onboarding'} replace />;
}

export default function AppRouter() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* 루트 접근 : 로그인 여부에 따라 분기 */}
      <Route path="/" element={<RootRedirect />} />

      {/* 공개 라우트: 로그인 안 해도 접근 가능 (현재 헤더 보이게 유지) */}
      <Route element={<LayoutWithHeader />}>
        <Route
          path="/onboarding"
          element={user ? <Navigate to="/main" replace /> : <Onboarding />}
        />
        <Route
          path="/auth/callback"
          element={user ? <Navigate to="/main" replace /> : <AuthCallback />}
        />
      </Route>

      {/* 보호 라우트: 로그인 필요 */}
      <Route element={<PrivateRoute />}>
        {/* ===== 헤더 보이는 구역 ===== */}
        <Route element={<LayoutWithHeader />}>
          <Route path="/main" element={<MainPage />} />
          <Route path="/mypage" element={<MyPage />} />
          <Route path="/logout" element={<Logout />} />
          <Route path="/form/:companySlug" element={<FormPage />} />
          <Route path="/form/submission/:submissionId" element={<FormPage />} />
          <Route path="/report/:interviewId" element={<ReportLayout />} />

          {/* 인터뷰 - 셋업(전부 헤더 보임) */}
          <Route path="/interview">
            <Route index element={<Navigate to="/interview/setup" replace />} />
            <Route path="setup" element={<InterviewSetupLayout />}>
              <Route
                index
                element={<Navigate to="/interview/setup/company" replace />}
              />
              <Route path="company" element={<CompanySelectPage />} />
              <Route path="type" element={<TypeSelectPage />} />
              <Route path="details" element={<DetailsPage />} />
              <Route path="environment" element={<EnvironmentCheckPage />} />
              <Route path="notice" element={<NoticePage />} />
              <Route
                path="*"
                element={<Navigate to="/interview/setup/company" replace />}
              />
            </Route>
          </Route>
        </Route>

        {/* ===== 헤더 숨기는 구역 ===== */}
        {/* 인터뷰 로딩/진행만 헤더 OFF → /interview 아래에 중첩해야 함 */}
        <Route path="/interview" element={<LayoutNoHeader />}>
          <Route path="loading" element={<InterviewLoadingPage />} />
          <Route path=":sessionId" element={<InterviewPage />} />
        </Route>
      </Route>

      {/* 전역 fallback: 알 수 없는 경로는 루트로 (→ RootRedirect가 처리) */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
