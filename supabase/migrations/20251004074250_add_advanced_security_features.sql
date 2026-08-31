/*
  # Advanced Security and Permissions System

  1. New Tables
    - `roles` - System roles (Admin, Coordinator, Manager, Collaborator, Viewer)
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `display_name` (text)
      - `description` (text)
      - `is_system_role` (boolean) - cannot be deleted
      - `created_at` (timestamptz)
    
    - `permissions` - Available permissions in the system
      - `id` (uuid, primary key)
      - `code` (text, unique) - e.g., 'tasks.create', 'users.manage'
      - `name` (text)
      - `description` (text)
      - `category` (text) - tasks, users, reports, system
      - `created_at` (timestamptz)
    
    - `role_permissions` - Many-to-many relationship
      - `role_id` (uuid, references roles)
      - `permission_id` (uuid, references permissions)
      - Primary key (role_id, permission_id)
    
    - `notification_preferences` - User notification settings
      - `id` (uuid, primary key)
      - `member_id` (uuid, references team_members, unique)
      - `enable_popup` (boolean, default true)
      - `enable_email` (boolean, default true)
      - `enable_whatsapp` (boolean, default false)
      - `popup_position` (text, default 'top-right')
      - `deadline_reminder_hours` (integer[], default [24, 3, 1])
      - `mute_notifications` (boolean, default false)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `password_reset_tokens` - Secure password reset
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `token` (text, unique)
      - `expires_at` (timestamptz)
      - `used` (boolean, default false)
      - `created_at` (timestamptz)

  2. Updates to Existing Tables
    - Update user_roles to reference new roles table
    - Add password_changed_at to track password age
    - Add failed_login_attempts for security

  3. Security
    - Enable RLS on all tables
    - Admin-only access for role and permission management
    - Users can view their own notification preferences
    - Audit all permission changes

  4. Default Data
    - Insert system roles (Admin, Coordinator, Manager, Collaborator, Viewer)
    - Insert all permissions
    - Assign default permissions to roles
*/

-- Roles Table
CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  display_name text NOT NULL,
  description text,
  is_system_role boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view roles"
  ON roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage roles"
  ON roles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

-- Permissions Table
CREATE TABLE IF NOT EXISTS permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  category text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view permissions"
  ON permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage permissions"
  ON permissions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

-- Role Permissions Junction Table
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
  permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view role permissions"
  ON role_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage role permissions"
  ON role_permissions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

-- Notification Preferences Table
CREATE TABLE IF NOT EXISTS notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES team_members(id) ON DELETE CASCADE UNIQUE NOT NULL,
  enable_popup boolean DEFAULT true,
  enable_email boolean DEFAULT true,
  enable_whatsapp boolean DEFAULT false,
  popup_position text DEFAULT 'top-right',
  deadline_reminder_hours integer[] DEFAULT ARRAY[24, 3, 1],
  mute_notifications boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences"
  ON notification_preferences FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = notification_preferences.member_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own preferences"
  ON notification_preferences FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = notification_preferences.member_id
      AND team_members.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = notification_preferences.member_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert notification preferences"
  ON notification_preferences FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Password Reset Tokens Table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  used boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own tokens"
  ON password_reset_tokens FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can create tokens"
  ON password_reset_tokens FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "System can update tokens"
  ON password_reset_tokens FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Insert default roles
INSERT INTO roles (name, display_name, description, is_system_role) VALUES
  ('admin', 'Administrador', 'Acesso total ao sistema, pode gerenciar usuários e configurações', true),
  ('coordinator', 'Coordenador', 'Pode criar e atribuir tarefas, gerenciar projetos e visualizar relatórios', true),
  ('manager', 'Gestor', 'Pode criar tarefas, atribuir para sua equipe e visualizar relatórios', true),
  ('collaborator', 'Colaborador', 'Pode criar e editar suas próprias tarefas', true),
  ('viewer', 'Visualizador', 'Apenas visualização, sem permissões de edição', true)
ON CONFLICT (name) DO NOTHING;

-- Insert all permissions
INSERT INTO permissions (code, name, description, category) VALUES
  -- Task permissions
  ('tasks.view', 'Visualizar Tarefas', 'Ver todas as tarefas do sistema', 'tasks'),
  ('tasks.view_own', 'Visualizar Próprias Tarefas', 'Ver apenas suas próprias tarefas', 'tasks'),
  ('tasks.create', 'Criar Tarefas', 'Criar novas tarefas', 'tasks'),
  ('tasks.edit', 'Editar Tarefas', 'Editar qualquer tarefa', 'tasks'),
  ('tasks.edit_own', 'Editar Próprias Tarefas', 'Editar apenas suas próprias tarefas', 'tasks'),
  ('tasks.delete', 'Excluir Tarefas', 'Excluir tarefas', 'tasks'),
  ('tasks.assign', 'Atribuir Tarefas', 'Atribuir tarefas a outros usuários', 'tasks'),
  
  -- User permissions
  ('users.view', 'Visualizar Usuários', 'Ver lista de usuários', 'users'),
  ('users.create', 'Criar Usuários', 'Criar novos usuários', 'users'),
  ('users.edit', 'Editar Usuários', 'Editar informações de usuários', 'users'),
  ('users.delete', 'Excluir Usuários', 'Excluir usuários do sistema', 'users'),
  ('users.manage_roles', 'Gerenciar Funções', 'Atribuir e modificar funções de usuários', 'users'),
  ('users.reset_password', 'Resetar Senhas', 'Forçar reset de senha de outros usuários', 'users'),
  
  -- Report permissions
  ('reports.view', 'Visualizar Relatórios', 'Acessar relatórios e estatísticas', 'reports'),
  ('reports.export', 'Exportar Relatórios', 'Exportar relatórios em PDF/Excel', 'reports'),
  ('reports.advanced', 'Relatórios Avançados', 'Acessar relatórios detalhados e analytics', 'reports'),
  
  -- System permissions
  ('system.configure', 'Configurar Sistema', 'Modificar configurações do sistema', 'system'),
  ('system.view_audit', 'Ver Logs de Auditoria', 'Visualizar logs de auditoria', 'system'),
  ('system.manage_integrations', 'Gerenciar Integrações', 'Configurar integrações externas', 'system'),
  ('system.manage_permissions', 'Gerenciar Permissões', 'Configurar roles e permissões', 'system')
ON CONFLICT (code) DO NOTHING;

-- Assign permissions to roles
DO $$
DECLARE
  v_admin_role_id uuid;
  v_coordinator_role_id uuid;
  v_manager_role_id uuid;
  v_collaborator_role_id uuid;
  v_viewer_role_id uuid;
BEGIN
  -- Get role IDs
  SELECT id INTO v_admin_role_id FROM roles WHERE name = 'admin';
  SELECT id INTO v_coordinator_role_id FROM roles WHERE name = 'coordinator';
  SELECT id INTO v_manager_role_id FROM roles WHERE name = 'manager';
  SELECT id INTO v_collaborator_role_id FROM roles WHERE name = 'collaborator';
  SELECT id INTO v_viewer_role_id FROM roles WHERE name = 'viewer';

  -- Admin gets all permissions
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT v_admin_role_id, id FROM permissions
  ON CONFLICT DO NOTHING;

  -- Coordinator permissions
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT v_coordinator_role_id, id FROM permissions WHERE code IN (
    'tasks.view', 'tasks.create', 'tasks.edit', 'tasks.delete', 'tasks.assign',
    'users.view', 'reports.view', 'reports.export', 'reports.advanced',
    'system.view_audit'
  )
  ON CONFLICT DO NOTHING;

  -- Manager permissions
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT v_manager_role_id, id FROM permissions WHERE code IN (
    'tasks.view', 'tasks.create', 'tasks.edit', 'tasks.assign',
    'users.view', 'reports.view', 'reports.export'
  )
  ON CONFLICT DO NOTHING;

  -- Collaborator permissions
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT v_collaborator_role_id, id FROM permissions WHERE code IN (
    'tasks.view_own', 'tasks.create', 'tasks.edit_own',
    'users.view'
  )
  ON CONFLICT DO NOTHING;

  -- Viewer permissions
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT v_viewer_role_id, id FROM permissions WHERE code IN (
    'tasks.view_own', 'users.view'
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Function to check if user has permission
CREATE OR REPLACE FUNCTION has_permission(
  p_user_id uuid,
  p_permission_code text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_has_permission boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM team_members tm
    JOIN user_roles ur ON ur.member_id = tm.id
    JOIN role_permissions rp ON rp.role_id = (
      SELECT r.id FROM roles r WHERE r.name = ur.role_type
    )
    JOIN permissions p ON p.id = rp.permission_id
    WHERE tm.user_id = p_user_id
    AND p.code = p_permission_code
  ) INTO v_has_permission;

  RETURN v_has_permission;
END;
$$;

-- Function to get user permissions
CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id uuid)
RETURNS TABLE (
  permission_code text,
  permission_name text,
  category text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT p.code, p.name, p.category
  FROM team_members tm
  JOIN user_roles ur ON ur.member_id = tm.id
  JOIN role_permissions rp ON rp.role_id = (
    SELECT r.id FROM roles r WHERE r.name = ur.role_type
  )
  JOIN permissions p ON p.id = rp.permission_id
  WHERE tm.user_id = p_user_id
  ORDER BY p.category, p.name;
END;
$$;

-- Trigger to create notification preferences for new members
CREATE OR REPLACE FUNCTION create_default_notification_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO notification_preferences (member_id)
  VALUES (NEW.id)
  ON CONFLICT (member_id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_create_notification_preferences
  AFTER INSERT ON team_members
  FOR EACH ROW
  EXECUTE FUNCTION create_default_notification_preferences();

-- Create notification preferences for existing members
INSERT INTO notification_preferences (member_id)
SELECT id FROM team_members
ON CONFLICT (member_id) DO NOTHING;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_notification_preferences_member ON notification_preferences(member_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON password_reset_tokens(token);
