import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { PrivateRoute } from '@/auth/RouteGuards';

import Onboarding from '@/pages/Onboarding.page';
import AuthCallback from '@/pages/AuthCallback.page';
import MyPage from '@/pages/MyPage.page';
import Logout from '@/pages/Logout.page';
import MainPage from '@/pages/MainPage.page';
import FormPage from '@/pages/FormPage.page';
import OverallReportPage from '@/pages/OverallReport.page';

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

function RootRedirect() {
  const { user, initializing } = useAuth();
  if (initializing) return null;
  return <Navigate to={user ? '/main' : '/onboarding'} replace />;
}

function AppRouter() {
  const { user } = useAuth();
  return (
    <Routes>
      {/* 루트 접근 : 로그인 여부에 따라 분기 */}
      <Route path="/" element={<RootRedirect />} />

      {/* 공개 라우트: 로그인 안 해도 접근 가능 */}
      <Route
        path="/onboarding"
        element={user ? <Navigate to="/main" replace /> : <Onboarding />}
      />
      <Route
        path="/auth/callback"
        element={user ? <Navigate to="/main" replace /> : <AuthCallback />}
      />

      {/* 보호 라우트: 로그인 필요 */}
      {/* <Route element={<PrivateRoute />}> */}
        <Route path="/main" element={<MainPage />} />
        <Route path="/mypage" element={<MyPage />} />
        <Route path="/logout" element={<Logout />} />
        <Route path="/form/:companySlug" element={<FormPage />} />
        <Route path="/form/submission/:submissionId" element={<FormPage />} />
        <Route path="/report/:interviewId/overall-report" element={<OverallReportPage />} />


        {/* 인터뷰 관련 */}
        <Route path="/interview">
          <Route index element={<Navigate to="/interview/setup" replace />} />
          {/* 인터뷰 셋업 */}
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
          {/* 인터뷰 로딩 */}
          <Route path="loading" element={<InterviewLoadingPage />} />
          <Route path=":sessionId" element={<InterviewPage />} />
        </Route>
      {/* </Route> */}

      {/* 전역 fallback: 알 수 없는 경로는 루트로 (→ RootRedirect가 처리) */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRouter;
