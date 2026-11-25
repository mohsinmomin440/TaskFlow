import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { taskService } from '../../services/task.service';
import { attachmentService } from '../../services/workspaceExtras.service';
import { workspaceService } from '../../services/workspace.service';
import { projectService } from '../../services/project.service';
import { useUiStore } from '../../store/uiStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { formatDate, formatRelative } from '../../utils/date';
import { extractErrorMessage, formatFileSize } from '../../utils/format';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import Drawer from '../ui/Drawer';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import LoadingButton from '../ui/LoadingButton';
import Select from '../ui/Select';
import Skeleton from '../ui/Skeleton';
import { TaskPriorityBadge, TaskStatusBadge } from './TaskBadges';

export function TaskDetailContent({ taskId, onDeleted, compactHeader = false }) {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const {
    data: task,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['task', taskId],
    enabled: Boolean(taskId && activeWorkspaceId),
    queryFn: () => taskService.getById(taskId),
  });

  const { data: members = [] } = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects', activeWorkspaceId, { archived: false, limit: 100 }],
    enabled: Boolean(activeWorkspaceId),
    queryFn: () => projectService.list({ archived: false, limit: 100 }),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['task', taskId] }),
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['projects'] }),
      queryClient.invalidateQueries({ queryKey: ['calendar'] }),
      queryClient.invalidateQueries({ queryKey: ['analytics'] }),
    ]);
  };

  const updateMutation = useMutation({
    mutationFn: (payload) => taskService.update(taskId, payload),
    onSuccess: invalidateAll,
    onError: (err) =>
      addToast({ title: 'Update failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const duplicateMutation = useMutation({
    mutationFn: () => taskService.duplicate(taskId),
    onSuccess: async () => {
      await invalidateAll();
      addToast({ title: 'Task duplicated', variant: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Duplicate failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => taskService.remove(taskId),
    onSuccess: async () => {
      setConfirmDeleteOpen(false);
      await invalidateAll();
      addToast({ title: 'Task deleted', variant: 'success' });
      onDeleted?.();
    },
    onError: (err) =>
      addToast({ title: 'Delete failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const addSubtaskMutation = useMutation({
    mutationFn: (title) => taskService.addSubtask(taskId, { title }),
    onSuccess: async () => {
      setSubtaskTitle('');
      await invalidateAll();
    },
    onError: (err) =>
      addToast({
        title: 'Could not add subtask',
        message: extractErrorMessage(err),
        variant: 'error',
      }),
  });

  const toggleSubtaskMutation = useMutation({
    mutationFn: ({ subtaskId, completed }) =>
      taskService.updateSubtask(taskId, subtaskId, { completed }),
    onSuccess: invalidateAll,
  });

  const deleteSubtaskMutation = useMutation({
    mutationFn: (subtaskId) => taskService.removeSubtask(taskId, subtaskId),
    onSuccess: invalidateAll,
  });

  const commentMutation = useMutation({
    mutationFn: ({ body, parentComment }) =>
      taskService.addComment(taskId, { body, parentComment }),
    onSuccess: async () => {
      setCommentBody('');
      setReplyTo(null);
      await invalidateAll();
    },
    onError: (err) =>
      addToast({
        title: 'Could not post comment',
        message: extractErrorMessage(err),
        variant: 'error',
      }),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => attachmentService.upload(taskId, file),
    onSuccess: async () => {
      await invalidateAll();
      addToast({ title: 'Attachment uploaded', variant: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Upload failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const deleteAttachmentMutation = useMutation({
    mutationFn: (attachmentId) => attachmentService.remove(attachmentId),
    onSuccess: async () => {
      await invalidateAll();
      addToast({ title: 'Attachment deleted', variant: 'info' });
    },
    onError: (err) =>
      addToast({ title: 'Delete failed', message: extractErrorMessage(err), variant: 'error' }),
  });

  const handleDownloadAttachment = async (att) => {
    try {
      const blob = await attachmentService.download(att._id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = att.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      addToast({ title: 'Download failed', message: extractErrorMessage(err), variant: 'error' });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !task) {
    return (
      <ErrorState
        title="Could not load task"
        description={extractErrorMessage(error, 'Task might have been removed.')}
        onRetry={refetch}
      />
    );
  }

  const completedSubtasks = (task.subtasks || []).filter((s) => s.completed).length;
  const subtaskTotal = (task.subtasks || []).length;
  const comments = task.comments || [];
  const rootComments = comments.filter((c) => !c.parentComment);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parentComment) {
      const key = String(c.parentComment);
      acc[key] = acc[key] || [];
      acc[key].push(c);
    }
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TaskStatusBadge status={task.status} />
            <TaskPriorityBadge priority={task.priority} />
            {task.isArchived && <Badge variant="warning">Archived</Badge>}
            {task.recurrence?.enabled && (
              <Badge variant="primary">Repeats {task.recurrence.frequency.toLowerCase()}</Badge>
            )}
          </div>
          <h2 className="text-xl font-semibold text-[#F5F6FA] break-words">{task.title}</h2>
          {task.description && (
            <p className="text-sm text-[#C5CAD6] whitespace-pre-wrap leading-relaxed">
              {task.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compactHeader && (
            <Link to={`/tasks/${task._id}`}>
              <Button variant="secondary" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                Full Page
              </Button>
            </Link>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => duplicateMutation.mutate()}
            disabled={duplicateMutation.isPending}
          >
            <Copy className="h-3.5 w-3.5" />
            Duplicate
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => updateMutation.mutate({ isArchived: !task.isArchived })}
          >
            {task.isArchived ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
              </>
            ) : (
              <>
                <Archive className="h-3.5 w-3.5" />
                Archive
              </>
            )}
          </Button>
          <Button variant="danger" size="sm" onClick={() => setConfirmDeleteOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Metadata Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl bg-[#171B25] border border-[#292F3D] p-4">
        <Select
          label="Status"
          value={task.status}
          onChange={(e) => updateMutation.mutate({ status: e.target.value })}
          options={[
            { value: 'TODO', label: 'To Do' },
            { value: 'IN_PROGRESS', label: 'In Progress' },
            { value: 'IN_REVIEW', label: 'In Review' },
            { value: 'COMPLETED', label: 'Completed' },
          ]}
        />
        <Select
          label="Priority"
          value={task.priority}
          onChange={(e) => updateMutation.mutate({ priority: e.target.value })}
          options={[
            { value: 'LOW', label: 'Low' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'HIGH', label: 'High' },
            { value: 'URGENT', label: 'Urgent' },
          ]}
        />
        <Select
          label="Assignee"
          value={task.assignee?._id || ''}
          placeholder="Unassigned"
          onChange={(e) => updateMutation.mutate({ assignee: e.target.value || null })}
          options={members
            .filter((m) => m.user)
            .map((m) => ({ value: m.user._id, label: m.user.name }))}
        />
        <Select
          label="Project"
          value={task.project?._id || ''}
          placeholder="No Project"
          onChange={(e) => updateMutation.mutate({ project: e.target.value || null })}
          options={(projectsData?.items || []).map((p) => ({ value: p._id, label: p.name }))}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[#9299AA]">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          Due: <strong className="text-[#F5F6FA]">{formatDate(task.dueDate)}</strong>
        </span>
        <span>
          Created by <strong className="text-[#F5F6FA]">{task.creator?.name || 'Member'}</strong>{' '}
          {formatRelative(task.createdAt)}
        </span>
        {task.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {task.tags.map((tag) => (
              <Badge key={tag} variant="primary">
                #{tag}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Subtasks */}
      <section className="rounded-xl bg-[#171B25] border border-[#292F3D] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#F5F6FA]">
            Subtasks {subtaskTotal > 0 && `(${completedSubtasks}/${subtaskTotal})`}
          </h3>
          {subtaskTotal > 0 && (
            <span className="text-xs text-[#9299AA]">
              {Math.round((completedSubtasks / subtaskTotal) * 100)}% complete
            </span>
          )}
        </div>

        {subtaskTotal > 0 && (
          <div className="h-1.5 w-full rounded-full bg-[#11141C] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8B7CFF] to-[#5B8CFF] transition-all"
              style={{ width: `${Math.round((completedSubtasks / subtaskTotal) * 100)}%` }}
            />
          </div>
        )}

        <div className="space-y-2">
          {(task.subtasks || []).map((st) => (
            <div
              key={st._id}
              className="flex items-center justify-between gap-2 rounded-lg bg-[#11141C] border border-[#292F3D] px-3 py-2"
            >
              <button
                type="button"
                onClick={() =>
                  toggleSubtaskMutation.mutate({ subtaskId: st._id, completed: !st.completed })
                }
                className="flex items-center gap-2.5 text-left flex-1 min-w-0"
              >
                <span
                  className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                    st.completed
                      ? 'bg-[#22C55E] border-[#22C55E] text-[#0B0D12]'
                      : 'border-[#363E52]'
                  }`}
                >
                  {st.completed && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <span
                  className={`text-sm truncate ${
                    st.completed ? 'line-through text-[#687083]' : 'text-[#F5F6FA]'
                  }`}
                >
                  {st.title}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Remove subtask ${st.title}`}
                onClick={() => deleteSubtaskMutation.mutate(st._id)}
                className="text-[#687083] hover:text-[#F87171] p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!subtaskTitle.trim()) return;
            addSubtaskMutation.mutate(subtaskTitle.trim());
          }}
          className="flex items-center gap-2"
        >
          <Input
            placeholder="Add a subtask..."
            value={subtaskTitle}
            onChange={(e) => setSubtaskTitle(e.target.value)}
          />
          <LoadingButton
            type="submit"
            size="md"
            variant="secondary"
            loading={addSubtaskMutation.isPending}
            disabled={!subtaskTitle.trim()}
          >
            <Plus className="h-4 w-4" />
            Add
          </LoadingButton>
        </form>
      </section>

      {/* Attachments */}
      <section className="rounded-xl bg-[#171B25] border border-[#292F3D] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#F5F6FA] inline-flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-[#8B7CFF]" />
            Attachments ({task.attachments?.length || 0})
          </h3>
          <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D2230] border border-[#292F3D] px-3 py-1.5 text-xs font-medium text-[#F5F6FA] hover:border-[#8B7CFF]/60 cursor-pointer">
            <Upload className="h-3.5 w-3.5 text-[#8B7CFF]" />
            <span>{uploadMutation.isPending ? 'Uploading...' : 'Upload File'}</span>
            <input
              type="file"
              className="hidden"
              disabled={uploadMutation.isPending}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadMutation.mutate(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {!task.attachments?.length ? (
          <p className="text-xs text-[#9299AA]">No files attached yet (max 5MB per file).</p>
        ) : (
          <div className="space-y-2">
            {task.attachments.map((att) => (
              <div
                key={att._id}
                className="flex items-center justify-between gap-3 rounded-lg bg-[#11141C] border border-[#292F3D] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F5F6FA] truncate">{att.originalName}</p>
                  <p className="text-[11px] text-[#9299AA]">
                    {formatFileSize(att.size)} · {att.uploadedBy?.name || 'Member'} ·{' '}
                    {formatRelative(att.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => handleDownloadAttachment(att)}
                    aria-label={`Download ${att.originalName}`}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => deleteAttachmentMutation.mutate(att._id)}
                    aria-label={`Delete ${att.originalName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#F87171]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Comments */}
      <section className="rounded-xl bg-[#171B25] border border-[#292F3D] p-4 space-y-4">
        <h3 className="text-sm font-semibold text-[#F5F6FA] inline-flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#5B8CFF]" />
          Discussion ({comments.length})
        </h3>

        <div className="space-y-3">
          {!rootComments.length ? (
            <p className="text-xs text-[#9299AA]">No comments yet. Start the conversation below.</p>
          ) : (
            rootComments.map((comment) => {
              const replies = repliesByParent[String(comment._id)] || [];
              return (
                <div key={comment._id} className="space-y-2">
                  <div className="rounded-xl bg-[#11141C] border border-[#292F3D] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={comment.author?.name}
                          src={comment.author?.avatar}
                          size="xs"
                        />
                        <span className="text-xs font-semibold text-[#F5F6FA]">
                          {comment.author?.name}
                        </span>
                        <span className="text-[11px] text-[#687083]">
                          {formatRelative(comment.createdAt)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyTo(comment)}
                        className="text-[11px] text-[#8B7CFF] hover:underline"
                      >
                        Reply
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-[#C5CAD6] whitespace-pre-wrap">
                      {comment.body}
                    </p>
                  </div>

                  {replies.length > 0 && (
                    <div className="pl-6 space-y-2 border-l border-[#292F3D] ml-3">
                      {replies.map((reply) => (
                        <div
                          key={reply._id}
                          className="rounded-xl bg-[#11141C]/80 border border-[#292F3D] p-3"
                        >
                          <div className="flex items-center gap-2">
                            <Avatar
                              name={reply.author?.name}
                              src={reply.author?.avatar}
                              size="xs"
                            />
                            <span className="text-xs font-semibold text-[#F5F6FA]">
                              {reply.author?.name}
                            </span>
                            <span className="text-[11px] text-[#687083]">
                              {formatRelative(reply.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-[#C5CAD6] whitespace-pre-wrap">
                            {reply.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!commentBody.trim()) return;
            commentMutation.mutate({
              body: commentBody.trim(),
              parentComment: replyTo?._id || null,
            });
          }}
          className="space-y-2"
        >
          {replyTo && (
            <div className="flex items-center justify-between rounded-lg bg-[#8B7CFF]/10 border border-[#8B7CFF]/30 px-3 py-1.5 text-xs text-[#B3A8FF]">
              <span>Replying to {replyTo.author?.name}</span>
              <button type="button" onClick={() => setReplyTo(null)} className="hover:underline">
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Input
              placeholder="Write a comment..."
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
            />
            <LoadingButton
              type="submit"
              loading={commentMutation.isPending}
              disabled={!commentBody.trim()}
            >
              <Send className="h-3.5 w-3.5" />
              Post
            </LoadingButton>
          </div>
        </form>
      </section>

      {/* Activity Timeline */}
      <section className="rounded-xl bg-[#171B25] border border-[#292F3D] p-4 space-y-3">
        <h3 className="text-sm font-semibold text-[#F5F6FA]">Activity Timeline</h3>
        {!task.activities?.length ? (
          <p className="text-xs text-[#9299AA]">No activity recorded yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {task.activities.map((act) => (
              <li key={act._id} className="flex items-start gap-2.5 text-xs">
                <Avatar name={act.actor?.name} src={act.actor?.avatar} size="xs" />
                <div className="min-w-0">
                  <p className="text-[#C5CAD6]">{act.summary}</p>
                  <p className="text-[11px] text-[#687083]">{formatRelative(act.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        loading={deleteMutation.isPending}
        title="Delete Task"
        description={`Permanently delete "${task.title}" including its comments and attachments? This cannot be undone.`}
        confirmText="Delete Task"
      />
    </div>
  );
}

export default function TaskDetailsDrawer() {
  const activeTaskDrawerId = useUiStore((s) => s.activeTaskDrawerId);
  const closeTaskDrawer = useUiStore((s) => s.closeTaskDrawer);

  return (
    <Drawer
      open={Boolean(activeTaskDrawerId)}
      onClose={closeTaskDrawer}
      title="Task Details"
      subtitle="Inspect and collaborate in real time"
    >
      {activeTaskDrawerId && (
        <TaskDetailContent taskId={activeTaskDrawerId} compactHeader onDeleted={closeTaskDrawer} />
      )}
    </Drawer>
  );
}
