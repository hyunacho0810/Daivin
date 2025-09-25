// src/pages/Interview/hooks/useInterview.ts
// 기본 React 라이브러리
import { useState, useEffect, useRef } from 'react';

// 서드파티 라이브러리
import { useNavigate } from 'react-router-dom';

// 유틸리티 및 스토어 임포트
import http from '@/api/http';
import { useInterviewSessionStore } from '@/stores/interviewSession.store';

// 오디오 처리 관련 객체 타입을 정의합니다.
type AudioProcessor = {
  audioContext: AudioContext;
  source: MediaStreamAudioSourceNode;
  processor: ScriptProcessorNode;
};

/**
 * 오디오 버퍼를 리샘플링하고 Base64로 인코딩하는 헬퍼 함수
 * @param inputData - 처리할 오디오 데이터
 * @param sourceSampleRate - 원본 샘플링 레이트
 * @returns Base64로 인코딩된 오디오 데이터 문자열
 */
function resampleAndEncodeAudio(
  inputData: Float32Array,
  sourceSampleRate: number,
): string {
  const targetSampleRate = 16000;
  const ratio = sourceSampleRate / targetSampleRate;
  const newLength = Math.round(inputData.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (
      let i = offsetBuffer;
      i < nextOffsetBuffer && i < inputData.length;
      i++
    ) {
      accum += inputData[i];
      count++;
    }
    result[offsetResult] = accum / count;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  const pcm16 = new Int16Array(result.length);
  for (let i = 0; i < result.length; i++) {
    pcm16[i] = Math.max(-32768, Math.min(32767, result[i] * 32767));
  }

  return btoa(
    String.fromCharCode.apply(
      null,
      new Uint8Array(pcm16.buffer) as unknown as number[],
    ),
  );
}

export function useInterview() {
  // React Router의 navigate 훅을 사용하여 페이지 이동을 처리합니다.
  const navigate = useNavigate();
  // 면접 세션 관련 상태를 전역 스토어에서 가져옵니다.
  const { sid, sessionID, wsUrl } = useInterviewSessionStore();

  // --- 상태 관리 ---
  // 총 경과 시간을 초 단위로 관리합니다.
  const [totalSeconds, setTotalSeconds] = useState(0);
  // 사용자 미디어 스트림(비디오, 오디오)을 저장합니다.
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  // 기본 질문 메시지입니다.
  const defaultQuestion = '면접관의 질문을 기다리고 있습니다...';
  // 현재 질문 내용을 관리합니다.
  const [currentQuestion, setCurrentQuestion] = useState(defaultQuestion);
  // 답변 시작/완료 버튼의 활성화 상태를 관리합니다.
  const [isButtonDisabled, setIsButtonDisabled] = useState(true);
  // 답변 시작/완료 버튼의 텍스트를 관리합니다.
  const [buttonText, setButtonText] = useState('답변 시작');
  // 녹음 중인지 여부를 나타냅니다.
  const [isRecording, setIsRecording] = useState(false);
  // 마지막 질문인지 여부를 나타냅니다.
  const [isLastQuestion, setIsLastQuestion] = useState(false);
  // 면접이 종료되었는지 여부를 나타냅니다.
  const [interviewFinished, setInterviewFinished] = useState(false);
  // 답변 시작 전 카운트다운을 관리합니다.
  const [countdown, setCountdown] = useState<number | null>(null);

  // --- Ref 관리 ---
  // WebSocket 객체를 참조합니다.
  const wsRef = useRef<WebSocket | null>(null);
  // MediaRecorder 객체를 참조합니다.
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  // 오디오 처리 관련 객체(AudioContext, ScriptProcessorNode 등)를 참조합니다.
  const audioProcessorRef = useRef<AudioProcessor | null>(null);
  // 녹음 중인지 여부를 실시간으로 참조합니다.
  const isRecordingRef = useRef(false);
  // 녹화된 미디어 데이터를 저장할 Blob 배열을 참조합니다.
  const chunksRef = useRef<Blob[]>([]);
  // 면접 종료 상태를 실시간으로 참조합니다.
  const interviewFinishedRef = useRef(interviewFinished);
  interviewFinishedRef.current = interviewFinished;
  // AudioContext 객체를 참조합니다.
  const audioContextRef = useRef<AudioContext | null>(null);
  // 재생할 오디오 버퍼 큐를 참조합니다.
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  // 오디오 재생 중인지 여부를 참조합니다.
  const isPlayingRef = useRef(false);
  // 다음 오디오 재생 시간을 참조합니다.
  const nextPlayTimeRef = useRef(0);

  // --- 로직 함수 ---

  // --- 로직 함수 ---

  // 녹화를 중지하고 관련 리소스를 해제하는 함수입니다.
  const stopRecording = () => {
    // WebSocket이 열려 있으면 PTT(Push-To-Talk) 중지 메시지를 보냅니다.
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'ptt_stop' }));
    }

    // MediaRecorder가 녹화 중이면 중지합니다.
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop(); // 'onstop' 이벤트 핸들러를 트리거합니다.
    }

    // 오디오 처리기가 활성화되어 있으면 연결을 해제하고 AudioContext를 닫습니다.
    if (audioProcessorRef.current) {
      audioProcessorRef.current.processor.disconnect();
      audioProcessorRef.current.source.disconnect();
      if (audioProcessorRef.current.audioContext.state !== 'closed') {
        audioProcessorRef.current.audioContext.close();
      }
      audioProcessorRef.current = null;
    }
    // 녹음 상태를 업데이트합니다.
    isRecordingRef.current = false;
    setIsRecording(false);
  };

  // 녹화를 시작하고 관련 리소스를 설정하는 함수입니다.
  const startRecording = () => {
    // 미디어 스트림이 없으면 에러를 기록하고 함수를 종료합니다.
    if (!mediaStream) {
      console.error('미디어 스트림을 사용할 수 없습니다.');
      return;
    }
    // 녹음 상태를 업데이트하고 버튼 텍스트를 변경합니다.
    isRecordingRef.current = true;
    setIsRecording(true);
    setButtonText('답변 완료');
    // WebSocket을 통해 PTT(Push-To-Talk) 시작 메시지를 보냅니다.
    wsRef.current?.send(JSON.stringify({ type: 'ptt_start' }));

    // 녹화된 데이터 청크를 저장할 배열을 초기화합니다.
    chunksRef.current = [];

    // MediaRecorder를 설정하고 미디어 스트림과 MIME 타입을 지정합니다.
    mediaRecorderRef.current = new MediaRecorder(mediaStream, {
      mimeType: 'video/webm',
    });

    // 데이터 사용 가능 시 호출되는 이벤트 핸들러입니다.
    mediaRecorderRef.current.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    // 녹화 중지 시 호출되는 이벤트 핸들러입니다.
    mediaRecorderRef.current.onstop = async () => {
      // 녹화된 청크들을 Blob으로 합칩니다.
      const videoBlob = new Blob(chunksRef.current, { type: 'video/webm' });

      // 녹화된 데이터가 없으면 에러를 기록합니다.
      if (videoBlob.size === 0) {
        console.error('녹화된 데이터가 없어 파일을 제출할 수 없습니다.');
      }

      // FormData를 생성하여 질문 텍스트와 비디오 Blob을 추가합니다.
      const formData = new FormData();
      formData.append('question_text', currentQuestion);
      formData.append('video', videoBlob, 'answer.webm');

      try {
        // 서버에 답변을 제출합니다.
        await http.post(`/v1/interviews/${sid}/answers`, formData);

        // 마지막 질문인지 확인하고 UI 상태를 업데이트합니다.
        if (isLastQuestion) {
          setButtonText('면접 종료');
          setIsButtonDisabled(false);
          setCurrentQuestion(defaultQuestion);
          setInterviewFinished(true);
        } else {
          setButtonText('답변 시작');
          setIsButtonDisabled(true);
          setCurrentQuestion(defaultQuestion);
          setIsLastQuestion(false);
        }
      } catch (error) {
        // 답변 제출 실패 시 에러를 기록하고 UI 상태를 초기화합니다.
        console.error('답변 제출 실패:', error);
        setButtonText('답변 시작');
        setIsButtonDisabled(true);
        setCurrentQuestion(defaultQuestion);
        setIsLastQuestion(false);
      }
    };

    // MediaRecorder 녹화를 시작합니다.
    mediaRecorderRef.current.start();

    // 오디오 처리를 위한 AudioContext와 관련 노드를 설정합니다.
    const audioContext = new AudioContext({ sampleRate: 48000 });
    const source = audioContext.createMediaStreamSource(mediaStream);
    const processor = audioContext.createScriptProcessor(4096, 1, 1);

    // 오디오 노드를 연결합니다.
    source.connect(processor);
    processor.connect(audioContext.destination);

    // 오디오 프로세스 이벤트 핸들러입니다.
    processor.onaudioprocess = (e) => {
      // 입력 오디오 데이터를 가져와 리샘플링 및 Base64 인코딩합니다.
      const inputData = e.inputBuffer.getChannelData(0);
      const base64 = resampleAndEncodeAudio(inputData, audioContext.sampleRate);
      // WebSocket이 열려 있으면 오디오 청크를 보냅니다.
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current?.send(JSON.stringify({ type: 'audio_chunk', base64 }));
      }
    };
    // 오디오 처리기 참조를 저장합니다.
    audioProcessorRef.current = { audioContext, source, processor };
  };

  // 답변 시작/완료 버튼 클릭을 처리하는 함수입니다.
  const handleAnswer = () => {
    setCountdown(null);
    if (!isRecording) {
      startRecording();
    } else {
      stopRecording();
    }
  };

  // 면접을 종료하고 분석을 요청한 후 지정된 경로로 이동하는 함수입니다.
  const endInterviewAndAnalyze = async (navigateTo: string) => {
    // 미디어 스트림의 모든 트랙을 중지합니다.
    mediaStream?.getTracks().forEach((track) => track.stop());

    // WebSocket이 열려 있으면 종료 메시지를 보냅니다.
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'bye' }));
    }

    // sid가 존재하면 면접 분석을 요청합니다.
    if (sid) {
      try {
        await http.post(`/v1/interviews/${sid}/analyze`);
      } catch (error) {
        console.error('면접 분석 요청 실패:', error);
      }
    }

    // WebSocket 연결을 닫습니다.
    wsRef.current?.close();
    // 지정된 경로로 이동합니다.
    navigate(navigateTo);
  };

  // 면접 종료 확인 및 처리를 위한 함수입니다.
  const handleExitInterview = () => {
    if (window.confirm('면접을 종료하시겠습니까?')) {
      endInterviewAndAnalyze('/main');
    }
  };

  // --- useEffects ---

  // --- useEffects ---

  // 웹소켓 및 오디오 스트리밍 처리
  useEffect(() => {
    // 웹소켓 연결 정보가 없으면 에러를 기록하고 함수를 종료합니다.
    if (!wsUrl || !sid || !sessionID) {
      console.error('웹소켓 연결 정보가 없습니다.');
      return;
    }

    // AudioContext를 초기화하는 함수입니다.
    const initializeAudioContext = () => {
      if (!audioContextRef.current) {
        const context = new (window.AudioContext ||
          (window as any).webkitAudioContext)({ sampleRate: 24000 });
        audioContextRef.current = context;
        nextPlayTimeRef.current = context.currentTime;
      }
    };

    // 오디오 재생을 스케줄링하는 함수입니다.
    const schedulePlayback = () => {
      // 이미 재생 중이거나, 재생할 오디오가 없거나, AudioContext가 없으면 함수를 종료합니다.
      if (
        isPlayingRef.current ||
        audioQueueRef.current.length === 0 ||
        !audioContextRef.current
      ) {
        return;
      }

      isPlayingRef.current = true;
      const audioContext = audioContextRef.current;
      const now = audioContext.currentTime;

      // 현재 시간보다 다음 재생 시간이 빠르면 현재 시간으로 설정합니다.
      if (nextPlayTimeRef.current < now) {
        nextPlayTimeRef.current = now;
      }

      // 오디오 소스를 생성하고 버퍼를 설정합니다.
      const source = audioContext.createBufferSource();
      const buffer = audioQueueRef.current.shift()!;
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.start(nextPlayTimeRef.current);
      nextPlayTimeRef.current += buffer.duration;

      // 오디오 재생이 끝나면 다음 재생을 스케줄링합니다.
      source.onended = () => {
        isPlayingRef.current = false;
        schedulePlayback();
      };
    };

    // 오디오 청크를 처리하는 함수입니다.
    const processAudioChunk = (base64: string) => {
      initializeAudioContext();
      const audioContext = audioContextRef.current!;

      // Base64 데이터를 디코딩하여 오디오 버퍼로 변환합니다.
      const binaryString = window.atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const pcmData = new Int16Array(bytes.buffer);
      const frameCount = pcmData.length;
      const audioBuffer = audioContext.createBuffer(1, frameCount, 24000);
      const channelData = audioBuffer.getChannelData(0);

      for (let i = 0; i < frameCount; i++) {
        channelData[i] = pcmData[i] / 32768.0;
      }

      // 오디오 버퍼를 큐에 추가하고 재생을 스케줄링합니다.
      audioQueueRef.current.push(audioBuffer);
      schedulePlayback();
    };

    // WebSocket 연결을 설정합니다.
    const websocketUrl = `${import.meta.env.VITE_WS_URL}${wsUrl}`;
    const ws = new WebSocket(websocketUrl);
    wsRef.current = ws;

    // WebSocket 이벤트 핸들러를 설정합니다.
    ws.onopen = () => console.log('웹소켓 연결 성공');
    ws.onerror = (error) => console.error('웹소켓 에러:', error);
    ws.onclose = () => console.log('웹소켓 연결 종료');

    // WebSocket 메시지 수신 시 호출되는 핸들러입니다.
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log(message);

        switch (message.type) {
          // 모델의 턴이 완료되었을 때 버튼을 활성화하고 카운트다운을 시작합니다.
          case 'model_turn_complete':
            if (!interviewFinishedRef.current) {
              setIsButtonDisabled(false);
              setCountdown(5);
            }
            break;
          // 스크립트 메시지를 받아 현재 질문을 업데이트합니다.
          case 'transcript':
            setCurrentQuestion((prev) =>
              prev === defaultQuestion
                ? message.text
                : prev + ' ' + message.text,
            );
            break;
          // 오디오 청크 메시지를 받아 오디오를 처리합니다.
          case 'audio_chunk':
            if (message.base64 && !isRecordingRef.current) {
              processAudioChunk(message.base64);
            }
            break;
          // 출력 텍스트 메시지를 받아 현재 질문을 업데이트하고 마지막 질문 여부를 확인합니다.
          case 'output_text':
            if (message.text.includes('마무리')) {
              setIsLastQuestion(true);
            }
            setCurrentQuestion(message.text);
            break;
        }
      } catch (error) {
        console.error('메시지 처리 중 오류 발생:', error);
      }
    };

    // 컴포넌트 언마운트 시 WebSocket 연결 및 AudioContext를 정리합니다.
    return () => {
      ws.close();
      if (audioContextRef.current?.state !== 'closed') {
        audioContextRef.current?.close();
      }
      if (audioProcessorRef.current) {
        audioProcessorRef.current.processor.disconnect();
        audioProcessorRef.current.source.disconnect();
        if (audioProcessorRef.current.audioContext.state !== 'closed') {
          audioProcessorRef.current.audioContext.close();
        }
      }
    };
  }, [sid, sessionID, wsUrl, navigate, defaultQuestion]);

  // 전체 면접 시간 타이머
  useEffect(() => {
    const timer = setInterval(() => {
      setTotalSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 카메라 및 마이크 설정
  useEffect(() => {
    let stream: MediaStream | null = null;
    const setupCamera = async () => {
      try {
        // 사용자 미디어 장치(비디오, 오디오)에 접근을 요청합니다.
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setMediaStream(stream);
      } catch (error) {
        console.error('카메라 접근 실패:', error);
      }
    };
    setupCamera();
    // 컴포넌트 언마운트 시 미디어 스트림 트랙을 중지합니다.
    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // 답변 시작 버튼 자동 클릭을 위한 카운트다운
  useEffect(() => {
    // 카운트다운이 없거나 녹음 중이면 함수를 종료합니다.
    if (countdown === null || isRecording) {
      return;
    }

    // 카운트다운이 0 이하면 답변을 처리하고 카운트다운을 초기화합니다.
    if (countdown <= 0) {
      handleAnswer();
      setCountdown(null);
      return;
    }

    // 1초마다 카운트다운을 감소시키는 타이머를 설정합니다.
    const timer = setTimeout(() => {
      setCountdown((c) => (c ? c - 1 : null));
    }, 1000);

    // 컴포넌트 언마운트 시 타이머를 정리합니다.
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, isRecording]);

  return {
    // 총 경과 시간
    totalSeconds,
    // 미디어 스트림
    mediaStream,
    // 현재 질문
    currentQuestion,
    // 버튼 비활성화 여부
    isButtonDisabled,
    // 버튼 텍스트
    buttonText,
    // 녹음 중 여부
    isRecording,
    // 면접 종료 여부
    interviewFinished,
    // 카운트다운 값
    countdown,
    // 답변 처리 함수
    handleAnswer,
    // 면접 종료 처리 함수
    handleExitInterview,
    // 면접 종료 및 분석 함수
    endInterviewAndAnalyze,
  };
}
