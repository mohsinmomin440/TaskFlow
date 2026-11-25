import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F6FA] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#171B25] border border-[#292F3D] p-8 text-center space-y-4 shadow-card">
        <div className="h-14 w-14 mx-auto rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/35 flex items-center justify-center text-[#F87171]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold">Access Restricted</h1>
        <p className="text-sm text-[#9299AA]">
          Your current workspace role does not have permission to view this section.
        </p>
        <div className="pt-2">
          <Link to="/dashboard">
            <Button>Return to Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
