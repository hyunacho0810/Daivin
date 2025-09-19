import { BrowserRouter } from 'react-router-dom';
import Header from './components/organisms/Header';
import { AuthProvider } from './auth/AuthContext';
import AppRouter from './routes/AppRouter';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Header />
        <AppRouter />
      </BrowserRouter>
    </AuthProvider>
  );
}
