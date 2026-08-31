import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { TaskTemplate, ActivityCategory, TeamMember } from '../lib/supabase';
import { Plus, Play, CreditCard as Edit2, Trash2, Copy, Clock } from 'lucide-react';

export default function TaskTemplates() {
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [categories, setCategories] = useState<ActivityCategory[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<TaskTemplate | null>(null);
  const { member } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category_id: '',
    priority: 'important_not_urgent',
    task_type: 'routine',
    default_assigned_to: '',
    is_recurring: false,
    recurrence_pattern: 'weekly',
    recurrence_interval: 1
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [templatesRes, categoriesRes, membersRes] = await Promise.all([
      supabase
        .from('task_templates')
        .select('*, category:activity_categories(*), default_assignee:team_members(*)')
        .order('created_at', { ascending: false }),
      supabase.from('activity_categories').select('*').order('name'),
      supabase.from('team_members').select('*').order('name')
    ]);

    if (templatesRes.data) setTemplates(templatesRes.data);
    if (categoriesRes.data) setCategories(categoriesRes.data);
    if (membersRes.data) setMembers(membersRes.data);

    setLoading(false);
  }

  function openNewTemplate() {
    setEditingTemplate(null);
    setFormData({
      name: '',
      description: '',
      category_id: '',
      priority: 'important_not_urgent',
      task_type: 'routine',
      default_assigned_to: '',
      is_recurring: false,
      recurrence_pattern: 'weekly',
      recurrence_interval: 1
    });
    setShowModal(true);
  }

  function openEditTemplate(template: TaskTemplate) {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || '',
      category_id: template.category_id || '',
      priority: template.priority,
      task_type: template.task_type,
      default_assigned_to: template.default_assigned_to || '',
      is_recurring: template.is_recurring,
      recurrence_pattern: template.recurrence_pattern || 'weekly',
      recurrence_interval: template.recurrence_interval
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const data = {
      ...formData,
      category_id: formData.category_id || null,
      default_assigned_to: formData.default_assigned_to || null,
      created_by: member?.id
    };

    if (editingTemplate) {
      await supabase.from('task_templates').update(data).eq('id', editingTemplate.id);
    } else {
      await supabase.from('task_templates').insert([data]);
    }

    setShowModal(false);
    loadData();
  }

  async function createTaskFromTemplate(template: TaskTemplate) {
    const task = {
      title: template.name,
      description: template.description,
      category_id: template.category_id,
      assigned_to: template.default_assigned_to,
      priority: template.priority,
      status: 'pending',
      task_type: template.task_type,
      created_by: member?.id
    };

    await supabase.from('tasks').insert([task]);
    alert('Tarefa criada com sucesso!');
  }

  async function deleteTemplate(id: string) {
    if (!confirm('Deseja excluir este template?')) return;
    await supabase.from('task_templates').delete().eq('id', id);
    loadData();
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Templates de Tarefas</h2>
          <p className="text-slate-600 mt-1">
            Crie modelos para tarefas recorrentes e economize tempo
          </p>
        </div>
        <button
          onClick={openNewTemplate}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Novo Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Copy className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Nenhum template criado ainda</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map(template => (
            <div
              key={template.id}
              className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800">{template.name}</h3>
                  {template.description && (
                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                      {template.description}
                    </p>
                  )}
                </div>
                {template.is_recurring && (
                  <Clock className="w-5 h-5 text-blue-600 flex-shrink-0" />
                )}
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {template.category && (
                  <span
                    className="text-xs px-2 py-1 rounded"
                    style={{
                      backgroundColor: template.category.color + '20',
                      color: template.category.color
                    }}
                  >
                    {template.category.name}
                  </span>
                )}
                <span className="text-xs px-2 py-1 bg-slate-100 text-slate-700 rounded">
                  {template.task_type === 'routine' ? 'Rotina' : 'Projeto'}
                </span>
                {template.is_recurring && (
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">
                    {template.recurrence_pattern === 'daily' && 'Diário'}
                    {template.recurrence_pattern === 'weekly' && 'Semanal'}
                    {template.recurrence_pattern === 'monthly' && 'Mensal'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-200">
                <button
                  onClick={() => createTaskFromTemplate(template)}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  <Play className="w-4 h-4" />
                  Criar Tarefa
                </button>
                <button
                  onClick={() => openEditTemplate(template)}
                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteTemplate(template.id)}
                  className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">
                {editingTemplate ? 'Editar Template' : 'Novo Template'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Nome do Template *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Reunião semanal de equipe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Descrição do template..."
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Categoria
                  </label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Sem categoria</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Responsável Padrão
                  </label>
                  <select
                    value={formData.default_assigned_to}
                    onChange={(e) => setFormData({ ...formData, default_assigned_to: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Não atribuído</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Prioridade *
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="urgent_important">Urgente e Importante</option>
                    <option value="important_not_urgent">Importante, Não Urgente</option>
                    <option value="urgent_not_important">Urgente, Não Importante</option>
                    <option value="neither">Nem Urgente, Nem Importante</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Tipo *
                  </label>
                  <select
                    value={formData.task_type}
                    onChange={(e) => setFormData({ ...formData, task_type: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="routine">Rotina</option>
                    <option value="project">Projeto</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_recurring}
                    onChange={(e) => setFormData({ ...formData, is_recurring: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Tarefa Recorrente
                  </span>
                </label>

                {formData.is_recurring && (
                  <div className="grid md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Padrão de Recorrência
                      </label>
                      <select
                        value={formData.recurrence_pattern}
                        onChange={(e) => setFormData({ ...formData, recurrence_pattern: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="daily">Diário</option>
                        <option value="weekly">Semanal</option>
                        <option value="monthly">Mensal</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Intervalo
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={formData.recurrence_interval}
                        onChange={(e) => setFormData({ ...formData, recurrence_interval: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}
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
                  {editingTemplate ? 'Atualizar' : 'Criar'} Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
