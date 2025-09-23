import { useParams } from 'react-router-dom';

export default function ReportDetailPage() {
  const { interviewId } = useParams<{ interviewId: string }>();

  return (
    <div>
      <h2 className="text-xl font-bold mb-4"></h2>
      <p>ID: {interviewId}</p>
      <p>This is ReportDetail page</p>
    </div>
  );
}