import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F6FA] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#171B25] border border-[#292F3D] p-8 text-center space-y-4 shadow-card">
        <div className="h-14 w-14 mx-auto rounded-2xl bg-[#8B7CFF]/15 border border-[#8B7CFF]/35 flex items-center justify-center text-[#8B7CFF]">
          <Compass className="h-7 w-7" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8B7CFF]">Error 404</p>
        <h1 className="text-2xl font-bold">Page Not Found</h1>
        <p className="text-sm text-[#9299AA]">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="pt-2">
          <Link to="/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
