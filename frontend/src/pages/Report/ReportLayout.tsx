import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/atoms/ui/Button';
import ReportSummaryPage from './ReportSummaryPage.page';
import ReportDetailPage from './ReportDetailPage.page';

export default function ReportLayout() {
  const { interviewId } = useParams<{ interviewId: string }>();
  const [activeTab, setActiveTab] = useState<'summary' | 'detail'>('summary');

  return (
    <div className="max-w-6xl mx-auto px-8 py-6">
      {/* Tab Navigation */}
      <div className="flex gap-4 mb-8 border-b border-gray-200">
        <Button
          variant={activeTab === 'summary' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('summary')}
          className={`px-6 py-3 rounded-t-lg border-b-2 ${
            activeTab === 'summary'
              ? 'border-black bg-black text-white'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          종합 리포트
        </Button>
        <Button
          variant={activeTab === 'detail' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('detail')}
          className={`px-6 py-3 rounded-t-lg border-b-2 ${
            activeTab === 'detail'
              ? 'border-black bg-black text-white'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          질문별 피드백
        </Button>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'summary' && <ReportSummaryPage />}
        {activeTab === 'detail' && <ReportDetailPage />}
      </div>
    </div>
  );
}