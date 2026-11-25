import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, id, rows = 3, ...props },
  ref
) {
  const generatedId = useId();
  const textareaId = id || generatedId;

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={textareaId} className="block text-xs font-medium text-[#C5CAD6]">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        className={cn(
          'w-full rounded-lg bg-[#11141C] border border-[#292F3D] p-3 text-sm text-[#F5F6FA] placeholder:text-[#687083] transition-colors focus:border-[#8B7CFF] focus:outline-none disabled:opacity-50 resize-y',
          error && 'border-[#EF4444] focus:border-[#EF4444]',
          className
        )}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && <p className="text-xs text-[#F87171]">{error}</p>}
      {!error && hint && <p className="text-xs text-[#9299AA]">{hint}</p>}
    </div>
  );
});

export default Textarea;
