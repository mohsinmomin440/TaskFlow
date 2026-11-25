import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const VARIANTS = {
  primary:
    'bg-[#8B7CFF] text-[#0B0D12] font-semibold hover:bg-[#7C6AF6] active:scale-[0.99] shadow-sm shadow-[#8B7CFF]/20',
  secondary:
    'bg-[#1D2230] text-[#F5F6FA] border border-[#292F3D] hover:border-[#363E52] hover:bg-[#23293B]',
  outline:
    'bg-transparent text-[#F5F6FA] border border-[#292F3D] hover:bg-[#171B25] hover:border-[#8B7CFF]/50',
  ghost: 'bg-transparent text-[#9299AA] hover:text-[#F5F6FA] hover:bg-[#1D2230]',
  danger: 'bg-[#EF4444]/15 text-[#F87171] border border-[#EF4444]/30 hover:bg-[#EF4444]/25',
  dangerSolid: 'bg-[#EF4444] text-white font-semibold hover:bg-[#DC2626]',
};

const SIZES = {
  xs: 'h-7 px-2.5 text-xs rounded-md gap-1.5',
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-9 px-4 text-sm rounded-lg gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-lg justify-center',
};

const Button = forwardRef(function Button(
  { className, variant = 'primary', size = 'md', type = 'button', disabled, children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none select-none',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
