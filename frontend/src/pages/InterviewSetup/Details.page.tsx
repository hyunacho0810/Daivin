import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchJobOptions,
  fetchResumes,
} from '@/components/features/interview/api';
import type { Job, Resume } from '@/components/features/interview/type';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';
import {
  Button,
  Label,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Switch,
  Input,
} from '@/components/atoms/ui';

function DetailsPage() {
  const navigate = useNavigate();
  const handleNext = () => {
    navigate('/interview/setup/environment'); // 값은 스토어에 이미 저장되어 있음
  };

  /**
   * 전역상태(Zustand)에서 필요한 데이터 가져오기
   */
  const companyId = useInterviewSetupStore((s) => s.setupData.companyId);
  const selectedJobId = useInterviewSetupStore(
    (s) => s.setupData.details?.jobId,
  );
  const selectedResumeId = useInterviewSetupStore(
    (s) => s.setupData.details?.resumeId,
  );
  const showTimer = useInterviewSetupStore(
    (s) => s.setupData.details?.showTimer ?? true,
  );
  const showQuestionText = useInterviewSetupStore(
    (s) => s.setupData.details?.showQuestionText ?? true,
  );
  const title = useInterviewSetupStore((s) => s.setupData.details?.title);

  // 상태 업데이트용 함수
  const setDetails = useInterviewSetupStore((s) => s.setDetails);

  /**
   * 로컬 상태 정의
   */
  // 현재 직무 목록
  const [jobs, setJobs] = useState<Job[]>([]);
  // 직무 목록 로딩 상태
  const [jobsLoading, setJobsLoading] = useState(false);
  // 직무 목록 에러 메시지 상태
  const [jobsError, setJobsError] = useState<string | null>(null);

  // 이력서 관련
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumesLoading, setResumesLoading] = useState(false);
  const [resumesError, setResumesError] = useState<string | null>(null);

  // 커서 기반 페이지네이션(이력서)
  // 다음 페이지 유무
  const [hasNextResumes, setHasNextResumes] = useState(false);
  // 다음 페이지 요청용 커서
  const [nextResumesCursor, setNextResumesCursor] = useState<
    string | undefined
  >(undefined);
  // 추가 로딩중인지 여부
  const [loadingMoreResumes, setLoadingMoreResumes] = useState(false);

  /**
   * 이벤트 핸들러
   */
  // 면접 제목 업데이트
  const handleTitleChange = (value: string) => {
    setDetails({ title: value });
  };

  // 직무 선택시
  const handleJobChange = (value: string) => {
    setDetails({ jobId: Number(value) }); // 문자열 -> 숫자로 변환 후 업데이트
  };

  // 이력서 선택시
  const handleResumeChange = (value: string) => {
    setDetails({ resumeId: Number(value) }); // 문자열 -> 숫자로 변환 후 업데이트
  };

  // 타이머 스위치
  const handleToggleTimer = (checked: boolean) => {
    setDetails({ showTimer: checked }); // checked: true면 켜지고 false면 꺼짐
  };
  // 질문 스위치
  const handleToggleQuestionText = (checked: boolean) => {
    setDetails({ showQuestionText: checked });
  };

  /**
   * 직무 목록 불러오기
   */
  useEffect(() => {
    if (companyId == null) return; // companyId가 없으면 (null 또는 undefined) 함수 종료

    let mounted = true; // 컴포넌트가 아직 화면에 있는지 확인하는 변수

    (async () => {
      setJobsLoading(true); // 로딩 시작
      setJobsError(null); // 이전 에러 초기화
      try {
        const data = await fetchJobOptions(companyId); // 서버에서 직무 목록 가져옴
        if (mounted) setJobs(data); // 컴포넌트가 아직 화면에 있을때만 상태 업데이트
      } catch (e) {
        if (mounted) {
          setJobs([]); // 빈 배열로 초기화
          setJobsError('직무 목록을 불러오지 못했습니다.'); // 에러메시지 설정
          console.error('[fetchJobOptions] 실패:', e); // 에러로그 출력
        }
      } finally {
        if (mounted) setJobsLoading(false); // 로딩 종료
      }
    })();

    return () => {
      mounted = false;
    };
  }, [companyId]);

  /**
   * 이력서 목록 불러오기 (초기)
   */
  useEffect(() => {
    let mounted = true;

    (async () => {
      setResumesLoading(true); // 로딩 시작
      setResumesError(null); // 에러 초기화
      try {
        const data = await fetchResumes({ size: 10 }); // 서버에서 이력서 목록 가져옴(10개)
        if (!mounted) return; // 컴포넌트가 있을때만 상태 업데이트

        setResumes(data.resumes);
        setHasNextResumes(data.hasNext);
        setNextResumesCursor(data.nextCursor);
      } catch (e) {
        if (!mounted) return;

        // 에러 시 상태 관련 초기화
        setResumes([]);
        setHasNextResumes(false);
        setNextResumesCursor(undefined);
        setResumesError('이력서 목록을 불러오지 못했습니다.');
        console.error('[fetchResumes] 실패:', e);
      } finally {
        if (mounted) setResumesLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  /**
   * 이력서 추가 로드 - SelectContent 하단 버튼과 연결
   */
  const loadMoreResumes = async () => {
    // 다음 이력서가 없음 / 커서가 없음 / 이미 로드 중이면 종료
    if (!hasNextResumes || !nextResumesCursor || loadingMoreResumes) return;

    setLoadingMoreResumes(true); // 추가 로드 시작
    try {
      // 다음 5개 데이터 요청
      const data = await fetchResumes({ size: 5, after: nextResumesCursor });
      setResumes((prev) => [...prev, ...data.resumes]); // 기존 이력서목록에 새 이력서 추가
      setHasNextResumes(data.hasNext);
      setNextResumesCursor(data.nextCursor);
    } catch (e) {
      console.error('[fetchResumes more] 실패:', e);
    } finally {
      setLoadingMoreResumes(false); // 추가 로딩 종료
    }
  };

  // 다음 버튼 활성화 조건: 직무/이력서 체크
  const isNextDisabled = useMemo(
    () => !title || !selectedJobId || !selectedResumeId,
    [title, selectedJobId, selectedResumeId], // 직무/이력서가 변경될때만 재계산
  );

  return (
    <section className="h-full rounded-2xl bg-white shadow-md">
      <div className="flex h-full flex-col gap-12 px-6 sm:px-8 py-12 md:py-16 lg:py-20">
        {/* 타이틀 */}
        <h2 className="typo-h2 text-neutral-900 text-center">
          면접 조건을 설정해주세요
        </h2>

        {/* 메인 영역 */}
        <div className="flex flex-1 flex-col md:flex-row justify-center items-start gap-10 h-full">
          {/* 좌측: 직무/이력서 */}
          <div className="flex flex-col gap-6 w-full md:w-1/2">
            {/* 제목 입력 */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="job">제목</Label>
              <Input
                placeholder="면접 제목을 입력해주세요."
                value={title ?? ''}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </div>

            {/* 직무 선택 */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="job">직무</Label>
              <Select
                // 선택된 값이 있으면 문자열로 변환, 없으면 undefined
                value={selectedJobId ? String(selectedJobId) : undefined}
                // 값이 변경되면 핸들러 실행
                onValueChange={handleJobChange}
                // 로딩중이거나 에러가 있으면 비활성화
                disabled={jobsLoading || !!jobsError}
              >
                <SelectTrigger id="job">
                  <SelectValue
                    placeholder={
                      jobsLoading
                        ? '불러오는 중...'
                        : jobsError
                          ? jobsError
                          : jobs.length === 0
                            ? '선택 가능한 직무가 없습니다'
                            : '직무를 선택해주세요'
                    }
                  />
                </SelectTrigger>
                <SelectContent
                  className="max-h-[200px] overflow-y-auto"
                  position="popper"
                  side="bottom"
                  align="start"
                >
                  {jobs.map((job) => (
                    <SelectItem key={job.jobId} value={String(job.jobId)}>
                      {job.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 이력서 선택 */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="resume">이력서</Label>
              <Select
                value={selectedResumeId ? String(selectedResumeId) : undefined}
                onValueChange={handleResumeChange}
                disabled={resumesLoading || !!resumesError}
              >
                <SelectTrigger id="resume">
                  <SelectValue
                    placeholder={
                      resumesLoading
                        ? '불러오는 중...'
                        : resumesError
                          ? resumesError
                          : resumes.length === 0
                            ? '선택 가능한 이력서가 없습니다'
                            : '이력서를 선택해주세요'
                    }
                  />
                </SelectTrigger>
                <SelectContent
                  className="max-h-[250px] overflow-y-auto"
                  position="popper"
                  side="bottom"
                  align="start"
                >
                  {resumes.map((resume) => (
                    <SelectItem
                      key={resume.resumeId}
                      value={String(resume.resumeId)}
                    >
                      <div className="flex flex-col items-start">
                        <span>{resume.title}</span>
                      </div>
                    </SelectItem>
                  ))}

                  {/* (옵션) 더 불러오기 버튼: SelectContent 하단에 배치 */}
                  {hasNextResumes && (
                    <div className="px-2 py-2">
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={loadMoreResumes}
                        disabled={loadingMoreResumes}
                      >
                        {loadingMoreResumes ? '불러오는 중...' : '더 불러오기'}
                      </Button>
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 우측: 옵션 토글 */}
          <div className="flex flex-col gap-6 w-full md:w-1/2">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <Label htmlFor="time">시간</Label>
                <span className="text-neutral-500 text-sm">
                  면접 중 시간을 확인할 수 있습니다.
                </span>
              </div>
              <Switch
                id="time"
                checked={showTimer}
                onCheckedChange={handleToggleTimer}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <Label htmlFor="question">질문</Label>
                <span className="text-neutral-500 text-sm">
                  면접 중 질문을 텍스트로 확인할 수 있습니다.
                </span>
              </div>
              <Switch
                id="question"
                checked={showQuestionText}
                onCheckedChange={handleToggleQuestionText}
              />
            </div>
          </div>
        </div>

        {/* 액션 */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="px-8 py-6 text-lg border-brand-primary text-brand-primary"
          >
            이전
          </Button>
          <Button
            variant="default"
            disabled={isNextDisabled}
            onClick={handleNext}
            className="px-8 py-6 text-lg"
          >
            다음
          </Button>
        </div>
      </div>
    </section>
  );
}

export default DetailsPage;
