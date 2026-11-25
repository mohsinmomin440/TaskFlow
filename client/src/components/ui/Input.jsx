import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

const Input = forwardRef(function Input(
  { label, error, hint, leftIcon, rightElement, className, id, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[#C5CAD6]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 text-[#9299AA]">{leftIcon}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full h-10 rounded-lg bg-[#11141C] border border-[#292F3D] px-3 text-sm text-[#F5F6FA] placeholder:text-[#687083] transition-colors focus:border-[#8B7CFF] focus:outline-none disabled:opacity-50',
            leftIcon && 'pl-9',
            rightElement && 'pr-10',
            error && 'border-[#EF4444] focus:border-[#EF4444]',
            className
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {rightElement && <div className="absolute right-2.5 flex items-center">{rightElement}</div>}
      </div>
      {error && <p className="text-xs text-[#F87171]">{error}</p>}
      {!error && hint && <p className="text-xs text-[#9299AA]">{hint}</p>}
    </div>
  );
});

export default Input;
