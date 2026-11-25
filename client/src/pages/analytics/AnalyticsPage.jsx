import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import PriorityDistributionChart from '../../components/dashboard/PriorityDistributionChart';
import StatCard from '../../components/dashboard/StatCard';
import Avatar from '../../components/ui/Avatar';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import DatePicker from '../../components/ui/DatePicker';
import ErrorState from '../../components/ui/ErrorState';
import LoadingButton from '../../components/ui/LoadingButton';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../../components/ui/Table';
import { projectService } from '../../services/project.service';
import { analyticsService } from '../../services/workspaceExtras.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { extractErrorMessage } from '../../utils/format';

export default function AnalyticsPage() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const addToast = useUiStore((s) => s.addToast);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [projectId, setProjectId] = useState('');
  const [exporting, setExporting] = useState(false);

  const filters = {
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    ...(projectId ? { projectId } : {}),
  };

  const projectsQuery = useQuery({
    queryKey: ['projects', activeWorkspaceId, { archived: false, limit: 100 }],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => projectService.list({ archived: false, limit: 100 }),
  });

  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview', activeWorkspaceId, filters],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => analyticsService.getOverview(filters),
  });

  const productivityQuery = useQuery({
    queryKey: ['analytics', 'productivity', activeWorkspaceId, filters],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => analyticsService.getProductivity(filters),
  });

  const projectPerfQuery = useQuery({
    queryKey: ['analytics', 'projects', activeWorkspaceId, filters],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => analyticsService.getProjects(filters),
  });

  const workloadQuery = useQuery({
    queryKey: ['analytics', 'workload', activeWorkspaceId, filters],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => analyticsService.getWorkload(filters),
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await analyticsService.exportCsv(filters);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taskflow-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      addToast({ title: 'Analytics CSV exported', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Export failed', message: extractErrorMessage(err), variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (overviewQuery.isError) {
    return (
      <ErrorState
        title="Unable to load analytics"
        description={extractErrorMessage(overviewQuery.error)}
        onRetry={overviewQuery.refetch}
      />
    );
  }

  const overview = overviewQuery.data || {};
  const productivity = productivityQuery.data || { daily: [], monthly: [] };
  const projectPerf = projectPerfQuery.data || [];
  const workload = workloadQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F6FA]">Analytics & Reports</h1>
          <p className="text-sm text-[#9299AA]">
            Real-time metrics computed directly from MongoDB workspace records.
          </p>
        </div>

        <LoadingButton loading={exporting} onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          Export CSV
        </LoadingButton>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-[#171B25] border border-[#292F3D] p-4">
        <DatePicker
          label="From Date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <DatePicker label="To Date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <Select
          label="Project Scope"
          placeholder="All Projects"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          options={(projectsQuery.data?.items || []).map((p) => ({ value: p._id, label: p.name }))}
        />
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Tasks" value={overview.totalTasks ?? 0} />
        <StatCard title="Completed Tasks" value={overview.completedTasks ?? 0} />
        <StatCard title="Pending Tasks" value={overview.pendingTasks ?? 0} />
        <StatCard title="Overdue Tasks" value={overview.overdueTasks ?? 0} />
        <StatCard
          title="Completion Rate"
          value={`${overview.completionPercentage ?? 0}%`}
          subtitle="Across selected range"
        />
      </div>

      {/* Productivity & Priority */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Productivity Trend</CardTitle>
              <CardDescription>Daily task creation vs completion</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={productivity.daily || []}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#292F3D" />
                  <XAxis dataKey="date" stroke="#9299AA" fontSize={11} tickLine={false} />
                  <YAxis allowDecimals={false} stroke="#9299AA" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1D2230',
                      borderColor: '#292F3D',
                      borderRadius: '10px',
                      color: '#F5F6FA',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="created" name="Created" fill="#5B8CFF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#8B7CFF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <PriorityDistributionChart data={overview.priorityDistribution || []} />
      </div>

      {/* Monthly + Project Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Monthly Productivity</CardTitle>
              <CardDescription>Aggregated monthly velocity</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={productivity.monthly || []}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#292F3D" />
                  <XAxis dataKey="month" stroke="#9299AA" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#9299AA" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1D2230',
                      borderColor: '#292F3D',
                      borderRadius: '10px',
                      color: '#F5F6FA',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="created" name="Created" fill="#5B8CFF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#22C55E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Project Performance</CardTitle>
              <CardDescription>Completion rate and overdue items per project</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Total</TableHeaderCell>
                  <TableHeaderCell>Done</TableHeaderCell>
                  <TableHeaderCell>Overdue</TableHeaderCell>
                  <TableHeaderCell>Rate</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {!projectPerf.length ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-xs text-[#9299AA]">
                      No project metrics yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  projectPerf.map((p) => (
                    <TableRow key={p.projectId}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.totalTasks}</TableCell>
                      <TableCell className="text-[#4ADE80]">{p.completedTasks}</TableCell>
                      <TableCell className="text-[#F87171]">{p.overdueTasks}</TableCell>
                      <TableCell className="font-semibold">{p.completionRate}%</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Team Workload */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Team Workload & Individual Productivity</CardTitle>
            <CardDescription>Task distribution across workspace members</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Member</TableHeaderCell>
                <TableHeaderCell>Role</TableHeaderCell>
                <TableHeaderCell>Assigned</TableHeaderCell>
                <TableHeaderCell>In Progress</TableHeaderCell>
                <TableHeaderCell>Completed</TableHeaderCell>
                <TableHeaderCell>Overdue</TableHeaderCell>
                <TableHeaderCell>Completion Rate</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {workload.map((member) => (
                <TableRow key={member.userId}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Avatar name={member.name} src={member.avatar} size="xs" />
                      <div>
                        <p className="text-xs font-semibold text-[#F5F6FA]">{member.name}</p>
                        <p className="text-[11px] text-[#9299AA]">{member.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">{member.role}</TableCell>
                  <TableCell>{member.assignedTasks}</TableCell>
                  <TableCell className="text-[#89ACFF]">{member.inProgressTasks}</TableCell>
                  <TableCell className="text-[#4ADE80]">{member.completedTasks}</TableCell>
                  <TableCell className="text-[#F87171]">{member.overdueTasks}</TableCell>
                  <TableCell className="font-semibold">{member.completionRate}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
