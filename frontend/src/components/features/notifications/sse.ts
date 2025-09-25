type StreamMessage = {
  interviewId: number;
  interviewTitle: string;
  status: "COMPLETED" | string;
  submittedAt: string; // 전송 시각
  type?: "INTERVIEW_EVALUATION_COMPLETED";
};

// 스트림 시작 (중복 연결 방지용으로 반환: abort 함수)
export function startNotificationStream(onMsg: (m: StreamMessage) => void) {
  const controller = new AbortController();
  const token = sessionStorage.getItem("access_token") ?? "";

  (async () => {
    const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/sse/stream`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/json",
      },
      signal: controller.signal,
    });

    if (!res.ok || !res.body) throw new Error("SSE stream failed");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // 서버가 JSON을 줄바꿈 기준으로 보내준다고 가정: 한 줄 = 한 이벤트
      let idx;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line) continue;

        try {
          // 서버 포맷: { code:200, body:{ ...이벤트... } }
          const parsed = JSON.parse(line);
          const msg = parsed.body ?? parsed;

          const notification = {
            interviewId: msg.interviewId,
            interviewTitle: msg.interviewTitle,
            status: msg.status,
            submittedAt: msg.submittedAt,
            type: msg.type ?? "INTERVIEW_EVALUATION_COMPLETED",
          };

          console.log('SSE Notification received:', notification);
          onMsg(notification);
        } catch {
          // 청크가 완전하지 않으면 다음 라인과 합쳐질 때까지 대기
        }
      }
    }
  })().catch(() => {
    // 필요 시 재연결 로직(백오프) 추가
  });

  return () => controller.abort();
}
