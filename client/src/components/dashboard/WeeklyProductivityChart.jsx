import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

export default function WeeklyProductivityChart({ data = [] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Weekly Productivity</CardTitle>
          <CardDescription>Tasks created vs completed over the last 7 days</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B7CFF" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#8B7CFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="createdFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#5B8CFF" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#5B8CFF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#292F3D" />
              <XAxis dataKey="label" stroke="#9299AA" fontSize={12} tickLine={false} />
              <YAxis allowDecimals={false} stroke="#9299AA" fontSize={12} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1D2230',
                  borderColor: '#292F3D',
                  borderRadius: '10px',
                  color: '#F5F6FA',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed"
                stroke="#8B7CFF"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#completedFill)"
              />
              <Area
                type="monotone"
                dataKey="created"
                name="Created"
                stroke="#5B8CFF"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#createdFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
