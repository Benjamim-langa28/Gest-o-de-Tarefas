import { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { TaskWithDetails, ActivityCategory, TeamMember, Project } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { registerTaskCompletionTimesheet } from '../lib/taskCompletion';
import TaskCompletionModal, { CompletionHoursData } from './TaskCompletionModal';

type TaskPriority = 'urgent_important' | 'important_not_urgent' | 'urgent_not_important' | 'neither';
type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
type TaskType = 'routine' | 'project';

interface TaskModalProps {
  task: TaskWithDetails | null;
  categories: ActivityCategory[];
  members: TeamMember[];
  projects?: Project[];
  defaultStatus?: TaskStatus;
  defaultDueDate?: string;
  onClose: () => void;
}

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  urgent_important: 'Urgente e Importante',
  important_not_urgent: 'Importante, Não Urgente',
  urgent_not_important: 'Urgente, Não Importante',
  neither: 'Nem Urgente, Nem Importante',
};

export default function TaskModal({ task, categories, members, projects = [], defaultStatus, defaultDueDate, onClose }: TaskModalProps) {
  const { member } = useAuth();
  const isEditing = Boolean(task?.id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [taskType, setTaskType] = useState<TaskType>('project');
  const [projectId, setProjectId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('important_not_urgent');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [showCompletionPrompt, setShowCompletionPrompt] = useState(false);

  useEffect(() => {
    if (task?.id) {
      setTitle(task.title ?? '');
      setDescription(task.description ?? '');
      setCategoryId(task.category_id ?? '');
      setAssignedTo(task.assigned_to ?? '');
      setDueDate(task.due_date ?? '');
      setTaskType(task.task_type ?? 'project');
      setProjectId(task.project_id ?? '');
      setPriority(task.priority ?? 'important_not_urgent');
      setStatus(task.status ?? 'pending');
    } else {
      setTitle('');
      setDescription('');
      setCategoryId('');
      setAssignedTo('');
      setDueDate(defaultDueDate ?? '');
      setTaskType('project');
      setProjectId('');
      setPriority('important_not_urgent');
      setStatus(defaultStatus ?? 'pending');
    }
    setError('');
  }, [task, defaultStatus, defaultDueDate]);

  async function handleSubmit() {
    if (!title.trim()) {
      setError('O título é obrigatório.');
      return;
    }

    const isBecomingCompleted = status === 'completed' && task?.status !== 'completed';
    if (isBecomingCompleted) {
      setError('');
      setShowCompletionPrompt(true);
      return;
    }

    await saveTask();
  }

  async function saveTask(completionHours?: CompletionHoursData) {
    setSaving(true);
    setError('');

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      category_id: categoryId || null,
      assigned_to: assignedTo || null,
      due_date: dueDate || null,
      task_type: taskType,
      project_id: taskType === 'project' ? (projectId || null) : null,
      priority,
      status,
      completed_at: status === 'completed' ? (task?.completed_at ?? new Date().toISOString()) : null,
    };

    let saveError = null;
    let savedTaskId = task?.id ?? null;

    if (isEditing && task) {
      const { error } = await supabase.from('tasks').update(payload).eq('id', task.id);
      saveError = error;
    } else {
      const { data, error } = await supabase
        .from('tasks')
        .insert({ ...payload, created_by: member?.id ?? null })
        .select('id')
        .single();
      saveError = error;
      savedTaskId = data?.id ?? null;
    }

    if (!saveError && completionHours && savedTaskId && member?.id) {
      const category = categories.find((c) => c.id === categoryId);
      await registerTaskCompletionTimesheet({
        memberId: member.id,
        taskId: savedTaskId,
        taskTitle: title.trim(),
        categoryName: category?.name,
        date: completionHours.date,
        hours: completionHours.hours,
        hadOvertime: completionHours.hadOvertime,
        overtimeHours: completionHours.overtimeHours,
      });
    }

    setSaving(false);

    if (saveError) {
      setError('Não foi possível guardar a tarefa. Tente novamente.');
      return;
    }

    setShowCompletionPrompt(false);
    onClose();
  }

  function cancelCompletion() {
    setShowCompletionPrompt(false);
    setStatus(task?.status ?? 'pending');
  }

  async function handleDelete() {
    if (!task?.id) return;
    if (!confirm('Tem a certeza que deseja eliminar esta tarefa? Esta ação não pode ser desfeita.')) return;

    setDeleting(true);
    const { error } = await supabase.from('tasks').delete().eq('id', task.id);
    setDeleting(false);

    if (error) {
      setError('Não foi possível eliminar a tarefa.');
      return;
    }

    onClose();
  }

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-slate-200 sticky top-0 bg-white rounded-t-xl">
          <h3 className="text-lg font-bold text-slate-900">
            {isEditing ? 'Editar Tarefa' : 'Nova Tarefa'}
          </h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Título *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Fechar contrato com o cliente..."
              autoFocus
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Descrição</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes da tarefa..."
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoria</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Sem categoria</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Responsável</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Não atribuído</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Prazo</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="project">Projeto</option>
                <option value="routine">Rotina</option>
              </select>
            </div>
          </div>

          {taskType === 'project' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Projeto</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Sem projeto</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              {projects.length === 0 && (
                <p className="mt-1 text-xs text-slate-400">Ainda não criaste nenhum projeto. Podes criar um em "Projetos" no menu.</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Prioridade</label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(PRIORITY_LABELS) as TaskPriority[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`text-left px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    priority === p
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {PRIORITY_LABELS[p]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="pending">Pendente</option>
              <option value="in_progress">Em Andamento</option>
              <option value="completed">Concluída</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 p-5 border-t border-slate-200 sticky bottom-0 bg-white rounded-b-xl">
          {isEditing ? (
            <button
              onClick={handleDelete}
              disabled={deleting || saving}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? 'A eliminar...' : 'Eliminar'}
            </button>
          ) : <span />}

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving || deleting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {saving ? 'A guardar...' : isEditing ? 'Guardar Alterações' : 'Criar Tarefa'}
            </button>
          </div>
        </div>
      </div>

      {showCompletionPrompt && (
        <TaskCompletionModal
          taskTitle={title.trim() || 'Tarefa'}
          saving={saving}
          onCancel={cancelCompletion}
          onConfirm={(data) => saveTask(data)}
        />
      )}
    </div>
  );
}
