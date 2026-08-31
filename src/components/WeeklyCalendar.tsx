import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import type { TaskWithDetails, ActivityCategory, TeamMember, Subtask, Project } from '../lib/supabase';
import TaskModal from './TaskModal';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
  X,
  User,
  AlertCircle,
  CheckCircle2,
  Clock,
  Circle,
} from 'lucide-react';

type ViewMode = 'month' | 'week';

const STATUS_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  pending: { label: 'Pendente', icon: Circle, color: 'text-slate-400' },
  in_progress: { label: 'Em Andamento', icon: Clock, color: 'text-blue-500' },
  completed: { label: 'Concluída', icon: CheckCircle2, color: 'text-green-500' },
  cancelled: { label: 'Cancelada', icon: Circle, color: 'text-red-400' },
};

const PRIORITY_CONFIG: Record<string, { label: string; badge: string }> = {
  urgent_important: { label: 'Urgente e Importante', badge: 'bg-red-50 text-red-700 border border-red-200' },
  important_not_urgent: { label: 'Importante, Não Urgente', badge: 'bg-amber-50 text-amber-700 border border-amber-200' },
  urgent_not_important: { label: 'Urgente, Não Importante', badge: 'bg-orange-50 text-orange-700 border border-orange-200' },
  neither: { label: 'Nem Urgente, Nem Importante', badge: 'bg-slate-100 text-slate-600 border border-slate-200' },
};

function daysProgress(task: TaskWithDetails): { pct: number; label: string; barColor: string } | null {
  if (!task.due_date) return null;
  const start = new Date(task.created_at);
  start.setHours(0, 0, 0, 0);
  const due = new Date(task.due_date + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const totalDays = Math.max(1, Math.round((due.getTime() - start.getTime()) / 86400000));
  const daysLeft = Math.round((due.getTime() - today.getTime()) / 86400000);
  const elapsed = totalDays - Math.max(daysLeft, 0);
  const pct = Math.min(100, Math.max(0, (elapsed / totalDays) * 100));

  let label: string;
  if (task.status === 'completed') label = 'Concluída';
  else if (daysLeft < 0) label = `${Math.abs(daysLeft)} dia(s) em atraso`;
  else if (daysLeft === 0) label = 'Vence hoje';
  else label = `Faltam ${daysLeft} dia(s)`;

  let barColor = 'bg-blue-500';
  if (task.status === 'completed') barColor = 'bg-emerald-500';
  else if (daysLeft < 0) barColor = 'bg-red-500';
  else if (pct >= 70) barColor = 'bg-amber-500';

  return { pct, label, barColor };
}

function toKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isSameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}

function getMonthGridDays(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const start = new Date(firstOfMonth);
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(lastOfMonth);
  end.setDate(end.getDate() + (6 - end.getDay()));

  const days: Date[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

function getWeekDays(date: Date) {
  const d = new Date(date);
  const start = new Date(d);
  start.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    return day;
  });
}

const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export default function WeeklyCalendar() {
  const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
  const [categories, setCategories] = useState<ActivityCategory[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(new Date());

  const [filterCategory, setFilterCategory] = useState('');
  const [filterMember, setFilterMember] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDetails | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(undefined);

  const [dragOverKey, setDragOverKey] = useState<string>('');
  const [dayOverflowKey, setDayOverflowKey] = useState<string>('');
  const [subtasksByTask, setSubtasksByTask] = useState<Map<string, Subtask[]>>(new Map());

  const gridDays = useMemo(
    () => (viewMode === 'month' ? getMonthGridDays(currentDate) : getWeekDays(currentDate)),
    [viewMode, currentDate]
  );

  useEffect(() => {
    loadStaticData();
  }, []);

  useEffect(() => {
    loadTasks();
  }, [viewMode, currentDate]);

  async function loadStaticData() {
    const [categoriesRes, membersRes, projectsRes] = await Promise.all([
      supabase.from('activity_categories').select('*').order('name'),
      supabase.from('team_members').select('*').order('name'),
      supabase.from('projects').select('*').order('name'),
    ]);
    if (categoriesRes.data) setCategories(categoriesRes.data);
    if (membersRes.data) setMembers(membersRes.data);
    if (projectsRes.data) setProjects(projectsRes.data);
  }

  async function loadTasks() {
    setLoading(true);
    const days = viewMode === 'month' ? getMonthGridDays(currentDate) : getWeekDays(currentDate);
    const start = days[0];
    const end = days[days.length - 1];

    const { data } = await supabase
      .from('tasks')
      .select('*, category:activity_categories(*), assigned_member:team_members!tasks_assigned_to_fkey(*), created_member:team_members!tasks_created_by_fkey(*)')
      .gte('due_date', toKey(start))
      .lte('due_date', toKey(end))
      .order('due_date');

    if (data) {
      setTasks(data);
      const ids = data.map((t) => t.id);
      if (ids.length > 0) {
        const { data: subs } = await supabase
          .from('subtasks')
          .select('*, assigned_member:team_members!subtasks_assigned_to_fkey(*)')
          .in('parent_task_id', ids);
        const map = new Map<string, Subtask[]>();
        (subs || []).forEach((s) => {
          if (!map.has(s.parent_task_id)) map.set(s.parent_task_id, []);
          map.get(s.parent_task_id)!.push(s);
        });
        setSubtasksByTask(map);
      } else {
        setSubtasksByTask(new Map());
      }
    }
    setLoading(false);
  }

  async function updateTaskDate(taskId: string, newDate: string) {
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, due_date: newDate } : t)));
    await supabase.from('tasks').update({ due_date: newDate }).eq('id', taskId);
    loadTasks();
  }

  function goToday() {
    setCurrentDate(new Date());
    setSelectedDay(new Date());
  }

  function goPrev() {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() - 1);
    else d.setDate(d.getDate() - 7);
    setCurrentDate(d);
  }

  function goNext() {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() + 1);
    else d.setDate(d.getDate() + 7);
    setCurrentDate(d);
  }

  function openNewTask(date: Date) {
    setSelectedTask(null);
    setModalDefaultDate(toKey(date));
    setIsModalOpen(true);
  }

  function openEditTask(task: TaskWithDetails) {
    setSelectedTask(task);
    setModalDefaultDate(undefined);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setSelectedTask(null);
    setModalDefaultDate(undefined);
    loadTasks();
  }

  function handleDragStart(e: React.DragEvent, taskId: string) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('taskId', taskId);
  }

  function handleDrop(e: React.DragEvent, date: Date) {
    e.preventDefault();
    setDragOverKey('');
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) updateTaskDate(taskId, toKey(date));
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (filterCategory && t.category_id !== filterCategory) return false;
      if (filterMember && t.assigned_to !== filterMember) return false;
      if (filterStatus && t.status !== filterStatus) return false;
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [tasks, filterCategory, filterMember, filterStatus, search]);

  const activeTasks = useMemo(
    () => filteredTasks.filter((task) => task.status === 'pending' || task.status === 'in_progress'),
    [filteredTasks]
  );

  const tasksByDay = useMemo(() => {
    const map = new Map<string, TaskWithDetails[]>();
    activeTasks.forEach(t => {
      if (!t.due_date) return;
      const key = t.due_date;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    });
    return map;
  }, [activeTasks]);

  const selectedDayTasks = (tasksByDay.get(toKey(selectedDay)) || []).slice().sort((a, b) => {
    const order: Record<string, number> = { pending: 0, in_progress: 1, completed: 2, cancelled: 3 };
    return (order[a.status] ?? 9) - (order[b.status] ?? 9);
  });

  const legendCategories = useMemo(() => {
    const ids = new Set(filteredTasks.map(t => t.category_id).filter(Boolean));
    return categories.filter(c => ids.has(c.id));
  }, [filteredTasks, categories]);

  const periodStats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return {
      total: activeTasks.length,
      completed: 0,
      overdue: activeTasks.filter(t => t.due_date && new Date(t.due_date) < today).length,
    };
  }, [activeTasks]);

  const hasFilters = filterCategory || filterMember || filterStatus || search;

  function clearFilters() {
    setFilterCategory('');
    setFilterMember('');
    setFilterStatus('');
    setSearch('');
  }

  function periodLabel() {
    if (viewMode === 'month') {
      return `${MONTH_NAMES[currentDate.getMonth()]} de ${currentDate.getFullYear()}`;
    }
    const days = getWeekDays(currentDate);
    return `${days[0].toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })} - ${days[6].toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }

  function renderTaskChip(task: TaskWithDetails, compact: boolean) {
    const isOverdue = task.due_date && new Date(task.due_date) < new Date(new Date().setHours(0, 0, 0, 0)) && task.status !== 'completed' && task.status !== 'cancelled';
    const priorityInfo = PRIORITY_CONFIG[task.priority];
    const progress = daysProgress(task);
    return (
      <div
        key={task.id}
        draggable
        onDragStart={(e) => handleDragStart(e, task.id)}
        onClick={(e) => {
          e.stopPropagation();
          openEditTask(task);
        }}
        className={`group cursor-grab active:cursor-grabbing bg-white hover:bg-slate-50 border border-slate-200 rounded-md ${compact ? 'px-1.5 py-1.5' : 'p-2'} text-xs transition-colors`}
        style={{ borderLeftWidth: '3px', borderLeftColor: task.category?.color || '#3B82F6' }}
        title={task.title}
      >
        <div className={`font-medium text-slate-800 ${compact ? 'truncate' : 'line-clamp-2'}`}>
          {task.status === 'completed' && '✓ '}
          {task.title}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${isOverdue ? 'bg-red-50 text-red-700' : task.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : task.status === 'cancelled' ? 'bg-slate-100 text-slate-500' : task.status === 'in_progress' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
            {isOverdue ? 'Atrasada' : STATUS_CONFIG[task.status]?.label || 'Pendente'}
          </span>
          {priorityInfo && (
            <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${priorityInfo.badge}`}>
              {priorityInfo.label}
            </span>
          )}
        </div>

        {task.assigned_member && (
          <div className="text-slate-500 mt-1 flex items-center gap-1 truncate">
            <User className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{task.assigned_member.name}</span>
          </div>
        )}

        {progress && (
          <div className="mt-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${progress.barColor}`}
                style={{ width: `${progress.pct}%` }}
              />
            </div>
            <div className={`mt-0.5 text-[10px] font-medium ${isOverdue ? 'text-red-600' : 'text-slate-500'}`}>
              {progress.label}
            </div>
          </div>
        )}

        {isOverdue && (
          <div className="text-red-600 text-[10px] font-medium mt-0.5 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> Atrasada
          </div>
        )}
      </div>
    );
  }

  function getInvolvedMembers(task: TaskWithDetails) {
    const responsible = task.assigned_member || null;
    const seen = new Set<string>();
    if (responsible) seen.add(responsible.id);

    const involved: TeamMember[] = [];
    if (task.created_member && !seen.has(task.created_member.id)) {
      seen.add(task.created_member.id);
      involved.push(task.created_member);
    }
    (subtasksByTask.get(task.id) || []).forEach((s) => {
      if (s.assigned_member && !seen.has(s.assigned_member.id)) {
        seen.add(s.assigned_member.id);
        involved.push(s.assigned_member);
      }
    });

    return { responsible, involved };
  }

  function initials(name: string) {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join('');
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Calendário de Atividades</h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1 capitalize">{periodLabel()} · apenas datas com atividades ativas</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex flex-1 items-center bg-white border border-slate-200 rounded-lg overflow-hidden sm:flex-none">
                <button
                  onClick={() => setViewMode('month')}
                  className={`flex-1 px-3 py-2 text-sm font-medium transition-colors sm:flex-none ${viewMode === 'month' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Mês
                </button>
                <button
                  onClick={() => setViewMode('week')}
                  className={`flex-1 px-3 py-2 text-sm font-medium transition-colors sm:flex-none ${viewMode === 'week' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Semana
                </button>
              </div>

              <button
                onClick={goToday}
                className="px-3 sm:px-4 py-2 text-sm text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors font-medium"
              >
                Hoje
              </button>
              <button onClick={goPrev} className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button onClick={goNext} className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={() => openNewTask(selectedDay)}
              className="flex w-full items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-200 font-medium text-sm sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              Nova Tarefa
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar tarefas..."
            className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 sm:w-auto sm:min-w-[180px] sm:flex-1 sm:max-w-xs"
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-medium bg-white hover:border-blue-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 sm:w-auto"
          >
            <option value="">Todas as categorias</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <select
            value={filterMember}
            onChange={(e) => setFilterMember(e.target.value)}
            className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-medium bg-white hover:border-blue-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 sm:w-auto"
          >
            <option value="">Todos os membros</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-medium bg-white hover:border-blue-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 sm:w-auto"
          >
            <option value="">Todos os status</option>
            <option value="pending">Pendente</option>
            <option value="in_progress">Em Andamento</option>
            <option value="completed">Concluída</option>
            <option value="cancelled">Cancelada</option>
          </select>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-all duration-200 sm:w-auto"
            >
              <X className="w-4 h-4" />
              Limpar filtros
            </button>
          )}

          <div className="flex w-full flex-wrap items-center justify-between gap-3 text-xs font-medium text-slate-600 bg-white rounded-lg border border-slate-200 px-4 py-2.5 sm:flex-1 sm:justify-end">
            <span>Total: <span className="text-slate-900 font-bold">{periodStats.total}</span></span>
            <div className="hidden h-4 w-px bg-slate-200 sm:block" />
            <span>Ativas: <span className="text-blue-600 font-bold">{periodStats.total}</span></span>
            <div className="hidden h-4 w-px bg-slate-200 sm:block" />
            <span>Atrasadas: <span className="text-red-600 font-bold">{periodStats.overdue}</span></span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-slate-500">Carregando...</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="hidden grid-cols-7 border-b border-slate-200 bg-slate-50">
              {DAY_NAMES.map((name) => (
                <div key={name} className="p-2 text-center text-xs font-semibold text-slate-500">
                  {name}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
              {gridDays.filter((day) => (tasksByDay.get(toKey(day)) || []).length > 0).map((day, i) => {
                const key = toKey(day);
                const dayTasks = tasksByDay.get(key) || [];
                const isToday = isSameDay(day, new Date());
                const isSelected = isSameDay(day, selectedDay);
                const inCurrentMonth = viewMode === 'week' || day.getMonth() === currentDate.getMonth();
                const isOver = dragOverKey === key;
                const visibleTasks = viewMode === 'month' ? dayTasks.slice(0, 3) : dayTasks;
                const overflowCount = viewMode === 'month' ? dayTasks.length - visibleTasks.length : 0;

                return (
                  <div
                    key={i}
                    onClick={() => setSelectedDay(day)}
                    onDrop={(e) => handleDrop(e, day)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverKey(key);
                    }}
                    onDragLeave={() => setDragOverKey('')}
                    className={`group relative rounded-xl border border-slate-200 p-3 cursor-pointer transition-colors ${
                      viewMode === 'month' ? 'min-h-[120px] sm:min-h-[150px]' : 'min-h-[180px] sm:min-h-[280px]'
                    } ${!inCurrentMonth ? 'bg-slate-50/60' : 'bg-white'} ${isSelected ? 'ring-2 ring-inset ring-blue-400' : ''} ${
                      isOver ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`flex-shrink-0 flex h-10 w-10 flex-col items-center justify-center rounded-lg leading-none ${
                          isToday ? 'bg-blue-600 text-white' : inCurrentMonth ? 'bg-slate-50 text-slate-700' : 'text-slate-400'
                        }`}
                      >
                        <span className="text-sm font-bold">{day.getDate()}</span>
                        <span className={`text-[9px] uppercase tracking-wide ${isToday ? 'text-blue-100' : 'text-slate-400'}`}>
                          {day.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                        </span>
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openNewTask(day);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all"
                        title="Nova tarefa neste dia"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      {visibleTasks.map(task => renderTaskChip(task, viewMode === 'month'))}
                      {overflowCount > 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDay(day);
                            setDayOverflowKey(key);
                          }}
                          className="text-[10px] font-medium text-blue-600 hover:underline px-1"
                        >
                          +{overflowCount} mais
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 h-fit lg:sticky lg:top-24">
            <div className="flex items-center justify-between mb-3 gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-slate-800 truncate capitalize">
                  {selectedDay.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </h3>
                <p className="text-xs text-slate-500">{selectedDayTasks.length} tarefa(s)</p>
              </div>
              <button
                onClick={() => openNewTask(selectedDay)}
                className="flex-shrink-0 p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Nova tarefa"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-[320px] overflow-y-auto sm:max-h-[500px]">
              {selectedDayTasks.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhuma tarefa agendada</p>
                </div>
              ) : (
                selectedDayTasks.map(task => {
                  const StatusIcon = STATUS_CONFIG[task.status]?.icon || Circle;
                  const { responsible, involved } = getInvolvedMembers(task);
                  return (
                    <button
                      key={task.id}
                      onClick={() => openEditTask(task)}
                      className="w-full text-left bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg p-3 transition-colors"
                      style={{ borderLeftWidth: '3px', borderLeftColor: task.category?.color || '#3B82F6' }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-slate-800 text-sm">{task.title}</span>
                        <StatusIcon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${STATUS_CONFIG[task.status]?.color}`} />
                      </div>
                      {task.category && (
                        <div className="mt-1.5 text-xs text-slate-500">{task.category.name}</div>
                      )}

                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                          {responsible ? initials(responsible.name) : '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wide text-slate-400 leading-none">Responsável</p>
                          <p className="truncate text-xs font-semibold text-slate-700">
                            {responsible ? responsible.name : 'Não atribuído'}
                          </p>
                        </div>
                      </div>

                      {involved.length > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex -space-x-1.5">
                            {involved.slice(0, 4).map((m) => (
                              <div
                                key={m.id}
                                title={m.name}
                                className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-50 bg-slate-300 text-[9px] font-bold text-slate-700"
                              >
                                {initials(m.name)}
                              </div>
                            ))}
                          </div>
                          <p className="truncate text-[11px] text-slate-500">
                            <span className="text-slate-400">Envolvidos: </span>
                            {involved.map((m) => m.name).join(', ')}
                          </p>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {legendCategories.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-500 mb-2">Categorias</p>
                <div className="flex flex-wrap gap-2">
                  {legendCategories.map(cat => (
                    <span key={cat.id} className="flex items-center gap-1.5 text-xs text-slate-600">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                      {cat.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {dayOverflowKey && (
        <div
          className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50"
          onClick={() => setDayOverflowKey('')}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-slate-200 sticky top-0 bg-white">
              <h3 className="font-bold text-slate-800">
                Tarefas de {new Date(dayOverflowKey + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}
              </h3>
              <button onClick={() => setDayOverflowKey('')} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {(tasksByDay.get(dayOverflowKey) || []).map(task => renderTaskChip(task, false))}
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <TaskModal
          task={selectedTask}
          categories={categories}
          members={members}
          projects={projects}
          defaultDueDate={modalDefaultDate}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
