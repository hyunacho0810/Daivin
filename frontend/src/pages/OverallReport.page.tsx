import { useParams } from 'react-router-dom';

export default function OverallReportPage() {
  const { interviewId } = useParams<{ interviewId: string }>();

  return (
    <div>
      <p>{interviewId}의 overall report 페이지입니다.</p>
    </div>
  );
}