import type { TaskWithDetails } from '../lib/supabase';
import { Calendar, User, Tag, CheckCircle2, Circle, Clock } from 'lucide-react';

type Props = {
  task: TaskWithDetails;
  onClick: () => void;
};

export default function TaskCard({ task, onClick }: Props) {
  const statusConfig = {
    pending: { icon: Circle, label: 'Pendente', color: 'text-slate-400' },
    in_progress: { icon: Clock, label: 'Em Andamento', color: 'text-blue-500' },
    completed: { icon: CheckCircle2, label: 'Concluída', color: 'text-green-500' },
    cancelled: { icon: Circle, label: 'Cancelada', color: 'text-red-400' }
  };

  const config = statusConfig[task.status];
  const StatusIcon = config.icon;

  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg p-3 transition-colors group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h4 className="font-medium text-slate-800 group-hover:text-blue-600 transition-colors flex-1">
          {task.title}
        </h4>
        <StatusIcon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${config.color}`} />
      </div>

      {task.description && (
        <p className="text-sm text-slate-600 mb-2 line-clamp-2">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        {task.category && (
          <div className="flex items-center gap-1">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: task.category.color }}
            />
            <span>{task.category.name}</span>
          </div>
        )}

        {task.assigned_member && (
          <div className="flex items-center gap-1">
            <User className="w-3 h-3" />
            <span>{task.assigned_member.name}</span>
          </div>
        )}

        {task.due_date && (
          <div className={`flex items-center gap-1 ${isOverdue ? 'text-red-600 font-medium' : ''}`}>
            <Calendar className="w-3 h-3" />
            <span>{new Date(task.due_date).toLocaleDateString('pt-BR')}</span>
          </div>
        )}

        <span className="ml-auto text-[10px] px-2 py-0.5 bg-slate-200 rounded">
          {task.task_type === 'routine' ? 'Rotina' : 'Projeto'}
        </span>
      </div>
    </button>
  );
}
