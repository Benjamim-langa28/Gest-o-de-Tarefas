import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { ActivityCategory, TaskWithDetails, TeamMember, Project } from '../lib/supabase';
import TaskCard from './TaskCard';
import TaskModal from './TaskModal';
import { CalendarClock, ClipboardList, Filter, Plus, Search, X } from 'lucide-react';

interface ColumnConfig { id: string; title: string; color: string; softColor: string; dot: string; }
const columns: ColumnConfig[] = [
  { id: 'pending', title: 'Pendente', color: 'text-slate-700', softColor: 'bg-slate-100', dot: 'bg-slate-500' },
  { id: 'in_progress', title: 'Em andamento', color: 'text-blue-700', softColor: 'bg-blue-50', dot: 'bg-blue-500' },
  { id: 'completed', title: 'Concluída', color: 'text-emerald-700', softColor: 'bg-emerald-50', dot: 'bg-emerald-500' },
  { id: 'cancelled', title: 'Cancelada', color: 'text-rose-700', softColor: 'bg-rose-50', dot: 'bg-rose-500' },
];
const columnById = Object.fromEntries(columns.map((column) => [column.id, column]));
type DueFilter = 'all' | 'overdue' | 'today' | 'week' | 'no_date';
const RECENT_LIMIT = 10;
const dateKey = (date: Date) => date.toISOString().slice(0, 10);

export default function KanbanBoard() {
  const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
  const [categories, setCategories] = useState<ActivityCategory[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDetails | null>(null);
  const [newTaskStatus, setNewTaskStatus] = useState<string>();
  const [filterCategory, setFilterCategory] = useState('');
  const [filterMember, setFilterMember] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [dueFilter, setDueFilter] = useState<DueFilter>('all');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => { loadData(); }, []);
  async function loadData() {
    setLoading(true);
    const [tasksRes, categoriesRes, membersRes, projectsRes] = await Promise.all([
      supabase.from('tasks').select('*, category:activity_categories(*), project:projects(*), assigned_member:team_members!tasks_assigned_to_fkey(*), created_member:team_members!tasks_created_by_fkey(*)').order('created_at', { ascending: false }),
      supabase.from('activity_categories').select('*').order('name'),
      supabase.from('team_members').select('*').order('name'),
      supabase.from('projects').select('*').order('name'),
    ]);
    if (tasksRes.data) setTasks(tasksRes.data);
    if (categoriesRes.data) setCategories(categoriesRes.data);
    if (membersRes.data) setMembers(membersRes.data);
    if (projectsRes.data) setProjects(projectsRes.data);
    setLoading(false);
  }
  function openNewTask(status?: string) { setSelectedTask(null); setNewTaskStatus(status); setIsModalOpen(true); }
  function openTask(task: TaskWithDetails) { setSelectedTask(task); setNewTaskStatus(undefined); setIsModalOpen(true); }

  const filteredTasks = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0); const todayKey = dateKey(today); const weekEnd = new Date(today); weekEnd.setDate(today.getDate() + 7); const weekEndKey = dateKey(weekEnd); const term = query.trim().toLowerCase();
    return tasks
      .filter((task) => {
        if (filterCategory && task.category_id !== filterCategory) return false;
        if (filterMember && task.assigned_to !== filterMember) return false;
        if (filterStatus && task.status !== filterStatus) return false;
        if (filterPriority && task.priority !== filterPriority) return false;
        if (term && !`${task.title} ${task.description ?? ''} ${task.assigned_member?.name ?? ''}`.toLowerCase().includes(term)) return false;
        const due = task.due_date?.slice(0, 10);
        if (dueFilter === 'overdue' && (!due || due >= todayKey || ['completed', 'cancelled'].includes(task.status))) return false;
        if (dueFilter === 'today' && due !== todayKey) return false;
        if (dueFilter === 'week' && (!due || due < todayKey || due > weekEndKey)) return false;
        if (dueFilter === 'no_date' && due) return false;
        return true;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [tasks, filterCategory, filterMember, filterStatus, filterPriority, dueFilter, query]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { pending: 0, in_progress: 0, completed: 0, cancelled: 0 };
    filteredTasks.forEach((task) => { counts[task.status] = (counts[task.status] ?? 0) + 1; });
    return counts;
  }, [filteredTasks]);

  const stats = useMemo(() => ({ total: filteredTasks.length, overdue: filteredTasks.filter((task) => task.due_date && task.due_date.slice(0, 10) < dateKey(new Date()) && !['completed', 'cancelled'].includes(task.status)).length, completed: filteredTasks.filter((task) => task.status === 'completed').length }), [filteredTasks]);
  const hasFilters = Boolean(filterCategory || filterMember || filterStatus || filterPriority || dueFilter !== 'all' || query);
  const resetFilters = () => { setFilterCategory(''); setFilterMember(''); setFilterStatus(''); setFilterPriority(''); setDueFilter('all'); setQuery(''); };
  const displayedTasks = showAll ? filteredTasks : filteredTasks.slice(0, RECENT_LIMIT);
  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Carregando quadro...</div>;

  return <div className="space-y-6">
    <section className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-xl">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100"><ClipboardList className="h-3.5 w-3.5" /> Fluxo de trabalho</div>
          <h2 className="text-3xl font-bold tracking-tight">Tickets</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">Acompanhe os tickets mais recentes. Use os filtros para navegar entre pendentes, em andamento, concluídos e cancelados.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center"><Metric value={stats.total} label="no recorte" /><Metric value={stats.overdue} label="em atraso" accent="text-rose-200" /><Metric value={stats.completed} label="concluídos" accent="text-emerald-200" /></div>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700"><Filter className="h-4 w-4 text-blue-600" /> Filtros inteligentes</div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <label className="relative xl:col-span-2"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar tarefa ou colaborador" className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
        <select value={filterMember} onChange={(e) => setFilterMember(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="">Todos os colaboradores</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="">Todas as categorias</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
        <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="">Todas as prioridades</option><option value="urgent_important">Urgente e importante</option><option value="important_not_urgent">Importante</option><option value="urgent_not_important">Urgente</option><option value="neither">Baixa prioridade</option></select>
        <select value={dueFilter} onChange={(e) => setDueFilter(e.target.value as DueFilter)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="all">Qualquer prazo</option><option value="overdue">Em atraso</option><option value="today">Para hoje</option><option value="week">Próximos 7 dias</option><option value="no_date">Sem prazo</option></select>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {columns.map((column) => <button key={column.id} onClick={() => setFilterStatus((current) => (current === column.id ? '' : column.id))} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${filterStatus === column.id ? `${column.softColor} ${column.color} border-current` : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
          <span className={`h-2 w-2 rounded-full ${column.dot}`} />{column.title}<span className="rounded-full bg-white/70 px-1.5 text-[10px] font-bold">{statusCounts[column.id] ?? 0}</span>
        </button>)}
        {hasFilters && <button onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"><X className="h-4 w-4" /> Limpar filtros</button>}
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500"><CalendarClock className="h-4 w-4" /> {showAll ? `Mostrando todos (${filteredTasks.length})` : `Mostrando os últimos ${Math.min(RECENT_LIMIT, filteredTasks.length)} tickets`}</span>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
        <h3 className="flex-1 font-semibold text-slate-800">Últimos tickets criados</h3>
        <button onClick={() => openNewTask()} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"><Plus className="h-3.5 w-3.5" /> Novo ticket</button>
      </header>
      <div className="divide-y divide-slate-100 p-3">
        {displayedTasks.map((task) => {
          const column = columnById[task.status];
          return <div key={task.id} className="flex items-start gap-3 py-2">
            <span className={`mt-4 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${column?.softColor ?? 'bg-slate-100'} ${column?.color ?? 'text-slate-700'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${column?.dot ?? 'bg-slate-400'}`} />{column?.title ?? task.status}
            </span>
            <div className="min-w-0 flex-1"><TaskCard task={task} onClick={() => openTask(task)} /></div>
          </div>;
        })}
        {!displayedTasks.length && <div className="flex h-40 flex-col items-center justify-center text-center text-sm text-slate-400">Nenhum ticket encontrado neste recorte</div>}
      </div>
      {filteredTasks.length > RECENT_LIMIT && <div className="border-t border-slate-100 p-3"><button onClick={() => setShowAll((current) => !current)} className="w-full rounded-lg border border-dashed border-slate-300 bg-white py-2 text-xs font-semibold text-blue-600 hover:border-blue-300 hover:bg-blue-50">{showAll ? 'Mostrar apenas os últimos 10' : `Ver todos os ${filteredTasks.length} tickets`}</button></div>}
    </section>

    {isModalOpen && <TaskModal task={selectedTask} categories={categories} members={members} projects={projects} defaultStatus={newTaskStatus as any} onClose={() => { setIsModalOpen(false); setSelectedTask(null); setNewTaskStatus(undefined); loadData(); }} />}
  </div>;
}
function Metric({ value, label, accent = 'text-white' }: { value: number; label: string; accent?: string }) { return <div className="rounded-xl bg-white/10 px-4 py-3"><div className={`text-xl font-bold ${accent}`}>{value}</div><div className="text-[11px] text-slate-300">{label}</div></div>; }
