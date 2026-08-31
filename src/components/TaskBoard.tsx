import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { TaskWithDetails, ActivityCategory, TeamMember } from '../lib/supabase';
import TaskCard from './TaskCard';
import TaskModal from './TaskModal';
import { Plus, AlertCircle, Clock, TrendingUp, Minus } from 'lucide-react';

const CheckCircle2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
  </svg>
);

export default function TaskBoard() {
  const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
  const [categories, setCategories] = useState<ActivityCategory[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDetails | null>(null);
  const { member } = useAuth();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);

    const [tasksRes, categoriesRes, membersRes] = await Promise.all([
      supabase
        .from('tasks')
        .select('*, category:activity_categories(*), assigned_member:team_members!tasks_assigned_to_fkey(*), created_member:team_members!tasks_created_by_fkey(*)')
        .order('created_at', { ascending: false }),
      supabase.from('activity_categories').select('*').order('name'),
      supabase.from('team_members').select('*').order('name')
    ]);

    if (tasksRes.data) setTasks(tasksRes.data);
    if (categoriesRes.data) setCategories(categoriesRes.data);
    if (membersRes.data) setMembers(membersRes.data);

    setLoading(false);
  }

  function handleNewTask() {
    setSelectedTask(null);
    setIsModalOpen(true);
  }

  function handleEditTask(task: TaskWithDetails) {
    setSelectedTask(task);
    setIsModalOpen(true);
  }

  function handleCloseModal() {
    setIsModalOpen(false);
    setSelectedTask(null);
    loadData();
  }

  const priorityGroups = {
    urgent_important: {
      title: 'Urgente e Importante',
      subtitle: 'Fazer já',
      icon: AlertCircle,
      color: 'red',
      tasks: tasks.filter(t => t.priority === 'urgent_important' && t.status !== 'completed')
    },
    important_not_urgent: {
      title: 'Importante, Não Urgente',
      subtitle: 'Planejar e agendar',
      icon: TrendingUp,
      color: 'blue',
      tasks: tasks.filter(t => t.priority === 'important_not_urgent' && t.status !== 'completed')
    },
    urgent_not_important: {
      title: 'Urgente, Não Importante',
      subtitle: 'Delegar',
      icon: Clock,
      color: 'orange',
      tasks: tasks.filter(t => t.priority === 'urgent_not_important' && t.status !== 'completed')
    },
    neither: {
      title: 'Nem Urgente, Nem Importante',
      subtitle: 'Avaliar necessidade',
      icon: Minus,
      color: 'slate',
      tasks: tasks.filter(t => t.priority === 'neither' && t.status !== 'completed')
    }
  };

  const completedTasks = tasks.filter(t => t.status === 'completed');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-500">Carregando...</div>
      </div>
    );
  }

  const stats = {
    total: Object.values(priorityGroups).reduce((sum, g) => sum + g.tasks.length, 0),
    completed: completedTasks.length
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Matriz de Eisenhower</h2>
          <p className="text-slate-600 mt-1">Organize e priorize suas atividades por urgência e importância</p>
        </div>
        <button
          onClick={handleNewTask}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-2.5 rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-200 font-medium"
        >
          <Plus className="w-5 h-5" />
          Nova Tarefa
        </button>
      </div>

      <div className="flex gap-4 text-sm">
        <div className="bg-white rounded-lg px-4 py-2 border border-slate-200 font-medium text-slate-700">
          Total: <span className="text-blue-600">{stats.total}</span>
        </div>
        <div className="bg-white rounded-lg px-4 py-2 border border-slate-200 font-medium text-slate-700">
          Concluídas: <span className="text-green-600">{stats.completed}</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {Object.entries(priorityGroups).map(([key, group]) => {
          const Icon = group.icon;
          const colorClasses = {
            red: { bg: 'bg-gradient-to-br from-red-50 to-red-100', border: 'border-red-200', text: 'text-red-700', light: 'bg-red-50' },
            blue: { bg: 'bg-gradient-to-br from-blue-50 to-blue-100', border: 'border-blue-200', text: 'text-blue-700', light: 'bg-blue-50' },
            orange: { bg: 'bg-gradient-to-br from-orange-50 to-orange-100', border: 'border-orange-200', text: 'text-orange-700', light: 'bg-orange-50' },
            slate: { bg: 'bg-gradient-to-br from-slate-50 to-slate-100', border: 'border-slate-200', text: 'text-slate-700', light: 'bg-slate-50' }
          };

          const colors = colorClasses[group.color as keyof typeof colorClasses];

          return (
            <div
              key={key}
              className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all duration-200"
            >
              <div className={`p-4 border-b ${colors.bg} ${colors.border}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${colors.text}`} />
                    <div>
                      <h3 className={`font-semibold ${colors.text}`}>{group.title}</h3>
                      <p className={`text-xs opacity-80 mt-0.5 ${colors.text}`}>{group.subtitle}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold px-2.5 py-1 rounded-full ${colors.light} ${colors.text}`}>{group.tasks.length}</span>
                </div>
              </div>

              <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
                {group.tasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <div className="text-4xl mb-2">✓</div>
                    <p className="text-slate-400 text-sm font-medium text-center">
                      Nenhuma tarefa aqui
                    </p>
                  </div>
                ) : (
                  group.tasks.map(task => (
                    <div
                      key={task.id}
                      onClick={() => handleEditTask(task)}
                      className="transform transition-all duration-200 hover:scale-102"
                    >
                      <TaskCard
                        task={task}
                        onClick={() => handleEditTask(task)}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {completedTasks.length > 0 && (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b bg-gradient-to-r from-green-50 to-green-100 border-green-200">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-green-700 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                Tarefas Concluídas
              </h3>
              <span className="text-sm font-bold text-green-700 bg-green-200 px-2.5 py-1 rounded-full">{completedTasks.length}</span>
            </div>
          </div>
          <div className="p-4">
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {completedTasks.map(task => (
                <div
                  key={task.id}
                  className="opacity-75 hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                >
                  <TaskCard
                    task={task}
                    onClick={() => handleEditTask(task)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <TaskModal
          task={selectedTask}
          categories={categories}
          members={members}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}
