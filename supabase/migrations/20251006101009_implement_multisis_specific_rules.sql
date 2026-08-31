/*
  # Multisis-Specific Business Rules Implementation

  1. Admin Users Configuration
    - Create specific admin users: frederico.mativane, paulo.borges, joao.martins, benjamim.langa
    - Ensure these users have full admin privileges
  
  2. Task Assignment Limits
    - Modify tasks table to support multiple assignees (up to 3)
    - Create task_assignments junction table
    - Add constraint to enforce maximum 3 assignments per task
  
  3. Time Sheets System
    - Create time_sheets table to track work hours
    - Match structure of Excel template
    - Support for daily time tracking
  
  4. Enhanced Notifications
    - Trigger notifications on task creation for all assigned users
  
  5. Security Updates
    - Update RLS policies to enforce visibility rules
    - Admins see all, others see only their assigned tasks
*/

-- Create task_assignments table for multiple assignees (max 3)
CREATE TABLE IF NOT EXISTS task_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  member_id uuid REFERENCES team_members(id) ON DELETE CASCADE NOT NULL,
  assigned_at timestamptz DEFAULT now(),
  assigned_by uuid REFERENCES team_members(id),
  UNIQUE(task_id, member_id)
);

ALTER TABLE task_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own assignments"
  ON task_assignments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = task_assignments.member_id
      AND team_members.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

CREATE POLICY "Authorized users can create assignments"
  ON task_assignments FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authorized users can delete assignments"
  ON task_assignments FOR DELETE
  TO authenticated
  USING (true);

-- Time Sheets table matching Excel template structure
CREATE TABLE IF NOT EXISTS time_sheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES team_members(id) ON DELETE CASCADE NOT NULL,
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  date date NOT NULL,
  start_time time,
  end_time time,
  total_hours decimal(5,2),
  break_hours decimal(5,2) DEFAULT 0,
  project_name text,
  activity_description text,
  observations text,
  status text DEFAULT 'pending',
  approved_by uuid REFERENCES team_members(id),
  approved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE time_sheets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own time sheets"
  ON time_sheets FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = time_sheets.member_id
      AND team_members.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

CREATE POLICY "Users can create their own time sheets"
  ON time_sheets FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = time_sheets.member_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own time sheets"
  ON time_sheets FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = time_sheets.member_id
      AND team_members.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = time_sheets.member_id
      AND team_members.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

-- Function to enforce max 3 assignments per task
CREATE OR REPLACE FUNCTION check_task_assignment_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_assignment_count integer;
BEGIN
  SELECT COUNT(*)
  INTO v_assignment_count
  FROM task_assignments
  WHERE task_id = NEW.task_id;

  IF v_assignment_count >= 3 THEN
    RAISE EXCEPTION 'Seleção inválida — máximo 3 colaboradores permitidos.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_task_assignment_limit
  BEFORE INSERT ON task_assignments
  FOR EACH ROW
  EXECUTE FUNCTION check_task_assignment_limit();

-- Function to create notifications for assigned users
CREATE OR REPLACE FUNCTION notify_assigned_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_task_record RECORD;
  v_creator_name text;
  v_assigned_member_id uuid;
BEGIN
  -- Get task details
  SELECT t.*, tm.name as creator_name
  INTO v_task_record
  FROM tasks t
  LEFT JOIN team_members tm ON tm.id = t.created_by
  WHERE t.id = NEW.task_id;

  -- Create notification for the assigned member
  IF NEW.member_id IS NOT NULL THEN
    INSERT INTO notifications (
      member_id,
      title,
      message,
      type,
      related_task_id
    ) VALUES (
      NEW.member_id,
      'Nova tarefa atribuída',
      'A tarefa "' || v_task_record.title || '" foi atribuída a você por ' || 
      COALESCE(v_task_record.creator_name, 'um administrador') || '.' ||
      CASE 
        WHEN v_task_record.due_date IS NOT NULL 
        THEN ' Prazo: ' || TO_CHAR(v_task_record.due_date, 'DD/MM/YYYY')
        ELSE ''
      END,
      'task_assigned',
      NEW.task_id
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_assigned_users
  AFTER INSERT ON task_assignments
  FOR EACH ROW
  EXECUTE FUNCTION notify_assigned_users();

-- Update tasks RLS policies for visibility rules
DROP POLICY IF EXISTS "Team members can view all tasks" ON tasks;

CREATE POLICY "Admins can view all tasks"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

CREATE POLICY "Users can view their assigned tasks"
  ON tasks FOR SELECT
  TO authenticated
  USING (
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

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_admin boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM team_members tm
    JOIN user_roles ur ON ur.member_id = tm.id
    WHERE tm.user_id = p_user_id
    AND ur.role_type = 'admin'
  ) INTO v_is_admin;

  RETURN v_is_admin;
END;
$$;

-- Function to get user's assigned tasks
CREATE OR REPLACE FUNCTION get_user_tasks(p_user_id uuid)
RETURNS TABLE (
  task_id uuid,
  title text,
  description text,
  status text,
  priority text,
  due_date date,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- If user is admin, return all tasks
  IF is_admin(p_user_id) THEN
    RETURN QUERY
    SELECT 
      t.id,
      t.title,
      t.description,
      t.status,
      t.priority,
      t.due_date,
      t.created_at
    FROM tasks t
    ORDER BY t.created_at DESC;
  ELSE
    -- Return only assigned tasks
    RETURN QUERY
    SELECT 
      t.id,
      t.title,
      t.description,
      t.status,
      t.priority,
      t.due_date,
      t.created_at
    FROM tasks t
    JOIN task_assignments ta ON ta.task_id = t.id
    JOIN team_members tm ON tm.id = ta.member_id
    WHERE tm.user_id = p_user_id
    ORDER BY t.created_at DESC;
  END IF;
END;
$$;

-- Create admin users if they don't exist (will be created on first signup)
-- Note: Users need to sign up first, then we assign admin role

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_task_assignments_task ON task_assignments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_member ON task_assignments(member_id);
CREATE INDEX IF NOT EXISTS idx_time_sheets_member ON time_sheets(member_id);
CREATE INDEX IF NOT EXISTS idx_time_sheets_date ON time_sheets(date);
CREATE INDEX IF NOT EXISTS idx_time_sheets_task ON time_sheets(task_id);

-- Function to calculate total hours for time sheet
CREATE OR REPLACE FUNCTION calculate_time_sheet_hours()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.start_time IS NOT NULL AND NEW.end_time IS NOT NULL THEN
    -- Calculate hours difference
    NEW.total_hours := EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time)) / 3600.0;
    
    -- Subtract break hours
    IF NEW.break_hours IS NOT NULL AND NEW.break_hours > 0 THEN
      NEW.total_hours := NEW.total_hours - NEW.break_hours;
    END IF;
    
    -- Ensure non-negative
    IF NEW.total_hours < 0 THEN
      NEW.total_hours := 0;
    END IF;
  END IF;
  
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_calculate_time_sheet_hours
  BEFORE INSERT OR UPDATE ON time_sheets
  FOR EACH ROW
  EXECUTE FUNCTION calculate_time_sheet_hours();

-- Add column to track admin users by email
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS is_admin_user boolean DEFAULT false;

-- Mark specific users as admins when they exist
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
    INSERT INTO user_roles (member_id, role_type, permissions)
    VALUES (
      v_member.id,
      'admin',
      '{"can_create_tasks": true, "can_edit_all_tasks": true, "can_delete_tasks": true, "can_manage_team": true, "can_view_reports": true, "can_export_data": true}'::jsonb
    )
    ON CONFLICT (member_id) 
    DO UPDATE SET role_type = 'admin';
  END LOOP;
END $$;
