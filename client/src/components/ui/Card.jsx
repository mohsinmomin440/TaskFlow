import { cn } from '../../utils/cn';

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn('rounded-xl bg-[#171B25] border border-[#292F3D] shadow-card', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }) {
  return (
    <div className={cn('px-5 pt-5 pb-3 flex items-center justify-between gap-3', className)}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children }) {
  return <h3 className={cn('text-base font-semibold text-[#F5F6FA]', className)}>{children}</h3>;
}

export function CardDescription({ className, children }) {
  return <p className={cn('text-xs text-[#9299AA]', className)}>{children}</p>;
}

export function CardContent({ className, children }) {
  return <div className={cn('px-5 pb-5', className)}>{children}</div>;
}
