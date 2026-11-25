import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

export default function ProjectCompletionChart({ projects = [] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Project Completion</CardTitle>
          <CardDescription>Live completion progress from MongoDB tasks</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {!projects.length ? (
          <p className="py-8 text-center text-xs text-[#9299AA]">
            No active project tasks tracked yet.
          </p>
        ) : (
          <div className="space-y-4">
            {projects.map((p) => (
              <div key={p.projectId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Link
                    to={`/projects/${p.projectId}`}
                    className="font-medium text-[#F5F6FA] hover:text-[#8B7CFF] truncate"
                  >
                    {p.name}
                  </Link>
                  <span className="text-[#9299AA] shrink-0">
                    {p.completed}/{p.total} ({p.completionRate}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#11141C] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${p.completionRate}%`,
                      backgroundColor: p.color || '#8B7CFF',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
