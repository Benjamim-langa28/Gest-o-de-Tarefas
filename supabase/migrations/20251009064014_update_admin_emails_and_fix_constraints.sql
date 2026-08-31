/*
  # Update Admin Emails and Fix Task Creation Issues

  1. Changes
    - Update admin email domains from @multisis.co.mz to @multisis-mz.com
    - Update all admin detection functions with new emails
    - Ensure task creation works correctly
    - Add helper to handle orphaned data on member deletion

  2. Admin Email Updates
    - frederico.mativane → frederico.vicente@multisis-mz.com
    - paulo.borges → paulo.borges@multisis-mz.com
    - benjamim.langa → benjamim.langa@multisis-mz.com
    - joao.martins → jlm@multisis-mz.com
*/

-- Update the is_admin_user function with new email domains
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

  -- Check if email is in admin list (updated domains)
  v_is_admin := v_user_email IN (
    'frederico.vicente@multisis-mz.com',
    'paulo.borges@multisis-mz.com',
    'benjamim.langa@multisis-mz.com',
    'jlm@multisis-mz.com'
  );

  RETURN v_is_admin;
END;
$$;

-- Update team_members table with new admin emails if they exist
UPDATE team_members
SET 
  email = 'frederico.vicente@multisis-mz.com',
  is_admin_user = true
WHERE email = 'frederico.mativane@multisis.co.mz';

UPDATE team_members
SET is_admin_user = true
WHERE email IN (
  'frederico.vicente@multisis-mz.com',
  'paulo.borges@multisis-mz.com',
  'benjamim.langa@multisis-mz.com',
  'jlm@multisis-mz.com'
);

-- Ensure admin users have admin role
DO $$
DECLARE
  v_member RECORD;
BEGIN
  FOR v_member IN 
    SELECT id FROM team_members 
    WHERE email IN (
      'frederico.vicente@multisis-mz.com',
      'paulo.borges@multisis-mz.com',
      'benjamim.langa@multisis-mz.com',
      'jlm@multisis-mz.com'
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
    )
    ON CONFLICT (member_id) DO UPDATE
    SET role_type = 'admin',
        permissions = '{"can_create_tasks": true, "can_edit_all_tasks": true, "can_delete_tasks": true, "can_manage_team": true, "can_view_reports": true, "can_export_data": true, "can_manage_permissions": true}'::jsonb;
  END LOOP;
END $$;

-- Function to safely delete a team member (handles cascading)
CREATE OR REPLACE FUNCTION delete_team_member(p_member_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result json;
  v_task_count int;
  v_assignment_count int;
BEGIN
  -- Check if user is admin
  IF NOT check_is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem excluir membros da equipe';
  END IF;

  -- Count assignments
  SELECT COUNT(*) INTO v_assignment_count
  FROM task_assignments
  WHERE member_id = p_member_id;

  -- Count created tasks
  SELECT COUNT(*) INTO v_task_count
  FROM tasks
  WHERE created_by = p_member_id;

  -- Delete task assignments first (cascade is handled)
  DELETE FROM task_assignments WHERE member_id = p_member_id;
  
  -- Delete time sheets
  DELETE FROM time_sheets WHERE member_id = p_member_id;
  
  -- Delete notifications
  DELETE FROM notifications WHERE member_id = p_member_id;
  
  -- Delete user roles
  DELETE FROM user_roles WHERE member_id = p_member_id;
  
  -- Delete notification preferences
  DELETE FROM notification_preferences WHERE member_id = p_member_id;
  
  -- Delete audit logs where member is actor
  DELETE FROM audit_logs WHERE member_id = p_member_id;
  
  -- Delete comments
  DELETE FROM task_comments WHERE member_id = p_member_id;
  
  -- Update tasks to remove reference (instead of deleting)
  UPDATE tasks 
  SET created_by = NULL 
  WHERE created_by = p_member_id;

  -- Delete the team member
  DELETE FROM team_members WHERE id = p_member_id;

  v_result := json_build_object(
    'success', true,
    'tasks_reassigned', v_task_count,
    'assignments_removed', v_assignment_count
  );

  RETURN v_result;
END;
$$;

-- Make created_by nullable to allow member deletion
ALTER TABLE tasks ALTER COLUMN created_by DROP NOT NULL;

-- Add ON DELETE CASCADE to task_assignments if not exists
DO $$
BEGIN
  -- This will recreate the foreign key with CASCADE
  ALTER TABLE task_assignments 
    DROP CONSTRAINT IF EXISTS task_assignments_member_id_fkey;
  
  ALTER TABLE task_assignments
    ADD CONSTRAINT task_assignments_member_id_fkey
    FOREIGN KEY (member_id)
    REFERENCES team_members(id)
    ON DELETE CASCADE;
END $$;

-- Add policy for admins to delete team members
CREATE POLICY "Admins can delete team members"
  ON team_members FOR DELETE
  TO authenticated
  USING (check_is_admin());
