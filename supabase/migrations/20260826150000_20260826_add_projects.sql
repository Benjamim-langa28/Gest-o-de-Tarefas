/*
  # Adiciona Projetos ao sistema

  1. Nova tabela
    - `projects`: id, name, description, created_by (team_member), created_at.

  2. Ligação com tasks
    - Adiciona `project_id` (nullable) a `tasks`, referenciando `projects`.
    - Quando um projeto é apagado, as tarefas ligadas a ele ficam sem projeto
      (não são apagadas).

  3. Segurança (RLS)
    - Qualquer colaborador autenticado pode ver todos os projetos (para poder
      escolhê-los ao criar uma tarefa).
    - Só quem criou o projeto pode editá-lo ou apagá-lo.
*/

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_by uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY projects_select ON public.projects
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY projects_insert ON public.projects
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.id = created_by AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY projects_update ON public.projects
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.id = projects.created_by AND tm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.id = created_by AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY projects_delete ON public.projects
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.id = projects.created_by AND tm.user_id = auth.uid()
    )
  );

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON public.tasks(project_id);
