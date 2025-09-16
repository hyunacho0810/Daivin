import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "./AuthContext"

// 로그인한 사용자만 접근
const PrivateRoute = () => {
    const { user, initializing } = useAuth()

    // 아직 토큰 검증/복구 중이면 아무것도 렌더 X
    if (initializing) return null

    // user 있으면 통과, 없으면 온보딩으로
    return user ? <Outlet /> : <Navigate to="/onboarding" replace />
}

export { PrivateRoute }