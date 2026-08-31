-- ===========================
-- Multisis Activity Coordination System (DDL corrigido)
-- ===========================

-- 0) Extensão para UUID
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) Tipos ENUM para maior integridade
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'task_status') THEN
    CREATE TYPE task_status AS ENUM ('pending','in_progress','completed','cancelled');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'task_priority') THEN
    CREATE TYPE task_priority AS ENUM (
      'urgent_important',
      'important_not_urgent',
      'urgent_not_important',
      'neither'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'task_type') THEN
    CREATE TYPE task_type AS ENUM ('routine','project');
  END IF;
END$$;


-- ===========================
-- Team Members
-- ===========================
CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL, -- assumir 1:1 entre auth.user e team_member; remova UNIQUE se aceitar múltiplos perfis por user
  name text NOT NULL,
  role text NOT NULL DEFAULT 'Membro da Equipe',
  email text UNIQUE NOT NULL,
  avatar_url text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Policies: só autenticados podem ver; só podem inserir/actualizar o seu próprio perfil
-- SELECT: permitir leitura a utilizadores autenticados (ajuste se quiser restrição por org)
CREATE POLICY team_members_select ON team_members
  FOR SELECT TO authenticated
  USING (true);

-- INSERT: o campo user_id deve corresponder ao auth.uid()
CREATE POLICY team_members_insert_own ON team_members
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: só o próprio user pode editar o seu registo
CREATE POLICY team_members_update_own ON team_members
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: opcional — permitir só ao próprio apagar (ou admins se tiver role)
CREATE POLICY team_members_delete_own ON team_members
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);


-- ===========================
-- Activity Categories
-- ===========================
CREATE TABLE IF NOT EXISTS activity_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text NOT NULL DEFAULT '#3B82F6',
  created_at timestamptz DEFAULT now(),
  CONSTRAINT activity_categories_name_unique UNIQUE (name)
);

ALTER TABLE activity_categories ENABLE ROW LEVEL SECURITY;

-- SELECT: qualquer autenticado pode ver categorias
CREATE POLICY activity_categories_select ON activity_categories
  FOR SELECT TO authenticated
  USING (true);

-- INSERT/UPDATE/DELETE: apenas utilizadores que sejam team_members (i.e., estejam mapeados para auth.uid())
-- Isto garante que apenas membros registados criem/alterem categorias
CREATE POLICY activity_categories_insert_members_only ON activity_categories
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members tm WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY activity_categories_update_members_only ON activity_categories
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm WHERE tm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members tm WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY activity_categories_delete_members_only ON activity_categories
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm WHERE tm.user_id = auth.uid()
    )
  );


-- ===========================
-- Tasks
-- ===========================
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category_id uuid REFERENCES activity_categories(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES team_members(id) ON DELETE SET NULL,
  created_by uuid REFERENCES team_members(id) ON DELETE SET NULL,
  priority task_priority NOT NULL DEFAULT 'important_not_urgent',
  status task_status NOT NULL DEFAULT 'pending',
  task_type task_type NOT NULL DEFAULT 'routine',
  due_date date,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- Trigger function para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_updated_at ON tasks;
CREATE TRIGGER trg_set_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- Policies for tasks:
-- 1) SELECT: permitir a todos os autenticados ver (ajuste se quiser restriction por org)
CREATE POLICY tasks_select ON tasks
  FOR SELECT TO authenticated
  USING (true);

-- 2) INSERT: garantir que created_by corresponde ao team_member do auth.uid()
CREATE POLICY tasks_insert ON tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = created_by
        AND tm.user_id = auth.uid()
    )
  );

-- 3) UPDATE: só o creator (created_by) ou o assignee (assigned_to) podem atualizar
--    WITH CHECK garante que created_by não é alterado para um id que não pertença ao utilizador (i.e., não pode "forjar" created_by)
CREATE POLICY tasks_update ON tasks
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE (tm.id = tasks.created_by OR tm.id = tasks.assigned_to)
        AND tm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    (
      -- manter created_by igual ao anterior OU (se for alterado) só permitir alterá-lo para o próprio user
      NEW.created_by = tasks.created_by
    )
    OR
    (
      EXISTS (
        SELECT 1 FROM team_members tm2
        WHERE tm2.id = NEW.created_by
          AND tm2.user_id = auth.uid()
      )
    )
  );

-- 4) DELETE: permitir só ao creator apagar (ou modifique se quiser permitir assignee/admin)
CREATE POLICY tasks_delete ON tasks
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
        AND tm.user_id = auth.uid()
    )
  );


-- ===========================
-- Task Comments
-- ===========================
CREATE TABLE IF NOT EXISTS task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  member_id uuid REFERENCES team_members(id) ON DELETE CASCADE NOT NULL,
  comment text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;

-- SELECT: todos membros autenticados podem ver comentários (ajuste se quiser)
CREATE POLICY task_comments_select ON task_comments
  FOR SELECT TO authenticated
  USING (true);

-- INSERT: só permite criar um comentário se member_id corresponder ao auth.uid()
CREATE POLICY task_comments_insert ON task_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = member_id
        AND tm.user_id = auth.uid()
    )
  );

-- UPDATE: só o autor do comentário (member_id -> user_id) pode atualizar
CREATE POLICY task_comments_update ON task_comments
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = task_comments.member_id
        AND tm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = NEW.member_id
        AND tm.user_id = auth.uid()
    )
  );

-- DELETE: só o autor pode apagar
CREATE POLICY task_comments_delete ON task_comments
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = task_comments.member_id
        AND tm.user_id = auth.uid()
    )
  );


-- ===========================
-- Defaults, Indexes and Seed Data
-- ===========================

-- Seed categories (ON CONFLICT por UNIQUE name)
INSERT INTO activity_categories (name, color) VALUES
  ('Comercial/Vendas', '#10B981'),
  ('Suporte ao Cliente', '#3B82F6'),
  ('Técnico/TI', '#8B5CF6'),
  ('Administrativo', '#F59E0B'),
  ('Financeiro', '#EF4444'),
  ('Projetos', '#6366F1'),
  ('Reuniões', '#EC4899')
ON CONFLICT (name) DO NOTHING;

-- Indexes úteis
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_tasks_category_id ON tasks(category_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_task_comments_task_id ON task_comments(task_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user_id ON team_members(user_id);

-- ===========================
-- Observações Finais / Ajustes que pode querer fazer depois
-- ===========================
-- 1) Se a sua aplicação suporta multi-tenant (organizações), adicione organization_id nas tabelas relevantes
--    e atualize as policies para verificar tm.organization_id = NEW.organization_id AND org member check.
--
-- 2) Pode querer roles/claims (ex.: admin) para permitir funções administrativas que ignorem algumas restrições.
--
-- 3) Caso queira permitir que admin (role) faça coisas, adapte policies para TO authenticated, role_admin OR the checks above.
--
-- 4) Se não usar Supabase, substitua auth.uid() e role 'authenticated' pelo método de autenticação do seu sistema.
--
-- ===========================
-- FIM
-- ===========================
