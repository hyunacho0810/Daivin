import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, FileText, BarChart3 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

// 회사 로고 이미지 import
import samsungLogo from '../components/atoms/Icon/company_logo/Samsung.png';
import lgCnsLogo from '../components/atoms/Icon/company_logo/LG_CNS.png';
import editIcon from '../assets/MyPage/edit.png';

function MyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(user?.name || '홍길동');

  const handleNameEdit = () => {
    setIsEditingName(true);
  };

  const handleNameSave = () => {
    // 여기에 이름 저장 로직 추가 (API 호출 등)
    setIsEditingName(false);
  };

  const handleNameCancel = () => {
    setEditedName(user?.name || '홍길동');
    setIsEditingName(false);
  };

  // 회사 등록 버튼 클릭 핸들러
  const handleCompanyRegister = (companySlug: string) => {
    navigate(`/form/${companySlug}`);
  };

  return (
    <div className="p-10 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-8 text-gray-800">마이페이지</h1>

      <div className="grid grid-cols-3 gap-6 max-w-6xl mx-auto">
        {/* 첫 번째 블록 - 프로필 */}
        <div className="bg-white rounded-xl p-8 shadow-md flex flex-col items-center text-center h-60">
          <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4 overflow-hidden">
            {user?.picture ? (
              <img
                src={user.picture}
                alt="프로필 이미지"
                className="w-full h-full object-cover"
              />
            ) : (
              <User size={40} className="text-gray-500" />
            )}
          </div>

          <div className="flex items-center gap-2 mb-2">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="text-xl font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded px-2 py-1 text-center"
                  autoFocus
                />
                <div className="flex gap-1">
                  <button
                    onClick={handleNameSave}
                    className="text-green-600 hover:text-green-700 p-1"
                  >
                    ✓
                  </button>
                  <button
                    onClick={handleNameCancel}
                    className="text-red-600 hover:text-red-700 p-1"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="text-xl font-bold text-gray-800">
                  {user?.name || '홍길동'}
                </span>
                <button
                  onClick={handleNameEdit}
                  className="bg-transparent border-none cursor-pointer p-1 hover:bg-gray-100 rounded"
                >
                  <img src={editIcon} alt="편집" className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* 두 번째 블록 - 이력서 등록하기 */}
        <div className="col-span-2 bg-white rounded-xl p-6 shadow-md h-60">
          <h2 className="text-lg font-bold mb-6 text-gray-800 text-left">
            이력서 등록하기
          </h2>

          <div className="flex gap-4 justify-center mt-2">
            {/* 삼성전자 DX 등록하기 */}
            <div
              className="flex flex-col items-center cursor-pointer px-8 py-4 rounded-lg transition-colors bg-gray-100 hover:bg-gray-200 flex-1 max-w-xs"
              onClick={() => handleCompanyRegister('samsung')}
            >
              <div className="w-12 h-12 mb-3 flex items-center justify-center bg-white rounded-full border-2 border-neutral-300">
                <img
                  src={samsungLogo}
                  alt="Samsung Logo"
                  className="w-10 h-10 object-contain"
                />
              </div>
              <span className="text-sm font-medium text-gray-800 mb-1 text-center">
                삼성전자 DX 등록하기
              </span>
              <span className="text-xs text-gray-500 text-center">
                새로운 이력서를 등록해보세요
              </span>
            </div>

            {/* LG CNS 등록하기 */}
            <div
              className="flex flex-col items-center cursor-pointer px-8 py-4 rounded-lg transition-colors bg-gray-100 hover:bg-gray-200 flex-1 max-w-xs"
              onClick={() => handleCompanyRegister('lg-cns')}
            >
              <div className="w-12 h-12 mb-3 flex items-center justify-center relative bg-white rounded-full border-2 border-neutral-300">
                <img
                  src={lgCnsLogo}
                  alt="LG CNS Logo"
                  className="w-10 h-10 object-contain"
                />
              </div>
              <span className="text-sm font-medium text-gray-800 mb-1 text-center">
                LG CNS 등록하기
              </span>
              <span className="text-xs text-gray-500 text-center">
                새로운 이력서를 작성해보세요
              </span>
            </div>
          </div>
        </div>

        {/* 세 번째 블록 - 내 활동 (제목만) */}
        <div className="bg-white rounded-xl p-8 shadow-md flex flex-col items-start justify-start min-h-80">
          <h2 className="text-lg font-bold text-gray-800 mb-4">내 활동</h2>
          <div className="flex flex-col items-center justify-center flex-1 w-full">
            <FileText size={40} className="text-gray-300 mb-4" />
            <span className="text-gray-400 text-sm">구현 예정</span>
          </div>
        </div>

        {/* 네 번째 블록 - 등록된 이력서 (제목만) */}
        <div className="col-span-2 bg-white rounded-xl p-8 shadow-md flex flex-col items-start justify-start min-h-80">
          <h2 className="text-lg font-bold text-gray-800 mb-4">
            등록된 이력서
          </h2>
          <div className="flex flex-col items-center justify-center flex-1 w-full">
            <BarChart3 size={40} className="text-gray-300 mb-4" />
            <span className="text-gray-400 text-sm">구현 예정</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MyPage;
