import { FolderOpen } from 'lucide-react';

export default function EmptyState({
  icon,
  title = 'Nothing here yet',
  description = 'Create an item to get started.',
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-[#292F3D] bg-[#171B25]/40">
      <div className="h-12 w-12 rounded-2xl bg-[#1D2230] border border-[#292F3D] flex items-center justify-center text-[#8B7CFF] mb-4">
        {icon || <FolderOpen className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-[#F5F6FA]">{title}</h3>
      <p className="mt-1 text-sm text-[#9299AA] max-w-md">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
