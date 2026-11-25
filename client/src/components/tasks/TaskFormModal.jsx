import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
import { workspaceService } from '../../services/workspace.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatDateInput } from '../../utils/date';
import { extractErrorMessage } from '../../utils/format';
import Button from '../ui/Button';
import DatePicker from '../ui/DatePicker';
import Input from '../ui/Input';
import LoadingButton from '../ui/LoadingButton';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';

const schema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  project: z.string().optional(),
  assignee: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  tagsText: z.string().optional(),
  recurrenceFrequency: z.enum(['NONE', 'DAILY', 'WEEKLY', 'MONTHLY']),
  recurrenceInterval: z.coerce.number().int().min(1).max(365).default(1),
});

export default function TaskFormModal({
  open,
  onClose,
  defaultStatus = 'TODO',
  defaultProjectId = '',
  defaultDueDate = '',
  taskToEdit = null,
}) {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const { data: projectsData } = useQuery({
    queryKey: ['projects', activeWorkspaceId, { archived: false, limit: 100 }],
    enabled: Boolean(open && activeWorkspaceId),
    queryFn: () => projectService.list({ archived: false, limit: 100 }),
  });

  const { data: membersData } = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId],
    enabled: Boolean(open && activeWorkspaceId),
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      status: defaultStatus,
      priority: 'MEDIUM',
      project: defaultProjectId,
      assignee: '',
      startDate: '',
      dueDate: defaultDueDate,
      tagsText: '',
      recurrenceFrequency: 'NONE',
      recurrenceInterval: 1,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (taskToEdit) {
      reset({
        title: taskToEdit.title || '',
        description: taskToEdit.description || '',
        status: taskToEdit.status || 'TODO',
        priority: taskToEdit.priority || 'MEDIUM',
        project: taskToEdit.project?._id || taskToEdit.project || '',
        assignee: taskToEdit.assignee?._id || taskToEdit.assignee || '',
        startDate: formatDateInput(taskToEdit.startDate),
        dueDate: formatDateInput(taskToEdit.dueDate),
        tagsText: (taskToEdit.tags || []).join(', '),
        recurrenceFrequency: taskToEdit.recurrence?.frequency || 'NONE',
        recurrenceInterval: taskToEdit.recurrence?.interval || 1,
      });
    } else {
      reset({
        title: '',
        description: '',
        status: defaultStatus,
        priority: 'MEDIUM',
        project: defaultProjectId || '',
        assignee: '',
        startDate: '',
        dueDate: defaultDueDate || '',
        tagsText: '',
        recurrenceFrequency: 'NONE',
        recurrenceInterval: 1,
      });
    }
  }, [open, taskToEdit, defaultStatus, defaultProjectId, defaultDueDate, reset]);

  const mutation = useMutation({
    mutationFn: async (values) => {
      const tags = (values.tagsText || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);

      const payload = {
        title: values.title,
        description: values.description || '',
        status: values.status,
        priority: values.priority,
        project: values.project || null,
        assignee: values.assignee || null,
        startDate: values.startDate || null,
        dueDate: values.dueDate || null,
        tags,
        recurrence: {
          enabled: values.recurrenceFrequency !== 'NONE',
          frequency: values.recurrenceFrequency,
          interval: Number(values.recurrenceInterval) || 1,
        },
      };

      if (taskToEdit?._id) {
        return taskService.update(taskToEdit._id, payload);
      }
      return taskService.create(payload);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['calendar'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
      ]);
      if (taskToEdit?._id) {
        await queryClient.invalidateQueries({ queryKey: ['task', taskToEdit._id] });
      }
      addToast({
        title: taskToEdit ? 'Task updated' : 'Task created',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      addToast({
        title: 'Failed to save task',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    },
  });

  const projects = projectsData?.items || [];
  const members = membersData || [];
  const recurrenceFreq = watch('recurrenceFrequency');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={taskToEdit ? 'Edit Task' : 'Create New Task'}
      description="Tasks are automatically scoped to your active workspace."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <LoadingButton
            loading={mutation.isPending}
            onClick={handleSubmit((vals) => mutation.mutate(vals))}
          >
            {taskToEdit ? 'Save Changes' : 'Create Task'}
          </LoadingButton>
        </>
      }
    >
      <form
        onSubmit={handleSubmit((vals) => mutation.mutate(vals))}
        className="space-y-4"
        noValidate
      >
        <Input
          label="Title"
          placeholder="e.g. Finalize API authentication flow"
          error={errors.title?.message}
          {...register('title')}
        />

        <Textarea
          label="Description"
          placeholder="Add context, acceptance criteria, or notes..."
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Status"
            options={[
              { value: 'TODO', label: 'To Do' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'IN_REVIEW', label: 'In Review' },
              { value: 'COMPLETED', label: 'Completed' },
            ]}
            {...register('status')}
          />
          <Select
            label="Priority"
            options={[
              { value: 'LOW', label: 'Low' },
              { value: 'MEDIUM', label: 'Medium' },
              { value: 'HIGH', label: 'High' },
              { value: 'URGENT', label: 'Urgent' },
            ]}
            {...register('priority')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Project"
            placeholder="No project"
            options={projects.map((p) => ({ value: p._id, label: p.name }))}
            {...register('project')}
          />
          <Select
            label="Assignee"
            placeholder="Unassigned"
            options={members
              .filter((m) => m.user)
              .map((m) => ({ value: m.user._id, label: `${m.user.name} (${m.role})` }))}
            {...register('assignee')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DatePicker label="Start Date" {...register('startDate')} />
          <DatePicker label="Due Date" {...register('dueDate')} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <Input
              label="Tags (comma-separated)"
              placeholder="backend, security"
              {...register('tagsText')}
            />
          </div>
          <Select
            label="Recurrence"
            options={[
              { value: 'NONE', label: 'Does not repeat' },
              { value: 'DAILY', label: 'Daily' },
              { value: 'WEEKLY', label: 'Weekly' },
              { value: 'MONTHLY', label: 'Monthly' },
            ]}
            {...register('recurrenceFrequency')}
          />
          <Input
            label="Repeat Interval"
            type="number"
            min={1}
            max={365}
            disabled={recurrenceFreq === 'NONE'}
            {...register('recurrenceInterval')}
          />
        </div>
      </form>
    </Modal>
  );
}
