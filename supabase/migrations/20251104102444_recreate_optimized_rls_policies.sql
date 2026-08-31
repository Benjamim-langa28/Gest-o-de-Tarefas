/*
  # Recreate Optimized RLS Policies - Part 3
  
  All policies now use (select auth.uid()) and (select auth.jwt())
  instead of direct auth function calls for optimal performance
*/

-- ===== Team Members Policies =====
CREATE POLICY "Users can insert their own member profile"
  ON team_members FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update their own member profile"
  ON team_members FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- ===== Task Comments Policies =====
CREATE POLICY "Comment authors can update their comments"
  ON task_comments FOR UPDATE
  TO authenticated
  USING (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ))
  WITH CHECK (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ));

CREATE POLICY "Comment authors can delete their comments"
  ON task_comments FOR DELETE
  TO authenticated
  USING (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ));

-- ===== User Roles Policies (Consolidated) =====
CREATE POLICY "Everyone can view their own role"
  ON user_roles FOR SELECT
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR check_is_admin()
  );

CREATE POLICY "Admins can manage roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can manage roles updates"
  ON user_roles FOR UPDATE
  TO authenticated
  USING (check_is_admin())
  WITH CHECK (check_is_admin());

CREATE POLICY "Admins can manage roles delete"
  ON user_roles FOR DELETE
  TO authenticated
  USING (check_is_admin());

-- ===== Task Documents Policies =====
CREATE POLICY "Document uploaders can delete their documents"
  ON task_documents FOR DELETE
  TO authenticated
  USING (uploaded_by IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ));

-- ===== Notifications Policies =====
CREATE POLICY "Members can view their own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ));

CREATE POLICY "Members can update their own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ))
  WITH CHECK (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ));

-- ===== Notification Preferences Policies =====
CREATE POLICY "Users can view their own preferences"
  ON notification_preferences FOR SELECT
  TO authenticated
  USING (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ));

CREATE POLICY "Users can update their own preferences"
  ON notification_preferences FOR UPDATE
  TO authenticated
  USING (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ))
  WITH CHECK (member_id IN (
    SELECT id FROM team_members WHERE user_id = (select auth.uid())
  ));

-- ===== Password Reset Tokens Policies =====
CREATE POLICY "Users can view their own tokens"
  ON password_reset_tokens FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- ===== Task Assignments Policies =====
CREATE POLICY "Users can view their own assignments"
  ON task_assignments FOR SELECT
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR check_is_admin()
  );

-- ===== Time Sheets Policies =====
CREATE POLICY "Users can view their own time sheets"
  ON time_sheets FOR SELECT
  TO authenticated
  USING (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR check_is_admin()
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
    OR check_is_admin()
  )
  WITH CHECK (
    member_id IN (
      SELECT id FROM team_members WHERE user_id = (select auth.uid())
    )
    OR check_is_admin()
  );

-- ===== Tasks Policies =====
CREATE POLICY "Tasks visibility policy"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    check_is_admin()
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
    check_is_admin()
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
    check_is_admin()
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
    check_is_admin()
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.id = tasks.created_by
      AND tm.user_id = (select auth.uid())
    )
  );

-- ===== Recreate Security Barrier View =====
DROP VIEW IF EXISTS tasks_with_assignments;

CREATE VIEW tasks_with_assignments WITH (security_barrier) AS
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

GRANT SELECT ON tasks_with_assignments TO authenticated;
