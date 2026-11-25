import { cn } from '../../utils/cn';
import { Card } from '../ui/Card';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accentClass = 'text-[#8B7CFF] bg-[#8B7CFF]/15 border-[#8B7CFF]/30',
}) {
  return (
    <Card className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:border-[#363E52] transition-colors">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#9299AA]">{title}</p>
        <p className="mt-1.5 text-2xl font-bold text-[#F5F6FA] tracking-tight">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-[#687083] truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={cn(
            'h-10 w-10 rounded-xl border flex items-center justify-center shrink-0',
            accentClass
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </Card>
  );
}
