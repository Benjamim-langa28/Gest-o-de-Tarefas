import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import type { TaskWithDetails, TeamMember } from '../lib/supabase';
import { BarChart3, TrendingUp, CheckCircle2, Clock, AlertCircle, Users, Activity, Filter, X } from 'lucide-react';

export default function Statistics() {
  const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    const [tasksRes, membersRes] = await Promise.all([
      supabase
        .from('tasks')
        .select('*, category:activity_categories(*), assigned_member:team_members!tasks_assigned_to_fkey(*)'),
      supabase.from('team_members').select('*').order('name'),
    ]);

    if (tasksRes.data) setTasks(tasksRes.data);
    if (membersRes.data) setMembers(membersRes.data);
    setLoading(false);
  }

  const scopedTasks = useMemo(() => tasks.filter(t => (!selectedMember || t.assigned_to === selectedMember) && (!selectedStatus || t.status === selectedStatus)), [tasks, selectedMember, selectedStatus]);
  const totalTasks = scopedTasks.length;
  const completedTasks = scopedTasks.filter(t => t.status === 'completed').length;
  const inProgressTasks = scopedTasks.filter(t => t.status === 'in_progress').length;
  const cancelledTasks = scopedTasks.filter(t => t.status === 'cancelled').length;
  const overdueTasks = scopedTasks.filter(
    t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
  ).length;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const velocity = inProgressTasks + completedTasks;

  const priorityStats = {
    urgent_important: scopedTasks.filter(t => t.priority === 'urgent_important' && t.status !== 'completed').length,
    important_not_urgent: scopedTasks.filter(t => t.priority === 'important_not_urgent' && t.status !== 'completed').length,
    urgent_not_important: scopedTasks.filter(t => t.priority === 'urgent_not_important' && t.status !== 'completed').length,
    neither: scopedTasks.filter(t => t.priority === 'neither' && t.status !== 'completed').length
  };

  const categoryStats: { [key: string]: { count: number; completed: number; color: string } } = {};
  scopedTasks.forEach(task => {
    if (task.category) {
      if (!categoryStats[task.category.name]) {
        categoryStats[task.category.name] = {
          count: 0,
          completed: 0,
          color: task.category.color
        };
      }
      categoryStats[task.category.name].count++;
      if (task.status === 'completed') {
        categoryStats[task.category.name].completed++;
      }
    }
  });

  const memberStats: { [key: string]: { count: number; completed: number; pending: number; overdue: number; cancelled: number } } = {};
  scopedTasks.forEach(task => {
    if (task.assigned_member) {
      if (!memberStats[task.assigned_member.name]) {
        memberStats[task.assigned_member.name] = { count: 0, completed: 0, pending: 0, overdue: 0, cancelled: 0 };
      }
      memberStats[task.assigned_member.name].count++;
      if (task.status === 'completed') {
        memberStats[task.assigned_member.name].completed++;
      }
      if (task.status === 'pending' || task.status === 'in_progress') memberStats[task.assigned_member.name].pending++;
      if (task.status === 'cancelled') memberStats[task.assigned_member.name].cancelled++;
      if (task.due_date && new Date(task.due_date) < new Date() && !['completed', 'cancelled'].includes(task.status)) memberStats[task.assigned_member.name].overdue++;
    }
  });

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-slate-500">Carregando...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Estatísticas</h2>
          <p className="text-slate-600 mt-1">Análise de desempenho e produtividade da equipe</p>
        </div>
        <Activity className="w-8 h-8 text-blue-600 opacity-20" />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700"><Filter className="w-4 h-4 text-blue-600" /> Recorte da análise</div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select value={selectedMember} onChange={(e) => setSelectedMember(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="">Toda a equipe</option>{members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</select>
          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="">Todos os status</option><option value="pending">Pendentes</option><option value="in_progress">Em andamento</option><option value="completed">Concluídas</option><option value="cancelled">Canceladas</option></select>
          {(selectedMember || selectedStatus) && <button onClick={() => { setSelectedMember(''); setSelectedStatus(''); }} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"><X className="w-4 h-4" /> Limpar</button>}
          <div className="sm:ml-auto text-sm text-slate-500"><span className="font-bold text-slate-900">{totalTasks}</span> atividade(s) no recorte · {cancelledTasks} cancelada(s)</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total de Tarefas"
          value={totalTasks}
          icon={<BarChart3 className="w-6 h-6" />}
          trend={{ value: totalTasks, label: 'tarefas' }}
          color="blue"
        />
        <StatCard
          label="Taxa de Conclusão"
          value={`${completionRate}%`}
          icon={<CheckCircle2 className="w-6 h-6" />}
          trend={{ value: completedTasks, label: 'concluídas' }}
          color="green"
        />
        <StatCard
          label="Em Andamento"
          value={inProgressTasks}
          icon={<Clock className="w-6 h-6" />}
          trend={{ value: velocity, label: 'ativas' }}
          color="amber"
        />
        <StatCard
          label="Atrasadas"
          value={overdueTasks}
          icon={<AlertCircle className="w-6 h-6" />}
          trend={{ value: overdueTasks, label: 'pendentes' }}
          color="red"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Tarefas por Prioridade
          </h3>
          <div className="space-y-4">
            {[
              { label: 'Urgente e Importante', value: priorityStats.urgent_important, color: 'red', icon: '🔴' },
              { label: 'Importante, Não Urgente', value: priorityStats.important_not_urgent, color: 'blue', icon: '🔵' },
              { label: 'Urgente, Não Importante', value: priorityStats.urgent_not_important, color: 'orange', icon: '🟠' },
              { label: 'Nem Urgente, Nem Importante', value: priorityStats.neither, color: 'slate', icon: '⚫' }
            ].map((priority) => {
              const percent = totalTasks > 0 ? Math.round((priority.value / totalTasks) * 100) : 0;
              return (
                <div key={priority.label} className="group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-700">{priority.label}</span>
                    <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded">{priority.value}</span>
                  </div>
                  <div className="h-3 bg-gradient-to-r from-slate-100 to-slate-50 rounded-full overflow-hidden group-hover:from-slate-200 transition-colors">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${colorMap[priority.color]}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            Tarefas por Categoria
          </h3>
          <div className="space-y-4">
            {Object.entries(categoryStats).length === 0 ? (
              <p className="text-slate-500 text-center py-8">Nenhuma categoria definida</p>
            ) : (
              Object.entries(categoryStats).map(([name, stats]) => {
                const percentage = stats.count > 0 ? Math.round((stats.completed / stats.count) * 100) : 0;
                return (
                  <div key={name} className="group">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: stats.color }}
                        />
                        <span className="text-sm font-medium text-slate-700">{name}</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                        {stats.completed}/{stats.count}
                      </span>
                    </div>
                    <div className="h-3 bg-gradient-to-r from-slate-100 to-slate-50 rounded-full overflow-hidden group-hover:from-slate-200 transition-colors">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: stats.color
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {Object.keys(memberStats).length > 0 && (
        <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-600" />
            Desempenho da Equipe
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(memberStats).map(([name, stats]) => {
              const percentage = stats.count > 0 ? Math.round((stats.completed / stats.count) * 100) : 0;
              const isHighPerformer = percentage >= 75;
              return (
                <div key={name} className={`rounded-lg p-4 transition-all duration-200 ${
                  isHighPerformer
                    ? 'bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200'
                    : 'bg-slate-50 border border-slate-200'
                }`}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="font-semibold text-slate-900">{name}</div>
                    {isHighPerformer && <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded-full">⭐ TOP</span>}
                  </div>
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-2xl font-bold text-slate-900">{stats.completed}</span>
                    <span className="text-sm text-slate-600">/ {stats.count}</span>
                  </div>
                  <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isHighPerformer
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600'
                          : 'bg-gradient-to-r from-slate-400 to-slate-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className={`text-xs font-semibold mt-2 ${isHighPerformer ? 'text-blue-700' : 'text-slate-600'}`}>
                    {percentage}% concluído
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-1 border-t border-slate-200 pt-2 text-center text-[11px]">
                    <div><div className="font-bold text-blue-700">{stats.pending}</div><div className="text-slate-500">ativas</div></div>
                    <div><div className="font-bold text-red-600">{stats.overdue}</div><div className="text-slate-500">atrasadas</div></div>
                    <div><div className="font-bold text-slate-600">{stats.cancelled}</div><div className="text-slate-500">cancel.</div></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const colorMap: { [key: string]: string } = {
  red: 'bg-gradient-to-r from-red-500 to-red-600',
  blue: 'bg-gradient-to-r from-blue-500 to-blue-600',
  orange: 'bg-gradient-to-r from-orange-500 to-orange-600',
  slate: 'bg-gradient-to-r from-slate-400 to-slate-500'
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend: { value: number; label: string };
  color: 'blue' | 'green' | 'amber' | 'red';
}

function StatCard({ label, value, icon, trend, color }: StatCardProps) {
  const colorClasses = {
    blue: 'from-blue-50 to-blue-100 text-blue-600 border-blue-200',
    green: 'from-green-50 to-green-100 text-green-600 border-green-200',
    amber: 'from-amber-50 to-amber-100 text-amber-600 border-amber-200',
    red: 'from-red-50 to-red-100 text-red-600 border-red-200'
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} rounded-lg border p-5 shadow-sm hover:shadow-md transition-all duration-200 group`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-600 text-xs font-semibold uppercase tracking-wider">{label}</span>
        <div className={`p-2 rounded-lg ${colorClasses[color].split(' ')[0]} group-hover:scale-110 transition-transform duration-200`}>
          {icon}
        </div>
      </div>
      <div className="text-3xl font-bold text-slate-900 mb-1">{value}</div>
      <div className="text-xs text-slate-600">
        <span className="font-medium">{trend.value}</span> {trend.label}
      </div>
    </div>
  );
}
