import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../contexts/PermissionsContext';
import type { TimeSheet, TeamMember, Task } from '../lib/supabase';
import { Plus, Download, Calendar, Clock, CheckCircle, XCircle, Filter } from 'lucide-react';

export default function TimeSheets() {
  const [timeSheets, setTimeSheets] = useState<TimeSheet[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSheet, setEditingSheet] = useState<TimeSheet | null>(null);
  const { member } = useAuth();
  const { isAdmin } = usePermissions();

  const [filters, setFilters] = useState({
    member_id: '',
    start_date: '',
    end_date: '',
    status: ''
  });

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '18:00',
    break_hours: 1,
    task_id: '',
    project_name: '',
    activity_description: '',
    observations: ''
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  async function loadData() {
    setLoading(true);

    let query = supabase
      .from('time_sheets')
      .select('*, member:team_members(*), task:tasks(*), approver:team_members!time_sheets_approved_by_fkey(*)')
      .order('date', { ascending: false });

    if (!isAdmin && member) {
      query = query.eq('member_id', member.id);
    } else if (filters.member_id) {
      query = query.eq('member_id', filters.member_id);
    }

    if (filters.start_date) {
      query = query.gte('date', filters.start_date);
    }

    if (filters.end_date) {
      query = query.lte('date', filters.end_date);
    }

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    const [sheetsRes, membersRes, tasksRes] = await Promise.all([
      query,
      supabase.from('team_members').select('*').order('name'),
      supabase.from('tasks').select('*').order('title')
    ]);

    if (sheetsRes.data) setTimeSheets(sheetsRes.data);
    if (membersRes.data) setMembers(membersRes.data);
    if (tasksRes.data) setTasks(tasksRes.data);

    setLoading(false);
  }

  function openNewSheet() {
    setEditingSheet(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      start_time: '09:00',
      end_time: '18:00',
      break_hours: 1,
      task_id: '',
      project_name: '',
      activity_description: '',
      observations: ''
    });
    setShowModal(true);
  }

  function openEditSheet(sheet: TimeSheet) {
    setEditingSheet(sheet);
    setFormData({
      date: sheet.date,
      start_time: sheet.start_time || '09:00',
      end_time: sheet.end_time || '18:00',
      break_hours: sheet.break_hours || 0,
      task_id: sheet.task_id || '',
      project_name: sheet.project_name || '',
      activity_description: sheet.activity_description || '',
      observations: sheet.observations || ''
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const data = {
      ...formData,
      member_id: member?.id,
      task_id: formData.task_id || null,
      break_hours: Number(formData.break_hours)
    };

    if (editingSheet) {
      await supabase.from('time_sheets').update(data).eq('id', editingSheet.id);
    } else {
      await supabase.from('time_sheets').insert([data]);
    }

    setShowModal(false);
    loadData();
  }

  async function handleStatusChange(sheetId: string, status: 'approved' | 'rejected') {
    await supabase
      .from('time_sheets')
      .update({
        status,
        approved_by: member?.id,
        approved_at: new Date().toISOString()
      })
      .eq('id', sheetId);

    loadData();
  }

  async function exportToExcel() {
    alert('Exportação Excel será implementada em breve com o template fornecido');
  }

  const totalHours = timeSheets.reduce((sum, sheet) => sum + (sheet.total_hours || 0), 0);
  const totalOvertimeHours = timeSheets.reduce((sum, sheet) => sum + (sheet.is_overtime ? (sheet.overtime_hours || 0) : 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-500">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Folha de Horas</h2>
          <p className="text-slate-600 mt-1">
            Total: {totalHours.toFixed(2)} horas
            {totalOvertimeHours > 0 && <span className="text-amber-600 font-medium"> (+{totalOvertimeHours.toFixed(2)}h extra)</span>}
            {filters.start_date && filters.end_date && ` (${filters.start_date} a ${filters.end_date})`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportToExcel}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download className="w-5 h-5" />
            Exportar Excel
          </button>
          <button
            onClick={openNewSheet}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Registo
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-slate-600" />
          <h3 className="font-semibold text-slate-800">Filtros</h3>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isAdmin && (
            <select
              value={filters.member_id}
              onChange={(e) => setFilters({ ...filters, member_id: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Todos os colaboradores</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          )}

          <input
            type="date"
            value={filters.start_date}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            placeholder="Data início"
          />

          <input
            type="date"
            value={filters.end_date}
            onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            placeholder="Data fim"
          />

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Todos os status</option>
            <option value="pending">Pendente</option>
            <option value="approved">Aprovado</option>
            <option value="rejected">Rejeitado</option>
          </select>
        </div>

        {(filters.member_id || filters.start_date || filters.end_date || filters.status) && (
          <button
            onClick={() => setFilters({ member_id: '', start_date: '', end_date: '', status: '' })}
            className="text-sm text-blue-600 hover:text-blue-700 mt-3"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {timeSheets.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Clock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Nenhum registo de horas encontrado</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-slate-700">Data</th>
                  {isAdmin && <th className="text-left px-4 py-3 text-sm font-semibold text-slate-700">Colaborador</th>}
                  <th className="text-left px-4 py-3 text-sm font-semibold text-slate-700">Projeto/Tarefa</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-slate-700">Atividade</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-slate-700">Início</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-slate-700">Fim</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-slate-700">Horas</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-slate-700">Hora Extra</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-slate-700">Status</th>
                  {isAdmin && <th className="text-center px-4 py-3 text-sm font-semibold text-slate-700">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {timeSheets.map(sheet => (
                  <tr key={sheet.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-slate-800">
                      {new Date(sheet.date).toLocaleDateString('pt-BR')}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-sm text-slate-800">
                        {sheet.member?.name}
                      </td>
                    )}
                    <td className="px-4 py-3 text-sm text-slate-800">
                      <div className="flex items-center gap-1.5">
                        {sheet.task?.title || sheet.project_name || '-'}
                        {sheet.source === 'task_completion' && (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700" title="Registado automaticamente ao concluir a tarefa">
                            Auto
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 max-w-xs truncate">
                      {sheet.activity_description || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700 text-center">
                      {sheet.start_time?.substring(0, 5) || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700 text-center">
                      {sheet.end_time?.substring(0, 5) || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-800 text-center">
                      {sheet.total_hours?.toFixed(2) || '0.00'}h
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      {sheet.is_overtime && sheet.overtime_hours ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                          +{sheet.overtime_hours.toFixed(2)}h
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {sheet.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-700 text-xs rounded-full">
                          <Clock className="w-3 h-3" />
                          Pendente
                        </span>
                      )}
                      {sheet.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                          <CheckCircle className="w-3 h-3" />
                          Aprovado
                        </span>
                      )}
                      {sheet.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
                          <XCircle className="w-3 h-3" />
                          Rejeitado
                        </span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-center">
                        {sheet.status === 'pending' && (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleStatusChange(sheet.id, 'approved')}
                              className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors"
                              title="Aprovar"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleStatusChange(sheet.id, 'rejected')}
                              className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
                              title="Rejeitar"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">
                {editingSheet ? 'Editar Registo' : 'Novo Registo de Horas'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Data *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Tarefa (opcional)
                  </label>
                  <select
                    value={formData.task_id}
                    onChange={(e) => setFormData({ ...formData, task_id: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="">Nenhuma tarefa específica</option>
                    {tasks.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Nome do Projeto
                </label>
                <input
                  type="text"
                  value={formData.project_name}
                  onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  placeholder="Ex: Sistema de Gestão, Website Corporativo..."
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Hora Início *
                  </label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Hora Fim *
                  </label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Pausa (horas)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="8"
                    value={formData.break_hours}
                    onChange={(e) => setFormData({ ...formData, break_hours: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Descrição da Atividade *
                </label>
                <textarea
                  value={formData.activity_description}
                  onChange={(e) => setFormData({ ...formData, activity_description: e.target.value })}
                  required
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  placeholder="Descreva as atividades realizadas..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Observações
                </label>
                <textarea
                  value={formData.observations}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  placeholder="Observações adicionais..."
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingSheet ? 'Atualizar' : 'Criar'} Registo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
