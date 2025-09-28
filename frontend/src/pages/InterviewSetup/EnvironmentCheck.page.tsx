import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Label,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/atoms/ui';
import { CheckCircle, AlertTriangle, Clock } from 'lucide-react';

// 상태 타입
type Status = 'ok' | 'pending' | 'error' | 'not-started';

// 권한 상태
type Perm = PermissionState | 'unknown';

// 긴 기기 이름 축약
const truncateDeviceName = (name: string, maxLength: number = 20) => {
  if (!name || name.length <= maxLength) return name;
  return name.slice(0, maxLength) + '...';
};

// 상태 표시 pill
function StatusPill({ status }: { status: Status }) {
  const map = {
    'not-started': {
      icon: <Clock className="h-4 w-4" />,
      text: '확인 전',
      cls: 'text-neutral-500 border-neutral-300',
    },
    pending: {
      icon: <Clock className="h-4 w-4" />,
      text: '연결 중',
      cls: 'text-yellow-700 border-yellow-300',
    },
    ok: {
      icon: <CheckCircle className="h-4 w-4" />,
      text: '연결 완료',
      cls: 'text-green-700 border-green-300',
    },
    error: {
      icon: <AlertTriangle className="h-4 w-4" />,
      text: '연결 오류',
      cls: 'text-red-700 border-red-300',
    },
  } as const;

  const { icon, text, cls } = map[status];
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs ${cls}`}
    >
      {icon}
      <span>{text}</span>
    </div>
  );
}

function EnvironmentCheckPage() {
  const navigate = useNavigate();

  // refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const currentStreamRef = useRef<MediaStream | null>(null);
  const micCleanupRef = useRef<(() => void) | null>(null);

  // 모달 상태
  const [showPermissionAlert, setShowPermissionAlert] = useState(false);

  // 장치 목록
  const [devices, setDevices] = useState<{
    cameras: MediaDeviceInfo[];
    microphones: MediaDeviceInfo[];
    speakers: MediaDeviceInfo[];
  }>({ cameras: [], microphones: [], speakers: [] });

  // 선택값
  const [selected, setSelected] = useState<{
    camera: string;
    microphone: string;
    speaker: string;
  }>({
    camera: '',
    microphone: '',
    speaker: '',
  });

  // 장치 상태
  const [status, setStatus] = useState<{
    camera: Status;
    microphone: Status;
    speaker: Status;
  }>({
    camera: 'not-started',
    microphone: 'not-started',
    speaker: 'not-started',
  });

  // 권한 상태(스피커 제외)
  const [perm, setPerm] = useState<{ camera: Perm; microphone: Perm }>({
    camera: 'unknown',
    microphone: 'unknown',
  });

  // 권한 조회/감시
  useEffect(() => {
    let camPerm: PermissionStatus | null = null;
    let micPerm: PermissionStatus | null = null;

    (async () => {
      if (!('permissions' in navigator)) return;
      try {
        camPerm = await navigator.permissions.query({
          name: 'camera' as PermissionName,
        });
        micPerm = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });

        setPerm({ camera: camPerm.state, microphone: micPerm.state });

        const onCam = () => setPerm((p) => ({ ...p, camera: camPerm!.state }));
        const onMic = () =>
          setPerm((p) => ({ ...p, microphone: micPerm!.state }));

        camPerm.addEventListener?.('change', onCam);
        micPerm.addEventListener?.('change', onMic);

        return () => {
          camPerm?.removeEventListener?.('change', onCam);
          micPerm?.removeEventListener?.('change', onMic);
        };
      } catch {
        // ignore
      }
    })();
  }, []);

  // 권한 거부 시 모달
  useEffect(() => {
    if (perm.camera === 'denied' || perm.microphone === 'denied') {
      setShowPermissionAlert(true);
    }
  }, [perm.camera, perm.microphone]);

  // 카메라 시작 (좌우반전된 미리보기)
  const startCamera = useCallback(async (deviceId: string) => {
    if (!deviceId) return;

    try {
      setStatus((s) => ({ ...s, camera: 'pending' }));

      // 기존 스트림 종료
      currentStreamRef.current?.getTracks().forEach((t) => t.stop());

      // 새 스트림 요청
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: { exact: deviceId },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      currentStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setStatus((s) => ({ ...s, camera: 'ok' }));
    } catch (e) {
      console.error('카메라 연결 실패:', e);
      setStatus((s) => ({ ...s, camera: 'error' }));
    }
  }, []);

  // 마이크 테스트(레벨 측정 유지)
  const testMic = useCallback(async (deviceId: string) => {
    if (!deviceId) return;

    micCleanupRef.current?.();

    try {
      setStatus((s) => ({ ...s, microphone: 'pending' }));
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId } },
        video: false,
      });

      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      let raf = 0;
      let hasSound = false;
      const startAt = performance.now();

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((s, v) => s + v, 0) / data.length;
        if (avg > 10) hasSound = true;

        if (performance.now() - startAt < 2000) {
          raf = requestAnimationFrame(tick);
        } else {
          cleanup();
          setStatus((s) => ({ ...s, microphone: hasSound ? 'ok' : 'error' }));
        }
      };

      const cleanup = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        micCleanupRef.current = null;
      };

      micCleanupRef.current = cleanup;
      raf = requestAnimationFrame(tick);
    } catch (error) {
      console.error('마이크 테스트 실패:', error);
      setStatus((s) => ({ ...s, microphone: 'error' }));
    }
  }, []);

  // 스피커 테스트
  const testSpeaker = useCallback(async (deviceId: string) => {
    if (!deviceId) return;

    try {
      setStatus((s) => ({ ...s, speaker: 'pending' }));

      const audioContext = new AudioContext();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.3);

      oscillator.onended = () => {
        audioContext.close();
        setStatus((s) => ({ ...s, speaker: 'ok' }));
      };
    } catch (error) {
      console.error('스피커 테스트 실패:', error);
      setStatus((s) => ({ ...s, speaker: 'error' }));
    }
  }, []);

  // 장치 나열 + 기본 선택 + 자동 테스트
  const enumerate = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cameras = list.filter((d) => d.kind === 'videoinput' && d.deviceId);
      const microphones = list.filter(
        (d) => d.kind === 'audioinput' && d.deviceId,
      );
      const speakers = list.filter(
        (d) => d.kind === 'audiooutput' && d.deviceId,
      );

      setDevices({ cameras, microphones, speakers });

      const newSelected = {
        camera: cameras[0]?.deviceId || '',
        microphone: microphones[0]?.deviceId || '',
        speaker: speakers[0]?.deviceId || '',
      };
      setSelected(newSelected);

      // 약간 딜레이 후 자동 테스트
      setTimeout(() => {
        if (newSelected.camera) startCamera(newSelected.camera);
        if (newSelected.microphone) testMic(newSelected.microphone);
        if (newSelected.speaker) testSpeaker(newSelected.speaker);
      }, 300);
    } catch (error) {
      console.error('장치 목록 조회 실패:', error);
    }
  }, [startCamera, testMic, testSpeaker]);

  // 접속과 동시에 권한 요청
  useEffect(() => {
    (async () => {
      try {
        // 1) 권한 먼저 요청 (카메라+마이크)
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        // 2) 곧바로 트랙 정지(카메라 LED 꺼짐)
        stream.getTracks().forEach((t) => t.stop());
        // 3) 장치 나열 및 자동 테스트
        await enumerate();
      } catch (e) {
        // 권한 거부 등 → 안내 모달 오픈
        setShowPermissionAlert(true);
      }
    })();
  }, [enumerate]);

  // 권한 재요청
  const requestPermissions = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setShowPermissionAlert(false);
      await enumerate();
    } catch (error) {
      console.error('권한 요청 실패:', error);
    }
  };

  // Select 변경 → 자동 테스트
  const handleChange = (
    type: 'camera' | 'microphone' | 'speaker',
    deviceId: string,
  ) => {
    setSelected((prev) => ({ ...prev, [type]: deviceId }));
    setTimeout(() => {
      if (!deviceId) return;
      if (type === 'camera') startCamera(deviceId);
      if (type === 'microphone') testMic(deviceId);
      if (type === 'speaker') testSpeaker(deviceId);
    }, 100);
  };

  // 초기화 + 장치 변경 감지 + 정리
  useEffect(() => {
    enumerate();
    const refresh = () => enumerate();
    navigator.mediaDevices.addEventListener?.('devicechange', refresh);

    return () => {
      navigator.mediaDevices.removeEventListener?.('devicechange', refresh);
      currentStreamRef.current?.getTracks().forEach((t) => t.stop());
      micCleanupRef.current?.();
    };
  }, [enumerate]);

  // 다음 단계
  const handleNext = () => {
    const allOk = Object.values(status).every((v) => v === 'ok');
    if (!allOk) {
      alert('모든 기기 연결을 확인해주세요.');
      return;
    }
    navigate('/interview/setup/notice');
  };

  const camEmpty = devices.cameras.length === 0;
  const micEmpty = devices.microphones.length === 0;
  const spkEmpty = devices.speakers.length === 0;

  return (
    <>
      <section className="h-full rounded-2xl bg-white shadow-md">
        <div className="flex h-full flex-col justify-between gap-8 px-6 sm:px-8 py-12 md:py-16 lg:py-20">
          {/* 타이틀 */}
          <h2 className="typo-h2 text-neutral-900 text-center">
            기기 연결 상태를 확인해주세요
          </h2>

          <div className="flex flex-col md:flex-row justify-center items-start gap-8">
            {/* 좌측: 카메라 미리보기 (좌우반전) */}
            <div className="w-full md:w-[560px]">
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover transform scale-x-[-1]" // ← 좌우반전
                />

                {/* 얼굴 가이드 */}
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white/80 shadow-sm" />

                {/* 상태 오버레이 */}
                {status.camera === 'pending' && (
                  <div className="absolute inset-0 bg-black/40 grid place-items-center text-white">
                    카메라 연결 중…
                  </div>
                )}
                {status.camera === 'error' && (
                  <div className="absolute inset-0 bg-black/70 grid place-items-center text-white text-center">
                    <div>
                      <AlertTriangle className="h-12 w-12 mx-auto mb-2" />
                      <p>카메라 연결 실패</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 우측: 장치 선택 */}
            <div className="flex w-full md:max-w-xl flex-col gap-8">
              {/* 카메라 */}
              <div className="grid grid-cols-[88px_1fr_auto] items-center gap-4">
                <Label>카메라</Label>
                <Select
                  value={selected.camera || undefined}
                  onValueChange={(id) => handleChange('camera', id)}
                  disabled={camEmpty}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        camEmpty
                          ? '사용 가능한 카메라가 없습니다'
                          : '카메라를 선택해주세요'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {devices.cameras.map((d) => (
                      <SelectItem key={d.deviceId} value={d.deviceId}>
                        {truncateDeviceName(
                          d.label || `카메라 ${d.deviceId.slice(0, 8)}`,
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <StatusPill status={status.camera} />
              </div>

              {/* 스피커 */}
              <div className="grid grid-cols-[88px_1fr_auto] items-center gap-4">
                <Label>스피커</Label>
                <Select
                  value={selected.speaker || undefined}
                  onValueChange={(id) => handleChange('speaker', id)}
                  disabled={spkEmpty}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        spkEmpty
                          ? '사용 가능한 스피커가 없습니다'
                          : '스피커를 선택해주세요'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {devices.speakers.map((d) => (
                      <SelectItem key={d.deviceId} value={d.deviceId}>
                        {truncateDeviceName(
                          d.label || `스피커 ${d.deviceId.slice(0, 8)}`,
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <StatusPill status={status.speaker} />
              </div>

              {/* 마이크 */}
              <div className="grid grid-cols-[88px_1fr_auto] items-center gap-4">
                <Label>마이크</Label>
                <Select
                  value={selected.microphone || undefined}
                  onValueChange={(id) => handleChange('microphone', id)}
                  disabled={micEmpty}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        micEmpty
                          ? '사용 가능한 마이크가 없습니다'
                          : '마이크를 선택해주세요'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {devices.microphones.map((d) => (
                      <SelectItem key={d.deviceId} value={d.deviceId}>
                        {truncateDeviceName(
                          d.label || `마이크 ${d.deviceId.slice(0, 8)}`,
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <StatusPill status={status.microphone} />
              </div>
            </div>
          </div>

          {/* 다음 */}
          <div className="flex justify-between pt-4">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="px-8 py-6 text-lg border-brand-primary text-brand-primary"
            >
              이전
            </Button>
            <Button
              variant="default"
              onClick={handleNext}
              disabled={!Object.values(status).every((v) => v === 'ok')}
              className="px-8 py-6 text-lg"
            >
              다음
            </Button>
          </div>
        </div>
      </section>

      {/* 권한 안내 모달 */}
      <AlertDialog
        open={showPermissionAlert}
        onOpenChange={setShowPermissionAlert}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>카메라/마이크 권한 필요</AlertDialogTitle>
            <AlertDialogDescription>
              면접을 진행하려면 카메라와 마이크 권한이 필요합니다.
              <br />
              <br />
              <strong>권한 허용 방법:</strong>
              <br />
              1. 브라우저 주소창 왼쪽의 🔒 또는 📷 아이콘을 클릭하세요
              <br />
              2. 카메라와 마이크를 "허용"으로 변경하세요
              <br />
              3. 페이지를 새로고침하세요
              <br />
              <br />
              또는 아래 버튼을 클릭해서 권한을 다시 요청할 수 있습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={requestPermissions}>
              권한 다시 요청
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default EnvironmentCheckPage;
