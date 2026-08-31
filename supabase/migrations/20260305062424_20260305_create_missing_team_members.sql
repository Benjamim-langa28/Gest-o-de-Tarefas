/*
  # Criar membros da equipe em falta

  1. Adicionamos os membros de equipe para Agnaldo Aguiar e Estevão Pedro
  2. Configuramos as permissões para Moises ter acesso à gestão comercial
*/

INSERT INTO team_members (user_id, name, email, role, is_admin_user, created_at)
VALUES
  ('35c8a959-c52b-48e1-b3f4-2b4bd3f889e6', 'Agnaldo Aguiar', 'agnaldo.aguiar@multisis-mz.com', 'Membro da Equipe', false, now()),
  ('29a4b3a1-819c-4a1d-a0e4-6ba0888e2e24', 'Estevão Pedro', 'estevao.pedro@multisis-mz.com', 'Membro da Equipe', false, now())
ON CONFLICT (email) DO NOTHING;

INSERT INTO user_roles (member_id, role_type, permissions)
SELECT tm.id, 'sales_manager', jsonb_build_object(
  'can_manage_sales', true,
  'can_view_clients', true,
  'can_edit_clients', true,
  'can_manage_contacts', true,
  'can_export_data', true,
  'can_manage_team', false,
  'can_create_tasks', true,
  'can_delete_tasks', false,
  'can_view_reports', true,
  'can_edit_all_tasks', false
)
FROM team_members tm
WHERE tm.email = 'moises.mangue@multisis-mz.com'
AND NOT EXISTS (
  SELECT 1 FROM user_roles ur WHERE ur.member_id = tm.id
);