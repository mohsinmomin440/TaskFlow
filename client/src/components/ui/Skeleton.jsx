import { cn } from '../../utils/cn';

export default function Skeleton({ className }) {
  return (
    <div className={cn('animate-pulse rounded-lg bg-[#1D2230]/80', className)} aria-hidden="true" />
  );
}
