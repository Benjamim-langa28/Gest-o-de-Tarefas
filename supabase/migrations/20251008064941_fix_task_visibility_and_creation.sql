/*
  # Fix Task Visibility and Creation Issues

  1. Problem Analysis
    - Admins cannot see tasks in frontend (RLS too restrictive)
    - Collaborators cannot create tasks (INSERT policy issues)
    - Need to simplify and fix RLS policies

  2. Solutions
    - Fix tasks SELECT policy to allow admins to see all tasks
    - Fix tasks INSERT policy to allow anyone authenticated to create
    - Fix tasks UPDATE policy appropriately
    - Ensure admin detection works correctly
    - Add helper function to check admin by email

  3. Changes
    - Drop and recreate tasks RLS policies
    - Create function to check if user is admin by email
    - Simplify permission checking
*/

-- Drop existing problematic policies on tasks
DROP POLICY IF EXISTS "Admins can view all tasks" ON tasks;
DROP POLICY IF EXISTS "Users can view their assigned tasks" ON tasks;
DROP POLICY IF EXISTS "Team members can create tasks" ON tasks;
DROP POLICY IF EXISTS "Team members can update tasks" ON tasks;
DROP POLICY IF EXISTS "Team members can delete tasks" ON tasks;

-- Create function to check if user is admin by email
CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  v_user_email text;
  v_is_admin boolean;
BEGIN
  -- Get current user's email
  SELECT email INTO v_user_email
  FROM auth.users
  WHERE id = auth.uid();

  -- Check if email is in admin list
  v_is_admin := v_user_email IN (
    'frederico.mativane@multisis.co.mz',
    'paulo.borges@multisis.co.mz',
    'joao.martins@multisis.co.mz',
    'frederico.vicente@multisis-mz.com',
    'benjamim.langa@multisis.co.mz'
  );

  RETURN v_is_admin;
END;
$$;

-- Create simplified function to check admin status
CREATE OR REPLACE FUNCTION check_is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  RETURN (
    is_admin_user() OR
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );
END;
$$;

-- SELECT: Admins see all tasks, others see only their assigned tasks
CREATE POLICY "Tasks visibility policy"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    -- Admins can see all tasks
    check_is_admin()
    OR
    -- Users can see tasks assigned to them
    EXISTS (
      SELECT 1 FROM task_assignments ta
      JOIN team_members tm ON tm.id = ta.member_id
      WHERE ta.task_id = tasks.id
      AND tm.user_id = auth.uid()
    )
    OR
    -- Users can see tasks they created
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = auth.uid()
    )
  );

-- INSERT: Any authenticated user can create tasks
CREATE POLICY "Anyone can create tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Must be authenticated
    auth.uid() IS NOT NULL
  );

-- UPDATE: Can update if admin or if assigned to task
CREATE POLICY "Users can update tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (
    check_is_admin()
    OR
    EXISTS (
      SELECT 1 FROM task_assignments ta
      JOIN team_members tm ON tm.id = ta.member_id
      WHERE ta.task_id = tasks.id
      AND tm.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    check_is_admin()
    OR
    EXISTS (
      SELECT 1 FROM task_assignments ta
      JOIN team_members tm ON tm.id = ta.member_id
      WHERE ta.task_id = tasks.id
      AND tm.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = auth.uid()
    )
  );

-- DELETE: Only admins or task creator can delete
CREATE POLICY "Admins and creators can delete tasks"
  ON tasks FOR DELETE
  TO authenticated
  USING (
    check_is_admin()
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = auth.uid()
    )
  );

-- Fix user_roles policies to allow admins to manage
DROP POLICY IF EXISTS "Team members can view roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can manage roles" ON user_roles;

CREATE POLICY "Everyone can view their own role"
  ON user_roles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = user_roles.member_id
      AND team_members.user_id = auth.uid()
    )
    OR check_is_admin()
  );

CREATE POLICY "Admins can insert roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can update roles"
  ON user_roles FOR UPDATE
  TO authenticated
  USING (check_is_admin())
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can delete roles"
  ON user_roles FOR DELETE
  TO authenticated
  USING (check_is_admin());

-- Update role_permissions policies
DROP POLICY IF EXISTS "Admins can manage role permissions" ON role_permissions;

CREATE POLICY "Admins can insert role permissions"
  ON role_permissions FOR INSERT
  TO authenticated
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can delete role permissions"
  ON role_permissions FOR DELETE
  TO authenticated
  USING (check_is_admin());

-- Update roles policies
DROP POLICY IF EXISTS "Admins can manage roles" ON roles;

CREATE POLICY "Admins can insert roles"
  ON roles FOR INSERT
  TO authenticated
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can update roles"
  ON roles FOR UPDATE
  TO authenticated
  USING (check_is_admin())
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can delete roles"
  ON roles FOR DELETE
  TO authenticated
  USING (check_is_admin());

-- Update permissions policies
DROP POLICY IF EXISTS "Admins can manage permissions" ON permissions;

CREATE POLICY "Admins can insert permissions"
  ON permissions FOR INSERT
  TO authenticated
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can update permissions"
  ON permissions FOR UPDATE
  TO authenticated
  USING (check_is_admin())
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can delete permissions"
  ON permissions FOR DELETE
  TO authenticated
  USING (check_is_admin());

-- Ensure admin users are marked correctly in team_members
UPDATE team_members
SET is_admin_user = true
WHERE email IN (
  'frederico.mativane@multisis.co.mz',
  'paulo.borges@multisis.co.mz',
  'joao.martins@multisis.co.mz',
  'benjamim.langa@multisis.co.mz'
);

-- Ensure admin users have admin role
DO $$
DECLARE
  v_member RECORD;
BEGIN
  FOR v_member IN 
    SELECT id FROM team_members 
    WHERE email IN (
      'frederico.mativane@multisis.co.mz',
      'paulo.borges@multisis.co.mz',
      'joao.martins@multisis.co.mz',
      'benjamim.langa@multisis.co.mz'
    )
  LOOP
    -- Delete existing role if any
    DELETE FROM user_roles WHERE member_id = v_member.id;
    
    -- Insert admin role
    INSERT INTO user_roles (member_id, role_type, permissions)
    VALUES (
      v_member.id,
      'admin',
      '{"can_create_tasks": true, "can_edit_all_tasks": true, "can_delete_tasks": true, "can_manage_team": true, "can_view_reports": true, "can_export_data": true, "can_manage_permissions": true}'::jsonb
    );
  END LOOP;
END $$;

-- Create view for easy task querying with assignments
CREATE OR REPLACE VIEW tasks_with_assignments AS
SELECT 
  t.*,
  COALESCE(
    json_agg(
      json_build_object(
        'member_id', ta.member_id,
        'member_name', tm.name,
        'member_email', tm.email,
        'assigned_at', ta.assigned_at
      )
    ) FILTER (WHERE ta.id IS NOT NULL),
    '[]'::json
  ) as assignments
FROM tasks t
LEFT JOIN task_assignments ta ON ta.task_id = t.id
LEFT JOIN team_members tm ON tm.id = ta.member_id
GROUP BY t.id;

-- Grant access to the view
GRANT SELECT ON tasks_with_assignments TO authenticated;
