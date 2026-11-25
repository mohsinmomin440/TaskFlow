import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckSquare, FolderKanban } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import SearchInput from '../ui/SearchInput';

export default function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const debounced = useDebounce(query.trim(), 280);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const openTaskDrawer = useUiStore((s) => s.openTaskDrawer);
  const navigate = useNavigate();
  const containerRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const enabled = Boolean(activeWorkspaceId && debounced.length >= 2);

  const { data, isFetching } = useQuery({
    queryKey: ['global-search', activeWorkspaceId, debounced],
    enabled,
    queryFn: async () => {
      const [tasksRes, projectsRes] = await Promise.all([
        taskService.list({ search: debounced, limit: 5 }),
        projectService.list({ search: debounced, limit: 4 }),
      ]);
      return { tasks: tasksRes.items, projects: projectsRes.items };
    },
  });

  const showDropdown = focused && debounced.length >= 2;

  return (
    <div ref={containerRef} className="relative w-full max-w-sm hidden md:block">
      <div onFocus={() => setFocused(true)}>
        <SearchInput
          value={query}
          onChange={(val) => {
            setQuery(val);
            setFocused(true);
          }}
          placeholder="Search tasks & projects..."
          ariaLabel="Global search"
        />
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 mt-2 rounded-xl bg-[#1D2230] border border-[#292F3D] shadow-card z-50 overflow-hidden max-h-96 overflow-y-auto">
          {isFetching ? (
            <p className="p-3 text-xs text-[#9299AA]">Searching workspace...</p>
          ) : !data?.tasks?.length && !data?.projects?.length ? (
            <p className="p-3 text-xs text-[#9299AA]">No matching tasks or projects found.</p>
          ) : (
            <div className="p-1.5 space-y-2">
              {data?.projects?.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#687083]">
                    Projects
                  </p>
                  {data.projects.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => {
                        setFocused(false);
                        setQuery('');
                        navigate(`/projects/${p._id}`);
                      }}
                      className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-[#F5F6FA] hover:bg-[#292F3D]/70"
                    >
                      <FolderKanban className="h-3.5 w-3.5 text-[#8B7CFF]" />
                      <span className="truncate font-medium">{p.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {data?.tasks?.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#687083]">
                    Tasks
                  </p>
                  {data.tasks.map((t) => (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => {
                        setFocused(false);
                        setQuery('');
                        openTaskDrawer(t._id);
                      }}
                      className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[#F5F6FA] hover:bg-[#292F3D]/70"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <CheckSquare className="h-3.5 w-3.5 text-[#5B8CFF] shrink-0" />
                        <span className="truncate">{t.title}</span>
                      </span>
                      <span className="text-[10px] text-[#9299AA] shrink-0">{t.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
