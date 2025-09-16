import { BrowserRouter } from "react-router-dom";
import NavBar from "./components/organisms/NavBar";
import { AuthProvider } from "./auth/AuthContext";
import AppRouter from "./routes/AppRouter";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <AppRouter />
      </BrowserRouter>
    </AuthProvider>
  );
}