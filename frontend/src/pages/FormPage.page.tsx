import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import http from '../api/http';

interface Section {
  id: number;
  title: string;
  position: number;
}

interface Question {
  id: number;
  sectionId: number;
  keySlug: string;
  label: string;
  inputType: 'SHORT_TEXT' | 'LONG_TEXT' | 'SELECT';
  required: boolean;
  position: number;
  placeholder: string | null;
  options: string[] | null;
}

interface FormData {
  company: {
    keySlug: string;
    name: string | null;
  };
  form: {
    id: number;
    title: string;
  };
  submission: {
    id: number;
    createdAt: string;
  };
  sections: Section[];
  questions: Question[];
}

interface FormValues {
  [key: string]: string | string[];
}

// 동적 필드 관리를 위한 인터페이스
interface DynamicFields {
  [key: string]: string[];
}

function FormPage() {
  const { companySlug } = useParams<{ companySlug: string }>();
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData | null>(null);
  const [formValues, setFormValues] = useState<FormValues>({});
  const [dynamicFields, setDynamicFields] = useState<DynamicFields>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(false);

  useEffect(() => {
    const fetchFormData = async () => {
      if (!companySlug) return;

      try {
        setLoading(true);
        const response = await http.post(`/v1/forms/${companySlug}`);
        setFormData(response.data);

        // 초기 폼 값 설정
        const initialValues: FormValues = {};
        const initialDynamicFields: DynamicFields = {};
        
        response.data.questions.forEach((question: Question) => {
          // 삼성의 section 2에서 처음 두 질문인지 확인
          const isSection2 = response.data.sections.find((s: Section) => s.id === question.sectionId)?.position === 2;
          const isSamsung = response.data.company.keySlug.toLowerCase() === 'samsung';
          const questionPosition = question.position;
          
          if (isSamsung && isSection2 && (questionPosition === 1 || questionPosition === 2)) {
            // 동적 필드로 설정 (배열로 초기화)
            initialValues[question.keySlug] = [''];
            initialDynamicFields[question.keySlug] = [''];
          } else {
            // 일반 필드
            initialValues[question.keySlug] = '';
          }
        });
        
        setFormValues(initialValues);
        setDynamicFields(initialDynamicFields);
      } catch (err: any) {
        setError(
          err.response?.data?.body?.message ||
            '폼 데이터를 불러오는데 실패했습니다.',
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFormData();
  }, [companySlug]);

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
    const isSection2 = formData.sections.find((s: Section) => s.id === question.sectionId)?.position === 2;
    const isSamsung = formData.company.keySlug.toLowerCase() === 'samsung';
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

      const response = await http.put(
        `/v1/submissions/${formData.submission.id}/draft`,
        { answers }
      );

      if (response.status === 200) {
        alert('임시저장되었습니다.');
        navigate('/mypage');
      } else {
        alert('임시저장에 실패했습니다.');
      }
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

      const response = await http.put(
        `/v1/submissions/${formData.submission.id}/submit`,
        { answers }
      );

      if (response.status === 200) {
        alert('저장되었습니다.');
        navigate('/mypage');
      } else {
        alert('저장에 실패했습니다.');
      }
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
                  className="w-full px-3 py-2 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  required={question.required}
                />
              ) : question.inputType === 'LONG_TEXT' ? (
                <textarea
                  value={value}
                  onChange={(e) => handleDynamicFieldChange(question.keySlug, index, e.target.value)}
                  placeholder={question.placeholder || ''}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  required={question.required}
                />
              ) : null}
              
              {/* 삭제 버튼 (첫 번째 필드가 아닌 경우에만 표시) */}
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => removeDynamicField(question.keySlug, index)}
                  className="absolute top-2 right-2 w-6 h-6 bg-gray-200 hover:bg-red-200 rounded-full flex items-center justify-center text-gray-600 hover:text-red-600 transition-colors"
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
            className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 hover:text-gray-800 transition-colors border border-gray-300"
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
          className="w-full px-3 py-2 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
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
          className="w-full px-3 py-2 border border-gray-300 rounded bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
          required={question.required}
        />
      );
    }

    if (question.inputType === 'SELECT' && question.options) {
      return (
        <select
          value={value}
          onChange={(e) => handleInputChange(question.keySlug, e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors appearance-none cursor-pointer"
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

  // 회사명에 따른 제목 생성
  const getFormTitle = () => {
    if (!formData?.company?.keySlug) return formData?.form?.title || '';
    
    const companySlug = formData.company.keySlug.toLowerCase();
    if (companySlug === 'samsung') return '삼성전자 DX 이력서 등록';
    if (companySlug === 'lg-cns') return 'LG CNS 이력서 등록';
    return `${formData.company.name || formData.company.keySlug} 이력서 등록`;
  };

  return (
    <div className="min-h-screen bg-gray-100 pb-24">
      {/* 최상단 제목 - 회색 배경 */}
      <div className="bg-gray-100 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <h1 className="text-2xl font-bold text-center text-gray-900">
            {getFormTitle()}
          </h1>
        </div>
      </div>

      {/* 폼 컨텐츠 - 흰색 배경 (컨텐츠 영역만) */}
      <div className="max-w-4xl mx-auto px-6">
        <div className="bg-white px-8 py-8">
          <div className="space-y-8">
            {formData.sections.map((section, sectionIndex) => {
              const sectionQuestions = formData.questions
                .filter((q) => q.sectionId === section.id)
                .sort((a, b) => a.position - b.position);

              // 자소서 섹션인지 확인
              const isEssaySection = section.title.includes('자기소개서') || 
                                   section.title.includes('자소서');

              if (isEssaySection) {
                return (
                  <div key={section.id} className="space-y-3">
                    {/* 자소서 섹션 헤더 */}
                    <div className="mb-6">
                      <h2 className="text-2xl font-bold text-gray-900 mb-3" style={{ fontFamily: 'Pretendard' }}>
                        {section.title}
                      </h2>
                      <div className="border-b-2 border-gray-400"></div>
                    </div>

                    {/* 자소서 각 질문별로 개별 회색 박스 */}
                    {sectionQuestions.map((question, questionIndex) => {
                      // companySlug에 따른 회색 박스 처리 로직
                      let isWhiteBg = false;
                      const currentCompanySlug = formData.company.keySlug.toLowerCase();

                      if (currentCompanySlug === 'samsung' && sectionIndex === 2) {
                        // samsung이고 section3인 경우, 4번째부터 회색 박스 (0-based이므로 index 3부터)
                        isWhiteBg = questionIndex < 3;
                      } else if (currentCompanySlug === 'lg-cns') {
                        // lg-cns인 경우 첫번째부터 회색 박스
                        isWhiteBg = false;
                      } else {
                        // 기존 로직 (다른 회사들)
                        isWhiteBg = question.label.includes('취미') || question.label.includes('특기') || question.label.includes('존경하는 인물');
                      }
                      
                      return (
                        <div key={question.id} className={`p-4 rounded-lg ${isWhiteBg ? 'bg-white' : 'bg-gray-100 border border-gray-200'}`}>
                          <div className="space-y-2">
                            <label className="block text-lg font-semibold text-gray-700" style={{ fontFamily: 'Pretendard' }}>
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
                );
              }

              return (
                <div key={section.id}>
                  {/* 일반 섹션 */}
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-3">
                      {section.title}
                    </h2>
                    <div className="border-b-2 border-gray-400"></div>
                  </div>

                  {/* 섹션 질문들 */}
                  <div className="space-y-6">
                    {sectionQuestions.map((question) => (
                      <div key={question.id} className="space-y-3">
                        <label className="block text-sm font-medium text-gray-700">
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
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={isAtBottom ? handleSave : handleTempSave}
            className={`w-full py-4 rounded-lg font-semibold text-lg transition-colors ${
              isAtBottom
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200'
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