import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { createForm, fetchSubmission, saveDraft, submitForm } from '../components/features/form/api';
import type {
  FormDataAPI,
  FormValues,
  DynamicFields,
  Section,
  Question
} from '../components/features/form/type';


function FormPage() {
  const { companySlug, submissionId } = useParams<{ 
    companySlug?: string; 
    submissionId?: string; 
  }>();
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormDataAPI | null>(null);
  const [formValues, setFormValues] = useState<FormValues>({});
  const [dynamicFields, setDynamicFields] = useState<DynamicFields>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false); // 조회 모드인지 확인

  useEffect(() => {
    const fetchFormData = async () => {
      try {
        setLoading(true);
        let responseData: FormDataAPI;

        if (submissionId) {
          // 기존 이력서 조회 모드
          setIsViewMode(true);
          responseData = await fetchSubmission(submissionId);
        } else if (companySlug) {
          // 새 이력서 작성 모드
          setIsViewMode(false);
          responseData = await createForm(companySlug);
        } else {
          setError('잘못된 접근입니다.');
          return;
        }

        setFormData(responseData);

        // 초기 폼 값 설정
        const initialValues: FormValues = {};
        const initialDynamicFields: DynamicFields = {};
        
        responseData.questions.forEach((question: Question) => {
          // 회사 키슬러그 가져오기 (조회 모드에서는 companySlug가 없으므로)
          const currentCompanySlug = submissionId ?
            responseData.form?.formTitle?.toLowerCase().includes('삼성') ? 'samsung' : 'lg-cns' :
            companySlug;

          // 삼성의 section 2에서 처음 두 질문인지 확인
          const isSection2 = (responseData.sections.find((s: Section) => s.id === question.sectionId)?.position ?? 0) === 2;
          const isSamsung = currentCompanySlug?.toLowerCase().includes('samsung');
          const questionPosition = question.position;
          
          if (isSamsung && isSection2 && (questionPosition === 1 || questionPosition === 2)) {
            // 동적 필드로 설정
            if (question.answer && question.answer.text) {
              try {
                // JSON 문자열을 파싱하여 배열로 변환
                const parsedArray = JSON.parse(question.answer.text);
                if (Array.isArray(parsedArray)) {
                  initialValues[question.keySlug] = parsedArray;
                  initialDynamicFields[question.keySlug] = parsedArray;
                } else {
                  // JSON이 아닌 경우 일반 텍스트로 처리
                  initialValues[question.keySlug] = [question.answer.text];
                  initialDynamicFields[question.keySlug] = [question.answer.text];
                }
              } catch {
                // JSON 파싱 실패 시 일반 텍스트로 처리
                initialValues[question.keySlug] = [question.answer.text];
                initialDynamicFields[question.keySlug] = [question.answer.text];
              }
            } else {
              initialValues[question.keySlug] = [''];
              initialDynamicFields[question.keySlug] = [''];
            }
          } else {
            // 일반 필드
            const answerText = question.answer?.text || '';
            initialValues[question.keySlug] = answerText;
          }
        });
        
        setFormValues(initialValues);
        setDynamicFields(initialDynamicFields);
      } catch (err: any) {
        setError(
          err.response?.data?.body?.message ||
            '데이터를 불러오는데 실패했습니다.',
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFormData();
  }, [companySlug, submissionId]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollHeight = document.documentElement.scrollHeight;
      const scrollTop = document.documentElement.scrollTop;
      const clientHeight = document.documentElement.clientHeight;

      // 페이지 하단에서 100px 이내에 있으면 저장 버튼으로 변경
      setIsAtBottom(scrollHeight - scrollTop - clientHeight < 100);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleInputChange = (keySlug: string, value: string) => {
    setFormValues((prev) => ({
      ...prev,
      [keySlug]: value,
    }));
  };

  // 동적 필드 값 변경
  const handleDynamicFieldChange = (keySlug: string, index: number, value: string) => {
    setDynamicFields(prev => {
      const newFields = { ...prev };
      if (!newFields[keySlug]) newFields[keySlug] = [''];
      newFields[keySlug] = [...newFields[keySlug]];
      newFields[keySlug][index] = value;
      return newFields;
    });

    // formValues도 업데이트
    setFormValues(prev => ({
      ...prev,
      [keySlug]: dynamicFields[keySlug] || ['']
    }));
  };

  // 동적 필드 추가
  const addDynamicField = (keySlug: string) => {
    setDynamicFields(prev => ({
      ...prev,
      [keySlug]: [...(prev[keySlug] || ['']), '']
    }));
  };

  // 동적 필드 삭제
  const removeDynamicField = (keySlug: string, index: number) => {
    if (dynamicFields[keySlug]?.length <= 1) return; // 최소 1개는 유지

    setDynamicFields(prev => {
      const newFields = { ...prev };
      newFields[keySlug] = newFields[keySlug].filter((_, i) => i !== index);
      return newFields;
    });
  };

  // 동적 필드인지 확인하는 함수
  const isDynamicField = (question: Question): boolean => {
    if (!formData) return false;
    
    // 회사 키슬러그 가져오기
    const currentCompanySlug = submissionId ? 
      (formData.form?.formTitle?.toLowerCase().includes('삼성') ? 'samsung' : 
       formData.company?.keySlug || 'unknown') :
      companySlug;

    const isSection2 = (formData.sections.find((s: Section) => s.id === question.sectionId)?.position ?? 0) === 2;
    const isSamsung = currentCompanySlug?.toLowerCase().includes('samsung') ?? false;
    const result = isSamsung && isSection2 && (question.position === 1 || question.position === 2);
    
    return result;
  };

  const handleTempSave = async () => {
    console.log('임시저장 버튼 클릭됨');

    if (!formData?.submission?.id) {
      console.log('제출 정보 없음:', formData);
      alert('제출 정보를 찾을 수 없습니다.');
      return;
    }

    try {
      // 답변 데이터 준비
      const answers = formData.questions.map((question) => {
        let text = '';
        
        if (isDynamicField(question)) {
          // 동적 필드의 경우 배열을 JSON 문자열로 변환
          const fieldValues = dynamicFields[question.keySlug] || [''];
          text = JSON.stringify(fieldValues.filter(v => v.trim() !== ''));
        } else {
          // 일반 필드
          text = (formValues[question.keySlug] as string) || '';
        }

        return {
          questionId: question.id,
          text,
        };
      });

      console.log('임시저장 요청 데이터:', { answers });

      await saveDraft(formData.submission.id, { answers });
      alert('임시저장되었습니다.');
      navigate('/mypage');
    } catch (err: any) {
      console.error('임시저장 실패:', err);
      const errorMessage =
        err.response?.data?.body?.message || '임시저장에 실패했습니다.';
      alert(errorMessage);
    }
  };

  const handleSave = async () => {
    console.log('저장 버튼 클릭됨');

    if (!formData?.submission?.id) {
      alert('제출 정보를 찾을 수 없습니다.');
      return;
    }

    try {
      // 필수 항목 검증
      const requiredQuestions = formData.questions.filter((q) => q.required);
      const emptyRequiredFields = requiredQuestions.filter((q) => {
        if (isDynamicField(q)) {
          const fieldValues = dynamicFields[q.keySlug] || [''];
          return fieldValues.every(v => !v.trim());
        } else {
          return !(formValues[q.keySlug] as string)?.trim();
        }
      });

      if (emptyRequiredFields.length > 0) {
        const fieldNames = emptyRequiredFields.map((q) => q.label).join(', ');
        alert(`다음 필수 항목을 입력해주세요: ${fieldNames}`);
        return;
      }

      // 답변 데이터 준비
      const answers = formData.questions.map((question) => {
        let text = '';
        
        if (isDynamicField(question)) {
          // 동적 필드의 경우 배열을 JSON 문자열로 변환
          const fieldValues = dynamicFields[question.keySlug] || [''];
          text = JSON.stringify(fieldValues.filter(v => v.trim() !== ''));
        } else {
          // 일반 필드
          text = (formValues[question.keySlug] as string) || '';
        }

        return {
          questionId: question.id,
          text,
        };
      });

      console.log('저장 요청 데이터:', { answers });

      await submitForm(formData.submission.id, { answers });
      alert('저장되었습니다.');
      navigate('/mypage');
    } catch (err: any) {
      console.error('저장 실패:', err);
      let errorMessage = '저장에 실패했습니다.';

      if (
        err.response?.status === 500 &&
        err.response?.data?.code === 'INTERNAL_ERROR'
      ) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.body?.message) {
        errorMessage = err.response.data.body.message;
      }

      alert(errorMessage);
    }
  };

  const renderQuestion = (question: Question) => {
    // 동적 필드인지 확인
    if (isDynamicField(question)) {
      const fields = dynamicFields[question.keySlug] || [''];
      
      return (
        <div className="space-y-3">
          {fields.map((value, index) => (
            <div key={index} className="relative">
              {question.inputType === 'SHORT_TEXT' ? (
                <input
                  type="text"
                  value={value}
                  onChange={(e) => handleDynamicFieldChange(question.keySlug, index, e.target.value)}
                  placeholder={question.placeholder || ''}
                  className="w-full px-6 py-3 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors cursor-text"
                  required={question.required}
                />
              ) : question.inputType === 'LONG_TEXT' ? (
                <textarea
                  value={value}
                  onChange={(e) => handleDynamicFieldChange(question.keySlug, index, e.target.value)}
                  placeholder={question.placeholder || ''}
                  rows={6}
                  className="w-full px-6 py-3 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors cursor-text resize-none"
                  required={question.required}
                />
              ) : null}
              
              {/* 삭제 버튼 (첫 번째 필드가 아닌 경우에만 표시) */}
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => removeDynamicField(question.keySlug, index)}
                  className="absolute top-2 right-2 w-6 h-6 bg-gray-200 hover:bg-red-200 rounded-full flex items-center justify-center text-gray-600 hover:text-red-600 transition-colors cursor-default"
                >
                  <span className="text-sm font-bold">−</span>
                </button>
              )}
            </div>
          ))}
          
          {/* 추가 버튼 */}
          <button
            type="button"
            onClick={() => addDynamicField(question.keySlug)}
            className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 hover:text-gray-800 transition-colors border border-gray-300 cursor-default"
          >
            <span className="text-lg font-bold">+</span>
          </button>
        </div>
      );
    }

    // 일반 필드 렌더링 (기존 로직)
    const value = (formValues[question.keySlug] as string) || '';

    if (question.inputType === 'SHORT_TEXT') {
      return (
        <input
          type="text"
          value={value}
          onChange={(e) => handleInputChange(question.keySlug, e.target.value)}
          placeholder={question.placeholder || ''}
          className="w-full px-6 py-3 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors cursor-text"
          required={question.required}
        />
      );
    }

    if (question.inputType === 'LONG_TEXT') {
      return (
        <textarea
          value={value}
          onChange={(e) => handleInputChange(question.keySlug, e.target.value)}
          placeholder={question.placeholder || ''}
          rows={6}
          className="w-full px-6 py-3 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors cursor-text resize-none"
          required={question.required}
        />
      );
    }

    if (question.inputType === 'SELECT' && question.options) {
      return (
        <select
          value={value}
          onChange={(e) => handleInputChange(question.keySlug, e.target.value)}
          className="w-full px-6 py-3 border border-gray-300 rounded focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors appearance-none cursor-default"
          required={question.required}
        >
          <option value="">선택해주세요</option>
          {question.options.map((option, index) => (
            <option key={index} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg font-medium text-gray-600">로딩 중...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg font-medium text-red-600">{error}</div>
      </div>
    );
  }

  if (!formData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg font-medium text-gray-600">
          데이터를 찾을 수 없습니다.
        </div>
      </div>
    );
  }

  // 제목 생성 함수
  const getFormTitle = () => {
    if (isViewMode) {
      // 조회 모드: API에서 받은 제목 사용
      return formData.form?.formTitle || '이력서 조회';
    } else {
      // 작성 모드: 회사명 기반 제목 생성
      if (!formData?.company?.keySlug) return formData?.form?.title || '';
      
      const currentCompanySlug = formData.company.keySlug.toLowerCase();
      if (currentCompanySlug.includes('samsung')) return '삼성전자-DX부문 이력서 등록';
      if (currentCompanySlug === 'lg-cns') return 'LG CNS 이력서 등록';
      return `${formData.company.name || formData.company.keySlug} 이력서 등록`;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 pb-24">
      {/* 최상단 제목 - 회색 배경 */}
      <div className="bg-gray-100 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <h1 className="text-center text-gray-900 cursor-default" style={{ fontFamily: 'Pretendard', fontSize: '32px', fontWeight: 'bold' }}>
            {getFormTitle()}
          </h1>
        </div>
      </div>

      {/* 폼 컨텐츠 - 흰색 배경 (컨텐츠 영역만) */}
      <div className="max-w-5xl mx-auto px-12">
        <div className="bg-white px-24 py-16 rounded-2xl shadow-sm">
          <div className="space-y-16"> {/* 섹션 간 간격을 8에서 16으로 증가 */}
            {formData.sections.map((section, sectionIndex) => {
              const sectionQuestions = formData.questions
                .filter((q) => q.sectionId === section.id)
                .sort((a, b) => a.position - b.position);

              // 자소서 섹션인지 확인
              const isEssaySection = section.title.includes('자기소개서') || 
                                   section.title.includes('자소서');

              if (isEssaySection) {
                return (
                  <div key={section.id}>
                    {/* 자소서 섹션 헤더 */}
                    <div className="mb-6">
                      <h2 className="text-gray-900 mb-3 cursor-default" style={{ fontFamily: 'Pretendard', fontSize: '24px', fontWeight: 'bold' }}>
                        {section.title}
                      </h2>
                      <div className="border-b-2 border-gray-400"></div>
                    </div>

                    <div className="space-y-0">

                    {/* 자소서 각 질문별로 개별 회색 박스 */}
                    {sectionQuestions.map((question, questionIndex) => {
                      // companySlug에 따른 회색 박스 처리 로직
                      let isWhiteBg = false;
                      
                      // 회사 키슬러그 가져오기
                      const currentCompanySlug = isViewMode ? 
                        (formData.form?.formTitle?.toLowerCase().includes('삼성') ? 'samsung' : 
                         formData.company?.keySlug || 'unknown') :
                        formData.company?.keySlug;

                      if (currentCompanySlug?.toLowerCase().includes('samsung') && sectionIndex === 2) {
                        // samsung이고 section3인 경우, 4번째부터 회색 박스 (0-based이므로 index 3부터)
                        isWhiteBg = questionIndex < 3;
                      } else if (currentCompanySlug?.toLowerCase() === 'lg-cns') {
                        // lg-cns인 경우 첫번째부터 회색 박스
                        isWhiteBg = false;
                      } else {
                        // 기존 로직 (다른 회사들)
                        isWhiteBg = question.label.includes('취미') || question.label.includes('특기') || question.label.includes('존경하는 인물');
                      }

                      // 취미, 특기, 존경하는 인물인지 확인 (흰색 박스 중 마지막 3개)
                      const isPersonalQuestion = question.label.includes('취미') || question.label.includes('특기') || question.label.includes('존경하는 인물');
                      // 존경하는 인물 질문인지 확인
                      const isRespectedPersonQuestion = question.label.includes('존경하는 인물');
                      
                      return (
                        <div 
                          key={question.id} 
                          className={`p-4 rounded-lg ${isWhiteBg ? 'bg-white' : 'bg-gray-100 border border-gray-200'} ${
                            // 존경하는 인물의 경우 아래 간격을 크게 (다음 자소서와의 간격)
                            isRespectedPersonQuestion ? 'mb-12' :
                            // 취미, 특기 간의 간격을 줄임 (기본 6에서 4로)
                            isPersonalQuestion ? 'mb-4' : 
                            // 회색 박스 문항들 간의 간격을 더 늘림 (8에서 12로)
                            !isWhiteBg ? 'mb-12' : 'mb-6'
                          }`}
                        >
                          <div className="space-y-2">
                            <label className="block text-lg font-semibold text-gray-700 cursor-default" style={{ fontFamily: 'Pretendard' }}>
                              {question.label}
                              {question.required && (
                                <span className="text-red-500 ml-1">*</span>
                              )}
                            </label>
                            {renderQuestion(question)}
                          </div>
                        </div>
                      );
                    })}
                    </div>
                  </div>
                );
              }

              return (
                <div key={section.id}>
                  {/* 일반 섹션 */}
                  <div className="mb-6">
                    <h2 className="text-gray-900 mb-3 cursor-default" style={{ fontFamily: 'Pretendard', fontSize: '24px', fontWeight: 'bold' }}>
                      {section.title}
                    </h2>
                    <div className="border-b-2 border-gray-400"></div>
                  </div>

                  {/* 섹션 질문들 */}
                  <div className="space-y-6">
                    {sectionQuestions.map((question) => (
                      <div key={question.id} className="space-y-3">
                        <label className="block text-lg font-semibold text-gray-700 cursor-default" style={{ fontFamily: 'Pretendard' }}>
                          {question.label}
                          {question.required && (
                            <span className="text-red-500 ml-1">*</span>
                          )}
                        </label>
                        {renderQuestion(question)}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 고정 하단 버튼 */}
      <div className="fixed bottom-0 left-0 right-0 bg-transparent px-6 py-4">
        <div className="max-w-4xl mx-auto flex justify-center">
          <button
            onClick={isAtBottom ? handleSave : handleTempSave}
            className={`w-1/3 py-4 rounded-lg font-semibold text-lg transition-colors cursor-default ${
              isAtBottom
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg'
                : 'bg-gray-700 hover:bg-gray-300 text-white border border-gray-700'
            }`}
          >
            {isAtBottom ? '저장하기' : '임시저장'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default FormPage;