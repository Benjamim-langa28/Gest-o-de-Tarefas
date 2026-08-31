import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, CreditCard as Edit2, Trash2, Search } from 'lucide-react';

interface SalesContact {
  id: string;
  user_id: string;
  solution: string;
  contact_name: string;
  company: string;
  company_email: string;
  phone: string;
  address: string;
  status: string;
  priority: string;
  notes: string;
  visit_date: string;
  source: string;
  project: string;
}

const STATUS_OPTIONS = ['prospect', 'qualified', 'negotiation', 'closed_won', 'closed_lost'];
const PRIORITY_OPTIONS = ['baixa', 'média', 'alta'];
const SOURCE_OPTIONS = ['referência', 'cold_call', 'evento', 'website', 'linkedin', 'outro'];

export default function SalesContactsManager() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<SalesContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<SalesContact>>({
    solution: '',
    contact_name: '',
    company: '',
    company_email: '',
    phone: '',
    address: '',
    status: 'prospect',
    priority: 'média',
    notes: '',
    visit_date: '',
    source: '',
    project: '',
  });

  useEffect(() => {
    loadContacts();
  }, []);

  async function loadContacts() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('sales_contacts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setContacts(data || []);
    } catch (error) {
      console.error('Error loading contacts:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    try {
      if (editingId) {
        const { error } = await supabase
          .from('sales_contacts')
          .update(formData)
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('sales_contacts')
          .insert([{ ...formData, user_id: user.id }]);
        if (error) throw error;
      }
      await loadContacts();
      resetForm();
      setShowForm(false);
    } catch (error) {
      console.error('Error saving contact:', error);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja remover este cliente?')) return;
    try {
      const { error } = await supabase
        .from('sales_contacts')
        .delete()
        .eq('id', id);
      if (error) throw error;
      await loadContacts();
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  }

  function handleEdit(contact: SalesContact) {
    setFormData(contact);
    setEditingId(contact.id);
    setShowForm(true);
  }

  function resetForm() {
    setFormData({
      solution: '',
      contact_name: '',
      company: '',
      company_email: '',
      phone: '',
      address: '',
      status: 'prospect',
      priority: 'média',
      notes: '',
      visit_date: '',
      source: '',
      project: '',
    });
    setEditingId(null);
  }

  const filteredContacts = contacts.filter(
    (contact) =>
      contact.contact_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.company_email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      prospect: 'bg-gray-100 text-gray-800',
      qualified: 'bg-blue-100 text-blue-800',
      negotiation: 'bg-yellow-100 text-yellow-800',
      closed_won: 'bg-green-100 text-green-800',
      closed_lost: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      baixa: 'bg-blue-100 text-blue-800',
      média: 'bg-yellow-100 text-yellow-800',
      alta: 'bg-red-100 text-red-800',
    };
    return colors[priority] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return <div className="text-center py-8">Carregando clientes...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Gestão de Clientes</h2>
        <button
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Novo Cliente
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-lg border border-slate-200 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Solução
              </label>
              <input
                type="text"
                value={formData.solution || ''}
                onChange={(e) => setFormData({ ...formData, solution: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nome de Contacto *
              </label>
              <input
                type="text"
                required
                value={formData.contact_name || ''}
                onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Empresa *
              </label>
              <input
                type="text"
                required
                value={formData.company || ''}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={formData.company_email || ''}
                onChange={(e) => setFormData({ ...formData, company_email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Telefone
              </label>
              <input
                type="tel"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Endereço
              </label>
              <input
                type="text"
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                value={formData.status || 'prospect'}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Prioridade
              </label>
              <select
                value={formData.priority || 'média'}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                {PRIORITY_OPTIONS.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Data da Visita
              </label>
              <input
                type="date"
                value={formData.visit_date || ''}
                onChange={(e) => setFormData({ ...formData, visit_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Proveniência
              </label>
              <select
                value={formData.source || ''}
                onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                <option value="">Selecionar...</option>
                {SOURCE_OPTIONS.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Observações
              </label>
              <textarea
                value={formData.notes || ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                rows={3}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {editingId ? 'Atualizar' : 'Adicionar'} Cliente
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="bg-slate-300 text-slate-800 px-4 py-2 rounded-lg hover:bg-slate-400 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-2 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, empresa ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {filteredContacts.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          {contacts.length === 0 ? 'Nenhum cliente registado' : 'Nenhum cliente encontrado'}
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredContacts.map((contact) => (
            <div
              key={contact.id}
              className="bg-white p-6 rounded-lg border border-slate-200 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-800">{contact.contact_name}</h3>
                  <p className="text-sm text-slate-600">{contact.company}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(contact)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(contact.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {contact.solution && (
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-semibold">Solução</p>
                    <p className="text-sm text-slate-800">{contact.solution}</p>
                  </div>
                )}
                {contact.company_email && (
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-semibold">Email</p>
                    <p className="text-sm text-slate-800 break-all">{contact.company_email}</p>
                  </div>
                )}
                {contact.phone && (
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-semibold">Telefone</p>
                    <p className="text-sm text-slate-800">{contact.phone}</p>
                  </div>
                )}
                {contact.address && (
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-semibold">Endereço</p>
                    <p className="text-sm text-slate-800">{contact.address}</p>
                  </div>
                )}
                {contact.visit_date && (
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-semibold">Data da Visita</p>
                    <p className="text-sm text-slate-800">{contact.visit_date}</p>
                  </div>
                )}
                {contact.source && (
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-semibold">Proveniência</p>
                    <p className="text-sm text-slate-800">{contact.source}</p>
                  </div>
                )}
              </div>

              <div className="flex gap-2 mb-4">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(contact.status)}`}>
                  {contact.status}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityColor(contact.priority)}`}>
                  {contact.priority}
                </span>
              </div>

              {contact.notes && (
                <div className="pt-4 border-t border-slate-200">
                  <p className="text-xs text-slate-500 uppercase font-semibold mb-2">Observações</p>
                  <p className="text-sm text-slate-700">{contact.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
