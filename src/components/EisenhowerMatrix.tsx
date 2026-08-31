import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { TaskWithDetails } from '../lib/supabase';
import { CheckCircle2, MoreVertical, ChevronDown, Siren, Target, Handshake, PauseCircle, ListTodo, CalendarDays, AlertCircle } from 'lucide-react';

const EisenhowerMatrix = () => {
  const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCompletedTasks, setExpandedCompletedTasks] = useState(false);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    setLoading(true);
    const { data } = await supabase
      .from('tasks')
      .select('*, category:activity_categories(*), assigned_member:team_members!tasks_assigned_to_fkey(*), created_member:team_members!tasks_created_by_fkey(*)')
      .order('created_at', { ascending: false });

    if (data) setTasks(data);
    setLoading(false);
  }

  const getTasksByPriority = (priority: string) => {
    return tasks.filter(t => t.priority === priority && t.status !== 'completed');
  };

  const completedTasks = tasks.filter(t => t.status === 'completed');
  const activeTasks = tasks.filter(t => t.status === 'pending' || t.status === 'in_progress');
  const overdueTasks = tasks.filter(t => {
    if (!t.due_date || t.status === 'completed') return false;
    return new Date(t.due_date) < new Date();
  });
  const todayTasks = tasks.filter(t => {
    if (!t.due_date || t.status === 'completed') return false;
    const today = new Date().toISOString().split('T')[0];
    return t.due_date.toString().split('T')[0] === today;
  });

  if (loading) {
    return <div className="text-center py-8 text-slate-600">Carregando...</div>;
  }

  const quadrants = [
    { id: 1, title: 'Urgente e Importante', subtitle: 'Executar agora', icon: Siren, color: 'red', priority: 'urgent_important' },
    { id: 2, title: 'Importante, Não Urgente', subtitle: 'Planejar e agendar', icon: Target, color: 'blue', priority: 'important_not_urgent' },
    { id: 3, title: 'Urgente, Não Importante', subtitle: 'Delegar rapidamente', icon: Handshake, color: 'amber', priority: 'urgent_not_important' },
    { id: 4, title: 'Nem Urgente, Nem Importante', subtitle: 'Adiar ou eliminar', icon: PauseCircle, color: 'slate', priority: 'neither' }
  ];

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100">VISÃO DE PRIORIDADES</span>
            <h1 className="text-3xl font-bold tracking-tight">Central de Prioridades</h1>
            <p className="mt-2 text-sm text-slate-300">Uma visão clara para decidir o que executar, agendar, delegar ou adiar.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-slate-200"><span className="font-bold text-white">{activeTasks.length}</span> atividades exigem acompanhamento</div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-8">
        <KPICard icon={<ListTodo className="w-5 h-5" />} value={activeTasks.length} label="Tarefas Ativas" sublabel="Em execução ou pendentes" bgColor="bg-blue-50" textColor="text-blue-700" />
        <KPICard icon={<AlertCircle className="w-5 h-5" />} value={overdueTasks.length} label="Atrasadas" sublabel="Precisam de atenção" bgColor="bg-rose-50" textColor="text-rose-700" />
        <KPICard icon={<CalendarDays className="w-5 h-5" />} value={todayTasks.length} label="Para Hoje" sublabel="Vencem hoje" bgColor="bg-amber-50" textColor="text-amber-700" />
        <KPICard icon={<CheckCircle2 className="w-5 h-5" />} value={completedTasks.length} label="Concluídas" sublabel="Resultados entregues" bgColor="bg-emerald-50" textColor="text-emerald-700" />
      </div>

      {/* Eisenhower Matrix Grid */}
      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        {quadrants.map((quadrant) => {
          const quadrantTasks = getTasksByPriority(quadrant.priority);
          const bgColors = {
            red: 'bg-red-50',
            blue: 'bg-blue-50',
            amber: 'bg-amber-50',
            slate: 'bg-slate-50'
          };
          const titleColors = {
            red: 'text-red-700',
            blue: 'text-blue-700',
            amber: 'text-amber-700',
            slate: 'text-slate-700'
          };
          const badgeColors = {
            red: 'bg-red-100 text-red-700',
            blue: 'bg-blue-100 text-blue-700',
            amber: 'bg-amber-100 text-amber-700',
            slate: 'bg-slate-100 text-slate-700'
          };

          return (
            <div key={quadrant.id} className={`${bgColors[quadrant.color as keyof typeof bgColors]} rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition-all duration-200 hover:shadow-lg`}>
              {/* Header */}
              <div className="p-6 border-b border-slate-200">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {(() => { const Icon = quadrant.icon; return <span className={`rounded-xl bg-white p-2 shadow-sm ${titleColors[quadrant.color as keyof typeof titleColors]}`}><Icon className="w-5 h-5" /></span>; })()}
                      <h2 className={`text-lg font-bold ${titleColors[quadrant.color as keyof typeof titleColors]}`}>
                        {quadrant.title}
                      </h2>
                    </div>
                    <p className={`text-sm ${titleColors[quadrant.color as keyof typeof titleColors]} opacity-75`}>
                      {quadrant.subtitle}
                    </p>
                  </div>
                  <span className={`${badgeColors[quadrant.color as keyof typeof badgeColors]} px-3 py-1 rounded-full text-lg font-bold shadow-sm`}>
                    {quadrantTasks.length}
                  </span>
                </div>
              </div>

              {/* Tasks */}
              <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
                {quadrantTasks.length === 0 ? (
                  <div className="text-center text-slate-400 py-8">Nenhuma tarefa</div>
                ) : (
                  quadrantTasks.map(task => <TaskRow key={task.id} task={task} quadrantColor={quadrant.color} />)
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Completed Tasks */}
      <div className="bg-green-50 rounded-2xl border-2 border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-green-700" />
              <h2 className="text-lg font-bold text-green-700">Tarefas Concluídas</h2>
            </div>
            <span className="text-green-700 font-bold text-lg">{completedTasks.length}</span>
          </div>
        </div>
        {completedTasks.length > 0 && (
          <div className="p-4">
            <button
              onClick={() => setExpandedCompletedTasks(!expandedCompletedTasks)}
              className="flex items-center gap-2 text-green-700 font-medium hover:text-green-800 transition-colors"
            >
              <ChevronDown className={`w-5 h-5 transition-transform ${expandedCompletedTasks ? 'rotate-180' : ''}`} />
              {expandedCompletedTasks ? 'Ocultar' : 'Mostrar'} tarefas concluídas
            </button>
            {expandedCompletedTasks && (
              <div className="space-y-2 mt-4 max-h-48 overflow-y-auto">
                {completedTasks.map(task => (
                  <div key={task.id} className="line-through text-slate-400 text-sm py-2 px-3">
                    {task.title}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const KPICard = ({ icon, value, label, sublabel, bgColor, textColor }: any) => (
  <div className={`${bgColor} rounded-2xl p-5 border border-slate-200 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}>
    <div className={`mb-4 inline-flex rounded-xl bg-white p-2.5 shadow-sm ${textColor}`}>{icon}</div>
    <div className={`text-3xl font-bold ${textColor}`}>{value}</div>
    <div className={`text-xs font-semibold ${textColor} mt-1`}>{label}</div>
    <div className="text-xs text-slate-600 mt-0.5">{sublabel}</div>
  </div>
);

const TaskRow = ({ task, quadrantColor }: { task: TaskWithDetails; quadrantColor: string }) => {
  const borderColors = {
    red: 'border-l-red-500',
    blue: 'border-l-blue-500',
    amber: 'border-l-amber-500',
    slate: 'border-l-slate-500'
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR');
  };

  return (
    <div className={`bg-white rounded-lg p-4 border-l-4 ${borderColors[quadrantColor as keyof typeof borderColors]} border-r border-t border-b border-slate-200 hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 className="font-semibold text-slate-900 text-sm">{task.title}</h3>
          {task.description && (
            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{task.description}</p>
          )}
        </div>
        <button className="text-slate-400 hover:text-slate-600 flex-shrink-0">
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {/* Task Meta */}
      <div className="flex items-center gap-3 mt-3 flex-wrap text-xs">
        {task.category && (
          <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
            ● {task.category.name}
          </span>
        )}
        {task.due_date && (
          <span className="text-slate-600">
            📅 {formatDate(task.due_date.toString())}
          </span>
        )}
        {task.assigned_member && (
          <span className="text-slate-600 font-medium">{task.assigned_member.name}</span>
        )}
        <span className="ml-auto text-slate-400 hover:text-slate-600 cursor-pointer">Projeto</span>
      </div>
    </div>
  );
};

export default EisenhowerMatrix;
