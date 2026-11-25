import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className,
  ariaLabel = 'Search',
}) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#9299AA]" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full h-9 rounded-lg bg-[#11141C] border border-[#292F3D] pl-9 pr-8 text-sm text-[#F5F6FA] placeholder:text-[#687083] transition-colors focus:border-[#8B7CFF] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 text-[#9299AA] hover:text-[#F5F6FA]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
