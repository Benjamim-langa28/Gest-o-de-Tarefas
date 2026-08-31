import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Project } from '../lib/supabase';
import { FolderKanban, Plus, Trash2, X } from 'lucide-react';

type ProjectWithCounts = Project & {
  created_member?: { id: string; name: string } | null;
  task_count?: number;
};

export default function ProjectsManager() {
  const { member } = useAuth();
  const [projects, setProjects] = useState<ProjectWithCounts[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    setLoading(true);

    const { data } = await supabase
      .from('projects')
      .select('*, created_member:team_members(id, name), tasks(count)')
      .order('created_at', { ascending: false });

    if (data) {
      setProjects(
        data.map((p: any) => ({
          ...p,
          task_count: p.tasks?.[0]?.count ?? 0,
        }))
      );
    }

    setLoading(false);
  }

  function openNewProject() {
    setName('');
    setDescription('');
    setError('');
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('O nome do projeto é obrigatório.');
      return;
    }

    setSaving(true);
    setError('');

    const { error: insertError } = await supabase.from('projects').insert({
      name: name.trim(),
      description: description.trim() || null,
      created_by: member?.id ?? null,
    });

    setSaving(false);

    if (insertError) {
      setError('Não foi possível criar o projeto. Tente novamente.');
      return;
    }

    setShowModal(false);
    loadProjects();
  }

  async function handleDelete(project: ProjectWithCounts) {
    const message = project.task_count
      ? `Tem a certeza que deseja eliminar "${project.name}"?\n\nEste projeto tem ${project.task_count} tarefa(s) associada(s). As tarefas serão mantidas, mas ficarão sem projeto.`
      : `Tem a certeza que deseja eliminar "${project.name}"?`;

    if (!confirm(message)) return;

    setDeletingId(project.id);
    const { error: deleteError } = await supabase.from('projects').delete().eq('id', project.id);
    setDeletingId(null);

    if (deleteError) {
      alert('Não foi possível eliminar o projeto. Pode não ter permissão (só quem criou o projeto o pode apagar).');
      return;
    }

    loadProjects();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Projetos</h2>
          <p className="text-sm text-slate-500">Crie projetos para organizar as tarefas do tipo "Projeto".</p>
        </div>
        <button
          onClick={openNewProject}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Novo Projeto
        </button>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Carregando...</div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
          <FolderKanban className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm text-slate-500">Ainda não há projetos criados.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div key={project.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">{project.name}</h3>
                    {project.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{project.description}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(project)}
                  disabled={deletingId === project.id}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  title="Eliminar projeto"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                <span>{project.created_member?.name ?? 'Criador desconhecido'}</span>
                <span>{project.task_count ?? 0} tarefa(s)</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-900">Novo Projeto</h3>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Nome *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Renovação do site"
                  autoFocus
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Descrição</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhes do projeto..."
                  rows={3}
                  className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'A guardar...' : 'Criar Projeto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
