import { cn } from '../../utils/cn';

export function Table({ children, className }) {
  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-xl border border-[#292F3D] bg-[#171B25]',
        className
      )}
    >
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function TableHead({ children }) {
  return (
    <thead className="border-b border-[#292F3D] bg-[#11141C]/80 text-xs font-semibold uppercase tracking-wider text-[#9299AA]">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-[#292F3D]/70">{children}</tbody>;
}

export function TableRow({ children, className, onClick }) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        'transition-colors hover:bg-[#1D2230]/60',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </tr>
  );
}

export function TableHeaderCell({ children, className }) {
  return <th className={cn('px-4 py-3 font-medium', className)}>{children}</th>;
}

export function TableCell({ children, className }) {
  return <td className={cn('px-4 py-3 text-[#F5F6FA] align-middle', className)}>{children}</td>;
}
