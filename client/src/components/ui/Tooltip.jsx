export default function Tooltip({ label, children }) {
  return (
    <span className="relative group inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-md bg-[#1D2230] border border-[#292F3D] text-[11px] font-medium text-[#F5F6FA] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-card"
      >
        {label}
      </span>
    </span>
  );
}
