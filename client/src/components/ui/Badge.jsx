import { cn } from '../../utils/cn';

const VARIANTS = {
  default: 'bg-[#1D2230] text-[#C5CAD6] border-[#292F3D]',
  primary: 'bg-[#8B7CFF]/15 text-[#B3A8FF] border-[#8B7CFF]/35',
  secondary: 'bg-[#5B8CFF]/15 text-[#89ACFF] border-[#5B8CFF]/35',
  success: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/35',
  warning: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/35',
  danger: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/35',
};

export default function Badge({ children, variant = 'default', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        VARIANTS[variant] || VARIANTS.default,
        className
      )}
    >
      {children}
    </span>
  );
}
