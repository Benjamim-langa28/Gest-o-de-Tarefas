/*
  # Fix Admin Function and Recreate Simplified Policies
  
  Ensure is_admin_user function exists and policies work correctly
*/

-- Ensure is_admin_user exists with proper schema
CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = pg_catalog
AS $$
DECLARE
  v_user_email text;
BEGIN
  SELECT email INTO v_user_email
  FROM auth.users
  WHERE id = (select auth.uid());

  RETURN v_user_email IN (
    'frederico.vicente@multisis-mz.com',
    'paulo.borges@multisis-mz.com',
    'benjamim.langa@multisis-mz.com',
    'jlm@multisis-mz.com'
  );
END;
$$;

-- ===== User Roles Policies =====
CREATE POLICY "Everyone can view their own role"
  ON user_roles FOR SELECT
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR is_admin_user()
  );

CREATE POLICY "Admins can manage roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (is_admin_user());

CREATE POLICY "Admins can manage roles updates"
  ON user_roles FOR UPDATE
  TO authenticated
  USING (is_admin_user())
  WITH CHECK (is_admin_user());

CREATE POLICY "Admins can manage roles delete"
  ON user_roles FOR DELETE
  TO authenticated
  USING (is_admin_user());

-- ===== Task Assignments Policies =====
CREATE POLICY "Users can view their own assignments"
  ON task_assignments FOR SELECT
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR is_admin_user()
  );

-- ===== Time Sheets Policies =====
CREATE POLICY "Users can view their own time sheets"
  ON time_sheets FOR SELECT
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR is_admin_user()
  );

CREATE POLICY "Users can create their own time sheets"
  ON time_sheets FOR INSERT
  TO authenticated
  WITH CHECK (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can update their own time sheets"
  ON time_sheets FOR UPDATE
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR is_admin_user()
  )
  WITH CHECK (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR is_admin_user()
  );

-- ===== Tasks Policies - Simplified =====
CREATE POLICY "Tasks visibility policy"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    is_admin_user()
    OR
    EXISTS (
      SELECT 1 FROM task_assignments ta
      JOIN team_members tm ON tm.id = ta.member_id
      WHERE ta.task_id = tasks.id
      AND tm.user_id = (select auth.uid())
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Anyone can create tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IS NOT NULL);

CREATE POLICY "Users can update tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (
    is_admin_user()
    OR
    EXISTS (
      SELECT 1 FROM task_assignments ta
      JOIN team_members tm ON tm.id = ta.member_id
      WHERE ta.task_id = tasks.id
      AND tm.user_id = (select auth.uid())
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    is_admin_user()
    OR
    EXISTS (
      SELECT 1 FROM task_assignments ta
      JOIN team_members tm ON tm.id = ta.member_id
      WHERE ta.task_id = tasks.id
      AND tm.user_id = (select auth.uid())
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Admins and creators can delete tasks"
  ON tasks FOR DELETE
  TO authenticated
  USING (
    is_admin_user()
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = (select auth.uid())
    )
  );
