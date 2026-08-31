import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { usePermissions } from '../contexts/PermissionsContext';
import type { TeamMember } from '../lib/supabase';
import { Users, Mail, Briefcase, Trash2 } from 'lucide-react';

export default function TeamPanel() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [taskCounts, setTaskCounts] = useState<{ [key: string]: { total: number; completed: number } }>({});
  const [deletingMember, setDeletingMember] = useState<string | null>(null);
  const { isAdmin } = usePermissions();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const { data: membersData } = await supabase
      .from('team_members')
      .select('*')
      .order('created_at');

    if (membersData) {
      setMembers(membersData);

      const counts: { [key: string]: { total: number; completed: number } } = {};
      for (const member of membersData) {
        const { data: assignments } = await supabase
          .from('task_assignments')
          .select('task_id, tasks!inner(status)')
          .eq('member_id', member.id);

        counts[member.id] = {
          total: assignments?.length || 0,
          completed: assignments?.filter((a: any) => a.tasks?.status === 'completed').length || 0
        };
      }
      setTaskCounts(counts);
    }

    setLoading(false);
  }

  async function handleDeleteMember(member: TeamMember) {
    const taskCount = taskCounts[member.id]?.total || 0;

    const confirmMessage = taskCount > 0
      ? `Tem certeza que deseja excluir ${member.name}?\n\nEste colaborador tem ${taskCount} tarefa(s) atribuída(s). As atribuições serão removidas, mas as tarefas serão mantidas.`
      : `Tem certeza que deseja excluir ${member.name}?`;

    if (!confirm(confirmMessage)) return;

    setDeletingMember(member.id);

    try {
      const { data, error } = await supabase.rpc('delete_team_member', {
        p_member_id: member.id
      });

      if (error) throw error;

      alert(`Colaborador excluído com sucesso!\n\n${data.tasks_reassigned} tarefa(s) atualizadas\n${data.assignments_removed} atribuição(ões) removidas`);

      loadData();
    } catch (error: any) {
      console.error('Error deleting member:', error);
      alert(`Erro ao excluir colaborador: ${error.message}`);
    } finally {
      setDeletingMember(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-500">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Equipe Multisis</h2>
        <p className="text-slate-600 mt-1">{members.length} membros cadastrados</p>
      </div>

      {members.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Nenhum membro da equipe cadastrado ainda</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {members.map(member => {
            const stats = taskCounts[member.id] || { total: 0, completed: 0 };
            const percentage = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

            return (
              <div
                key={member.id}
                className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
                    {member.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-800 truncate">
                      {member.name}
                    </h3>
                    <div className="flex items-center gap-1 text-sm text-slate-600 mt-1">
                      <Briefcase className="w-3.5 h-3.5" />
                      <span className="truncate">{member.role}</span>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                      <Mail className="w-3.5 h-3.5" />
                      <span className="truncate">{member.email}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-slate-600">Tarefas atribuídas</span>
                    <span className="font-medium text-slate-800">
                      {stats.completed}/{stats.total}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  {stats.total > 0 && (
                    <div className="text-xs text-slate-500 mt-1">
                      {percentage}% concluído
                    </div>
                  )}

                  {isAdmin && (
                    <button
                      onClick={() => handleDeleteMember(member)}
                      disabled={deletingMember === member.id}
                      className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      {deletingMember === member.id ? 'Excluindo...' : 'Excluir Colaborador'}
                    </button>
                  )}
                </div>

                <div className="mt-3 text-xs text-slate-400">
                  Membro desde {new Date(member.created_at).toLocaleDateString('pt-BR')}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
