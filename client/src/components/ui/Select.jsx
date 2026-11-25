import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

const Select = forwardRef(function Select(
  { label, error, options = [], placeholder, className, id, children, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-[#C5CAD6]">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full h-10 appearance-none rounded-lg bg-[#11141C] border border-[#292F3D] pl-3 pr-9 text-sm text-[#F5F6FA] transition-colors focus:border-[#8B7CFF] focus:outline-none disabled:opacity-50',
            error && 'border-[#EF4444]',
            className
          )}
          aria-invalid={Boolean(error)}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9299AA]" />
      </div>
      {error && <p className="text-xs text-[#F87171]">{error}</p>}
    </div>
  );
});

export default Select;
