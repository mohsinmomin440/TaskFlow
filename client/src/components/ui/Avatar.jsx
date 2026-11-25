import { cn } from '../../utils/cn';
import { getInitials } from '../../utils/format';

const SIZES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-16 w-16 text-lg',
};

const PALETTES = [
  'from-[#8B7CFF] to-[#5B8CFF]',
  'from-[#5B8CFF] to-[#38BDF8]',
  'from-[#22C55E] to-[#10B981]',
  'from-[#F59E0B] to-[#EF4444]',
  'from-[#EC4899] to-[#8B7CFF]',
];

function pickGradient(name = '') {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return PALETTES[sum % PALETTES.length];
}

export default function Avatar({ name = '', src = '', size = 'md', className }) {
  if (src && /^https?:\/\/|^data:image\//i.test(src)) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        className={cn(
          'rounded-full object-cover border border-[#292F3D] shrink-0',
          SIZES[size] || SIZES.md,
          className
        )}
      />
    );
  }

  return (
    <div
      title={name}
      aria-label={name || 'User avatar'}
      className={cn(
        'rounded-full bg-gradient-to-br flex items-center justify-center font-semibold text-white shrink-0 border border-white/10 select-none',
        pickGradient(name),
        SIZES[size] || SIZES.md,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
