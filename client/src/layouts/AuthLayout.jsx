import { CheckSquare } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F6FA] flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-[720px] rounded-full bg-gradient-to-r from-[#8B7CFF]/15 via-[#5B8CFF]/15 to-transparent blur-3xl"
        aria-hidden="true"
      />
      <div className="w-full max-w-md relative z-10 space-y-6">
        <Link to="/" className="flex items-center justify-center gap-2.5 group">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#8B7CFF] to-[#5B8CFF] flex items-center justify-center text-[#0B0D12] shadow-glow">
            <CheckSquare className="h-5 w-5 stroke-[2.5]" />
          </div>
          <span className="text-2xl font-bold tracking-tight">TaskFlow</span>
        </Link>

        <div className="rounded-2xl bg-[#171B25] border border-[#292F3D] p-6 sm:p-8 shadow-card">
          <Outlet />
        </div>

        <p className="text-center text-xs text-[#687083]">
          TaskFlow Workspace & Project Management Platform
        </p>
      </div>
    </div>
  );
}
