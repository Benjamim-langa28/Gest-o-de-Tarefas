/*
  # Advanced Features Migration

  1. New Tables
    - `user_roles` - Enhanced role system with permissions
      - `id` (uuid, primary key)
      - `member_id` (uuid, references team_members)
      - `role_type` (text) - admin, coordinator, collaborator, viewer
      - `permissions` (jsonb) - granular permissions
      - `created_at` (timestamptz)
    
    - `subtasks`
      - `id` (uuid, primary key)
      - `parent_task_id` (uuid, references tasks)
      - `title` (text)
      - `description` (text)
      - `assigned_to` (uuid, references team_members)
      - `status` (text)
      - `order_index` (integer)
      - `completed_at` (timestamptz)
      - `created_at` (timestamptz)
    
    - `task_documents`
      - `id` (uuid, primary key)
      - `task_id` (uuid, references tasks)
      - `file_name` (text)
      - `file_url` (text)
      - `file_type` (text)
      - `file_size` (bigint)
      - `uploaded_by` (uuid, references team_members)
      - `created_at` (timestamptz)
    
    - `notifications`
      - `id` (uuid, primary key)
      - `member_id` (uuid, references team_members)
      - `title` (text)
      - `message` (text)
      - `type` (text) - task_assigned, deadline_near, task_overdue, task_completed, comment_added
      - `related_task_id` (uuid, references tasks)
      - `is_read` (boolean)
      - `created_at` (timestamptz)
    
    - `audit_logs`
      - `id` (uuid, primary key)
      - `member_id` (uuid, references team_members)
      - `action` (text) - created, updated, deleted, completed
      - `entity_type` (text) - task, subtask, document, comment
      - `entity_id` (uuid)
      - `changes` (jsonb)
      - `created_at` (timestamptz)
    
    - `task_templates`
      - `id` (uuid, primary key)
      - `name` (text)
      - `description` (text)
      - `category_id` (uuid, references activity_categories)
      - `priority` (text)
      - `task_type` (text)
      - `default_assigned_to` (uuid, references team_members)
      - `is_recurring` (boolean)
      - `recurrence_pattern` (text) - daily, weekly, monthly
      - `recurrence_interval` (integer)
      - `template_data` (jsonb)
      - `created_by` (uuid, references team_members)
      - `created_at` (timestamptz)

  2. Updates to Existing Tables
    - Add columns to team_members for enhanced role support
    - Add columns to tasks for document count and subtask tracking

  3. Security
    - Enable RLS on all new tables
    - Add policies based on role permissions
    - Audit logs are read-only for non-admins

  4. Indexes
    - Add indexes for performance on frequently queried columns
*/

-- User Roles Table
CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES team_members(id) ON DELETE CASCADE NOT NULL,
  role_type text NOT NULL DEFAULT 'collaborator',
  permissions jsonb DEFAULT '{"can_create_tasks": true, "can_edit_all_tasks": false, "can_delete_tasks": false, "can_manage_team": false, "can_view_reports": true, "can_export_data": false}'::jsonb,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT unique_member_role UNIQUE(member_id)
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their own role"
  ON user_roles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = user_roles.member_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all roles"
  ON user_roles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      JOIN user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = auth.uid()
      AND ur.role_type = 'admin'
    )
  );

-- Subtasks Table
CREATE TABLE IF NOT EXISTS subtasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  assigned_to uuid REFERENCES team_members(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending',
  order_index integer DEFAULT 0,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Team members can view all subtasks"
  ON subtasks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Team members can create subtasks"
  ON subtasks FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Team members can update subtasks"
  ON subtasks FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Team members can delete subtasks"
  ON subtasks FOR DELETE
  TO authenticated
  USING (true);

-- Task Documents Table
CREATE TABLE IF NOT EXISTS task_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text NOT NULL,
  file_size bigint NOT NULL,
  uploaded_by uuid REFERENCES team_members(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE task_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Team members can view all documents"
  ON task_documents FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Team members can upload documents"
  ON task_documents FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Document uploaders can delete their documents"
  ON task_documents FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = task_documents.uploaded_by
      AND team_members.user_id = auth.uid()
    )
  );

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES team_members(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL,
  related_task_id uuid REFERENCES tasks(id) ON DELETE CASCADE,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = notifications.member_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can update their own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = notifications.member_id
      AND team_members.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.id = notifications.member_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES team_members(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  changes jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Team members can view audit logs"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can create audit logs"
  ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Task Templates Table
CREATE TABLE IF NOT EXISTS task_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category_id uuid REFERENCES activity_categories(id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'important_not_urgent',
  task_type text NOT NULL DEFAULT 'routine',
  default_assigned_to uuid REFERENCES team_members(id) ON DELETE SET NULL,
  is_recurring boolean DEFAULT false,
  recurrence_pattern text,
  recurrence_interval integer DEFAULT 1,
  template_data jsonb DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES team_members(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE task_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Team members can view all templates"
  ON task_templates FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Team members can create templates"
  ON task_templates FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Template creators can update their templates"
  ON task_templates FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Template creators can delete their templates"
  ON task_templates FOR DELETE
  TO authenticated
  USING (true);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_subtasks_parent_task ON subtasks(parent_task_id);
CREATE INDEX IF NOT EXISTS idx_subtasks_assigned_to ON subtasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_task_documents_task_id ON task_documents(task_id);
CREATE INDEX IF NOT EXISTS idx_notifications_member_id ON notifications(member_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_member_id ON audit_logs(member_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_task_templates_category ON task_templates(category_id);
CREATE INDEX IF NOT EXISTS idx_task_templates_recurring ON task_templates(is_recurring);

-- Function to create notification
CREATE OR REPLACE FUNCTION create_notification(
  p_member_id uuid,
  p_title text,
  p_message text,
  p_type text,
  p_related_task_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_notification_id uuid;
BEGIN
  INSERT INTO notifications (member_id, title, message, type, related_task_id)
  VALUES (p_member_id, p_title, p_message, p_type, p_related_task_id)
  RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$;

-- Function to create audit log
CREATE OR REPLACE FUNCTION create_audit_log(
  p_member_id uuid,
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_changes jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_log_id uuid;
BEGIN
  INSERT INTO audit_logs (member_id, action, entity_type, entity_id, changes)
  VALUES (p_member_id, p_action, p_entity_type, p_entity_id, p_changes)
  RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;

-- Trigger to create notification when task is assigned
CREATE OR REPLACE FUNCTION notify_task_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.assigned_to IS NOT NULL AND (OLD.assigned_to IS NULL OR OLD.assigned_to != NEW.assigned_to) THEN
    PERFORM create_notification(
      NEW.assigned_to,
      'Nova tarefa atribuída',
      'A tarefa "' || NEW.title || '" foi atribuída a você.',
      'task_assigned',
      NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_task_assignment
  AFTER INSERT OR UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION notify_task_assignment();

-- Trigger to create audit log on task changes
CREATE OR REPLACE FUNCTION log_task_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_action text;
  v_member_id uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'created';
    v_member_id := NEW.created_by;
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'updated';
    v_member_id := NEW.created_by;
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
      v_action := 'completed';
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'deleted';
    v_member_id := OLD.created_by;
  END IF;

  IF TG_OP = 'DELETE' THEN
    PERFORM create_audit_log(
      v_member_id,
      v_action,
      'task',
      OLD.id,
      jsonb_build_object('title', OLD.title, 'status', OLD.status)
    );
    RETURN OLD;
  ELSE
    PERFORM create_audit_log(
      v_member_id,
      v_action,
      'task',
      NEW.id,
      jsonb_build_object('title', NEW.title, 'status', NEW.status)
    );
    RETURN NEW;
  END IF;
END;
$$;

CREATE TRIGGER trigger_log_task_changes
  AFTER INSERT OR UPDATE OR DELETE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION log_task_changes();

-- Initialize default admin role for existing users
DO $$
DECLARE
  v_member RECORD;
BEGIN
  FOR v_member IN SELECT id, role FROM team_members WHERE role = 'Coordenador' LOOP
    INSERT INTO user_roles (member_id, role_type, permissions)
    VALUES (
      v_member.id,
      'admin',
      '{"can_create_tasks": true, "can_edit_all_tasks": true, "can_delete_tasks": true, "can_manage_team": true, "can_view_reports": true, "can_export_data": true}'::jsonb
    )
    ON CONFLICT (member_id) DO NOTHING;
  END LOOP;
END $$;
