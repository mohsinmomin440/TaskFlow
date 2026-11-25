import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

const PRIORITY_COLORS = {
  LOW: '#9299AA',
  MEDIUM: '#5B8CFF',
  HIGH: '#F59E0B',
  URGENT: '#EF4444',
};

export default function PriorityDistributionChart({ data = [] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Priority Distribution</CardTitle>
          <CardDescription>Breakdown across active workspace tasks</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="h-56 flex items-center justify-center text-xs text-[#9299AA]">
            Create tasks to view priority distribution.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="priority"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={4}
                  >
                    {data.map((entry) => (
                      <Cell
                        key={entry.priority}
                        fill={PRIORITY_COLORS[entry.priority] || '#8B7CFF'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1D2230',
                      borderColor: '#292F3D',
                      borderRadius: '10px',
                      color: '#F5F6FA',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2.5">
              {data.map((entry) => (
                <div key={entry.priority} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-[#C5CAD6]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: PRIORITY_COLORS[entry.priority] }}
                    />
                    {entry.priority}
                  </span>
                  <span className="font-semibold text-[#F5F6FA]">
                    {entry.count} ({Math.round((entry.count / total) * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
