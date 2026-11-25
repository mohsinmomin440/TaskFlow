import { cn } from '../../utils/cn';

const SIZES = {
  xs: 'h-3.5 w-3.5 border-2',
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-8 w-8 border-[3px]',
};

export default function Spinner({ size = 'md', className }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        'inline-block animate-spin rounded-full border-[#8B7CFF] border-t-transparent',
        SIZES[size] || SIZES.md,
        className
      )}
    />
  );
}
