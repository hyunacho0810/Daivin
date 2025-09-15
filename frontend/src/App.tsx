import { BrowserRouter, Routes, Route } from 'react-router-dom';
import NavBar from './components/NavBar';
import Onboarding from './pages/Onboarding';
import AuthCallback from './pages/AuthCallback';
import MyPage from './pages/MyPage';
import Logout from './pages/Logout';
import { AuthProvider } from './auth/AuthContext';

export default function App(){
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <Routes>
          <Route path="/" element={<Onboarding />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/mypage" element={<MyPage />} />
          <Route path="/logout" element={<Logout />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
