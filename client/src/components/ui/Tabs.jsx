import { cn } from '../../utils/cn';

export default function Tabs({ tabs = [], activeTab, onChange, className }) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center gap-1 rounded-xl bg-[#11141C] border border-[#292F3D] p-1',
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all',
              active
                ? 'bg-[#8B7CFF] text-[#0B0D12] font-semibold shadow-sm'
                : 'text-[#9299AA] hover:text-[#F5F6FA] hover:bg-[#1D2230]'
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px]',
                  active ? 'bg-[#0B0D12]/20 text-[#0B0D12]' : 'bg-[#1D2230] text-[#9299AA]'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
