import { Outlet } from "react-router-dom";

export default function InterviewSetupLayout() {
  return (
    <div className="min-h-screen p-6 flex flex-col items-center">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Interview Setup</h1>
      </header>
      <main className="w-full max-w-5xl">
        <Outlet />
      </main>
    </div>
  );
}