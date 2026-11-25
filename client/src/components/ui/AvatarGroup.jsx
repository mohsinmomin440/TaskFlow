import Avatar from './Avatar';

export default function AvatarGroup({ users = [], max = 4, size = 'sm' }) {
  const visible = users.slice(0, max);
  const remaining = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((u) => (
        <Avatar
          key={u._id || u.id || u.email || u.name}
          name={u.name}
          src={u.avatar}
          size={size}
          className="ring-2 ring-[#171B25]"
        />
      ))}
      {remaining > 0 && (
        <div className="h-7 w-7 rounded-full bg-[#1D2230] border border-[#292F3D] ring-2 ring-[#171B25] flex items-center justify-center text-[11px] font-medium text-[#C5CAD6]">
          +{remaining}
        </div>
      )}
    </div>
  );
}
