import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Subtask, TeamMember } from '../lib/supabase';
import { Plus, CheckCircle2, Circle, Trash2, GripVertical } from 'lucide-react';

type Props = {
  taskId: string;
  members: TeamMember[];
};

export default function SubtasksManager({ taskId, members }: Props) {
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSubtasks();
  }, [taskId]);

  async function loadSubtasks() {
    const { data } = await supabase
      .from('subtasks')
      .select('*, assigned_member:team_members(*)' )
      .eq('parent_task_id', taskId)
      .order('order_index');

    if (data) setSubtasks(data);
  }

  async function addSubtask() {
    if (!newSubtask.trim()) return;

    setLoading(true);
    const maxOrder = Math.max(...subtasks.map(s => s.order_index), -1);

    const { error } = await supabase.from('subtasks').insert({
      parent_task_id: taskId,
      title: newSubtask,
      order_index: maxOrder + 1
    });

    if (!error) {
      setNewSubtask('');
      loadSubtasks();
    }
    setLoading(false);
  }

  async function toggleSubtask(subtask: Subtask) {
    const newStatus = subtask.status === 'completed' ? 'pending' : 'completed';

    await supabase
      .from('subtasks')
      .update({
        status: newStatus,
        completed_at: newStatus === 'completed' ? new Date().toISOString() : null
      })
      .eq('id', subtask.id);

    loadSubtasks();
  }

  async function deleteSubtask(id: string) {
    if (!confirm('Deseja excluir esta subtarefa?')) return;

    await supabase.from('subtasks').delete().eq('id', id);
    loadSubtasks();
  }

  async function updateAssignment(subtaskId: string, memberId: string) {
    await supabase
      .from('subtasks')
      .update({ assigned_to: memberId || null })
      .eq('id', subtaskId);

    loadSubtasks();
  }

  const completedCount = subtasks.filter(s => s.status === 'completed').length;
  const progress = subtasks.length > 0 ? (completedCount / subtasks.length) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-800">Subtarefas</h3>
          <p className="text-sm text-slate-500">
            {completedCount} de {subtasks.length} concluídas
          </p>
        </div>
        {subtasks.length > 0 && (
          <div className="text-sm font-medium text-slate-700">
            {Math.round(progress)}%
          </div>
        )}
      </div>

      {subtasks.length > 0 && (
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div className="space-y-2">
        {subtasks.map(subtask => (
          <div
            key={subtask.id}
            className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg group hover:bg-slate-100 transition-colors"
          >
            <GripVertical className="w-4 h-4 text-slate-400 mt-1 cursor-move flex-shrink-0" />

            <button
              onClick={() => toggleSubtask(subtask)}
              className="flex-shrink-0 mt-0.5"
            >
              {subtask.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              ) : (
                <Circle className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              )}
            </button>

            <div className="flex-1 min-w-0">
              <p
                className={`text-sm ${
                  subtask.status === 'completed'
                    ? 'text-slate-500 line-through'
                    : 'text-slate-800'
                }`}
              >
                {subtask.title}
              </p>
              {subtask.description && (
                <p className="text-xs text-slate-500 mt-1">{subtask.description}</p>
              )}

              <select
                value={subtask.assigned_to || ''}
                onChange={(e) => updateAssignment(subtask.id, e.target.value)}
                className="mt-2 text-xs px-2 py-1 border border-slate-300 rounded bg-white"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="">Não atribuído</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => deleteSubtask(subtask.id)}
              className="flex-shrink-0 p-1 text-red-600 hover:bg-red-100 rounded opacity-0 group-hover:opacity-100 transition-all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newSubtask}
          onChange={(e) => setNewSubtask(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addSubtask()}
          placeholder="Adicionar subtarefa..."
          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          onClick={addSubtask}
          disabled={loading || !newSubtask.trim()}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Adicionar
        </button>
      </div>
    </div>
  );
}
