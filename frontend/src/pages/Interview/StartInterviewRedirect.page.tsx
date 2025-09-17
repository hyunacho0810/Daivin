/**
 * ROLE
 * - /interview/start 라우트에 매핑되는 진입점 페이지.
 * - 서버에 세션을 생성한 뒤, /interview/:sessionId로 즉시 리다이렉트한다.
 * 
 * 별도 페이지로 뺀 이유
 * - 주소창에서 직접 접근해도 동작 (딥링크)
 * - 생성 실패 처리(토스트/에러 페이지 이동) 등을 한 곳에서 담당
 */

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import http from "@/api/http";

async function createInterviewSession(): Promise<string> { // 문자열(세션ID)
    // TODO: 실제 API로 교체
    // const { data } = await http.post("/api/interview/sessions");
    // return data.id;

    // 임시 UUID
    return crypto.randomUUID();
}

// /interview/start 라우트에 붙여서 세션 생성 -> 실제 실행 URL로 보내는 용도
function StartInterviewRedirect() {
    const navigate = useNavigate(); // react-router-dom 훅

    useEffect(()=>{
        // 즉시 실행되는 비동기 익명함수
        (async () => {
            try {
                const id = await createInterviewSession();
                // id를 URL에 넣어 실제 면접 진행 페이지로 이동
                // replace: true => 뒤로가기 눌러도 /interview/start 로 돌아가지 않게 히스토리 덮어씀
                navigate(`/interview/${id}`, {replace: true}); 
            }
            catch (e) {
                // 실패 처리: 에러 페이지 or 토스트
                navigate(`/interview/setup/notice`, { replace: true });
            }
        })();
    }, [navigate]);

    return null; // 순수 리다이렉트 역할 (렌더X)
}

export default StartInterviewRedirect;