import { forwardRef } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import Input from './Input';

const DatePicker = forwardRef(function DatePicker({ label, error, ...props }, ref) {
  return (
    <Input
      ref={ref}
      type="date"
      label={label}
      error={error}
      leftIcon={<CalendarIcon className="h-4 w-4" />}
      className="[color-scheme:dark]"
      {...props}
    />
  );
});

export default DatePicker;
