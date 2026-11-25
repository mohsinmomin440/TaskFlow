export const TASK_STATUSES = {
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  IN_REVIEW: 'IN_REVIEW',
  COMPLETED: 'COMPLETED',
};

export const TASK_STATUS_META = {
  TODO: {
    label: 'To Do',
    color: '#9299AA',
    bg: 'bg-[#9299AA]/15',
    text: 'text-[#C5CAD6]',
    border: 'border-[#9299AA]/30',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    color: '#5B8CFF',
    bg: 'bg-[#5B8CFF]/15',
    text: 'text-[#89ACFF]',
    border: 'border-[#5B8CFF]/35',
  },
  IN_REVIEW: {
    label: 'In Review',
    color: '#F59E0B',
    bg: 'bg-[#F59E0B]/15',
    text: 'text-[#FBBF24]',
    border: 'border-[#F59E0B]/35',
  },
  COMPLETED: {
    label: 'Completed',
    color: '#22C55E',
    bg: 'bg-[#22C55E]/15',
    text: 'text-[#4ADE80]',
    border: 'border-[#22C55E]/35',
  },
};

export const TASK_PRIORITIES = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
};

export const TASK_PRIORITY_META = {
  LOW: {
    label: 'Low',
    color: '#9299AA',
    bg: 'bg-[#9299AA]/15',
    text: 'text-[#B5BCCB]',
    border: 'border-[#9299AA]/30',
  },
  MEDIUM: {
    label: 'Medium',
    color: '#5B8CFF',
    bg: 'bg-[#5B8CFF]/15',
    text: 'text-[#89ACFF]',
    border: 'border-[#5B8CFF]/35',
  },
  HIGH: {
    label: 'High',
    color: '#F59E0B',
    bg: 'bg-[#F59E0B]/15',
    text: 'text-[#FBBF24]',
    border: 'border-[#F59E0B]/35',
  },
  URGENT: {
    label: 'Urgent',
    color: '#EF4444',
    bg: 'bg-[#EF4444]/15',
    text: 'text-[#F87171]',
    border: 'border-[#EF4444]/35',
  },
};

export const PROJECT_STATUSES = {
  PLANNING: 'PLANNING',
  ACTIVE: 'ACTIVE',
  ON_HOLD: 'ON_HOLD',
  COMPLETED: 'COMPLETED',
  ARCHIVED: 'ARCHIVED',
};

export const PROJECT_STATUS_META = {
  PLANNING: {
    label: 'Planning',
    bg: 'bg-[#8B7CFF]/15',
    text: 'text-[#B3A8FF]',
    border: 'border-[#8B7CFF]/35',
  },
  ACTIVE: {
    label: 'Active',
    bg: 'bg-[#22C55E]/15',
    text: 'text-[#4ADE80]',
    border: 'border-[#22C55E]/35',
  },
  ON_HOLD: {
    label: 'On Hold',
    bg: 'bg-[#F59E0B]/15',
    text: 'text-[#FBBF24]',
    border: 'border-[#F59E0B]/35',
  },
  COMPLETED: {
    label: 'Completed',
    bg: 'bg-[#5B8CFF]/15',
    text: 'text-[#89ACFF]',
    border: 'border-[#5B8CFF]/35',
  },
  ARCHIVED: {
    label: 'Archived',
    bg: 'bg-[#9299AA]/15',
    text: 'text-[#9299AA]',
    border: 'border-[#9299AA]/30',
  },
};

export const WORKSPACE_ROLES = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
};

export const DEFAULT_KANBAN_COLUMNS = [
  { key: 'TODO', label: 'To Do', wipLimit: null },
  { key: 'IN_PROGRESS', label: 'In Progress', wipLimit: null },
  { key: 'IN_REVIEW', label: 'In Review', wipLimit: null },
  { key: 'COMPLETED', label: 'Completed', wipLimit: null },
];
