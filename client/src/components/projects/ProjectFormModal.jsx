import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectService } from '../../services/project.service';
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

const COLORS = ['#8B7CFF', '#5B8CFF', '#22C55E', '#F59E0B', '#EC4899', '#06B6D4'];

const schema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100),
  key: z.string().trim().max(10).optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
});

export default function ProjectFormModal({ open, onClose, projectToEdit = null }) {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const { data: members = [] } = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId],
    enabled: Boolean(open && activeWorkspaceId),
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      key: '',
      description: '',
      status: 'ACTIVE',
      color: '#8B7CFF',
      startDate: '',
      dueDate: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (projectToEdit) {
      reset({
        name: projectToEdit.name || '',
        key: projectToEdit.key || '',
        description: projectToEdit.description || '',
        status: projectToEdit.status || 'ACTIVE',
        color: projectToEdit.color || '#8B7CFF',
        startDate: formatDateInput(projectToEdit.startDate),
        dueDate: formatDateInput(projectToEdit.dueDate),
      });
    } else {
      reset({
        name: '',
        key: '',
        description: '',
        status: 'ACTIVE',
        color: '#8B7CFF',
        startDate: '',
        dueDate: '',
      });
    }
  }, [open, projectToEdit, reset]);

  const mutation = useMutation({
    mutationFn: async (values) => {
      const payload = {
        ...values,
        key: values.key || undefined,
        startDate: values.startDate || null,
        dueDate: values.dueDate || null,
        members: members.map((m) => m.user?._id).filter(Boolean),
      };
      if (projectToEdit?._id) {
        return projectService.update(projectToEdit._id, payload);
      }
      return projectService.create(payload);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
      ]);
      if (projectToEdit?._id) {
        await queryClient.invalidateQueries({ queryKey: ['project', projectToEdit._id] });
      }
      addToast({
        title: projectToEdit ? 'Project updated' : 'Project created',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      addToast({
        title: 'Could not save project',
        message: extractErrorMessage(err),
        variant: 'error',
      });
    },
  });

  const selectedColor = watch('color');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={projectToEdit ? 'Edit Project' : 'Create Project'}
      description="Organize tasks, milestones, and team members around a dedicated goal."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <LoadingButton
            loading={mutation.isPending}
            onClick={handleSubmit((vals) => mutation.mutate(vals))}
          >
            {projectToEdit ? 'Save Project' : 'Create Project'}
          </LoadingButton>
        </>
      }
    >
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <Input
              label="Project Name"
              placeholder="e.g. Core Platform v2"
              error={errors.name?.message}
              {...register('name')}
            />
          </div>
          <Input label="Key" placeholder="CORE" maxLength={10} {...register('key')} />
        </div>

        <Textarea
          label="Description"
          placeholder="Outline project scope and deliverables..."
          {...register('description')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Status"
            options={[
              { value: 'PLANNING', label: 'Planning' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'ON_HOLD', label: 'On Hold' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'ARCHIVED', label: 'Archived' },
            ]}
            {...register('status')}
          />
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#C5CAD6]">Accent Color</span>
            <div className="flex items-center gap-2 h-10">
              {COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  onClick={() => setValue('color', hex)}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    selectedColor === hex
                      ? 'ring-2 ring-white scale-110'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DatePicker label="Start Date" {...register('startDate')} />
          <DatePicker label="Target Deadline" {...register('dueDate')} />
        </div>
      </form>
    </Modal>
  );
}
