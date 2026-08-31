/*
  # Add Missing Indexes and Fix Function Search Paths - Part 2
  
  1. Add indexes for foreign keys
  2. Fix all SECURITY DEFINER functions with SET search_path = pg_catalog
  3. Recreate optimized RLS policies
*/

-- ===== PART 1: Add Missing Indexes for Foreign Keys =====

CREATE INDEX IF NOT EXISTS idx_notifications_related_task_id 
ON notifications(related_task_id);

CREATE INDEX IF NOT EXISTS idx_task_assignments_assigned_by 
ON task_assignments(assigned_by);

CREATE INDEX IF NOT EXISTS idx_task_comments_member_id 
ON task_comments(member_id);

CREATE INDEX IF NOT EXISTS idx_task_documents_uploaded_by 
ON task_documents(uploaded_by);

CREATE INDEX IF NOT EXISTS idx_task_templates_created_by 
ON task_templates(created_by);

CREATE INDEX IF NOT EXISTS idx_task_templates_default_assigned_to 
ON task_templates(default_assigned_to);

CREATE INDEX IF NOT EXISTS idx_time_sheets_approved_by 
ON time_sheets(approved_by);

-- Performance enhancement indexes
CREATE INDEX IF NOT EXISTS idx_task_assignments_member_task 
ON task_assignments(member_id, task_id);

CREATE INDEX IF NOT EXISTS idx_task_assignments_task_member 
ON task_assignments(task_id, member_id);

CREATE INDEX IF NOT EXISTS idx_time_sheets_member_date 
ON time_sheets(member_id, date);

CREATE INDEX IF NOT EXISTS idx_notifications_member_created 
ON notifications(member_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_team_members_user_id 
ON team_members(user_id);

-- ===== PART 2: Fix ALL Functions with SET search_path = pg_catalog =====

CREATE OR REPLACE FUNCTION create_notification(
  p_member_id uuid,
  p_task_id uuid,
  p_title text,
  p_message text,
  p_type text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_notification_id uuid;
BEGIN
  INSERT INTO public.notifications (member_id, related_task_id, title, message, type, is_read)
  VALUES (p_member_id, p_task_id, p_title, p_message, p_type, false)
  RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$;

CREATE OR REPLACE FUNCTION create_audit_log(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_member_id uuid,
  p_changes jsonb
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_log_id uuid;
BEGIN
  INSERT INTO public.audit_logs (action, entity_type, entity_id, member_id, changes)
  VALUES (p_action, p_entity_type, p_entity_id, p_member_id, p_changes)
  RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;

CREATE OR REPLACE FUNCTION notify_task_assignment(
  p_task_id uuid,
  p_member_id uuid,
  p_assigned_by uuid
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_task_title text;
BEGIN
  SELECT title INTO v_task_title FROM public.tasks WHERE id = p_task_id;
  
  PERFORM create_notification(
    p_member_id,
    p_task_id,
    'Nova Tarefa Atribuída',
    'Você foi atribuído a: ' || COALESCE(v_task_title, 'Tarefa'),
    'task_assigned'
  );
END;
$$;

CREATE OR REPLACE FUNCTION check_task_assignment_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_count int;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM public.task_assignments
  WHERE task_id = NEW.task_id;
  
  IF v_count >= 3 THEN
    RAISE EXCEPTION 'Seleção inválida — máximo 3 colaboradores permitidos.';
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = pg_catalog
AS $$
DECLARE
  v_user_email text;
  v_is_admin boolean;
BEGIN
  SELECT email INTO v_user_email
  FROM auth.users
  WHERE id = (select auth.uid());

  v_is_admin := v_user_email IN (
    'frederico.vicente@multisis-mz.com',
    'paulo.borges@multisis-mz.com',
    'benjamim.langa@multisis-mz.com',
    'jlm@multisis-mz.com'
  );

  RETURN v_is_admin;
END;
$$;

CREATE OR REPLACE FUNCTION check_is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = pg_catalog
AS $$
BEGIN
  RETURN (
    is_admin_user() OR
    EXISTS (
      SELECT 1 FROM public.team_members tm
      JOIN public.user_roles ur ON ur.member_id = tm.id
      WHERE tm.user_id = (select auth.uid())
      AND ur.role_type = 'admin'
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION has_permission(p_permission_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = pg_catalog
AS $$
BEGIN
  IF is_admin_user() THEN
    RETURN true;
  END IF;
  
  RETURN EXISTS (
    SELECT 1 FROM public.role_permissions rp
    JOIN public.user_roles ur ON ur.role_type = rp.role_type
    JOIN public.team_members tm ON tm.id = ur.member_id
    JOIN public.permissions p ON p.code = rp.permission_code
    WHERE tm.user_id = (select auth.uid())
    AND p.code = p_permission_code
  );
END;
$$;

CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id uuid)
RETURNS TABLE(permission_code text, permission_name text, category text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF is_admin_user() THEN
    RETURN QUERY SELECT p.code, p.name, p.category FROM public.permissions p;
  ELSE
    RETURN QUERY
    SELECT DISTINCT p.code, p.name, p.category
    FROM public.role_permissions rp
    JOIN public.user_roles ur ON ur.role_type = rp.role_type
    JOIN public.team_members tm ON tm.id = ur.member_id
    JOIN public.permissions p ON p.code = rp.permission_code
    WHERE tm.user_id = p_user_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION log_task_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  INSERT INTO public.audit_logs (action, entity_type, entity_id, member_id, changes)
  VALUES (
    TG_OP,
    'task',
    COALESCE(NEW.id, OLD.id),
    NULL,
    CASE
      WHEN TG_OP = 'INSERT' THEN row_to_json(NEW)::jsonb
      WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('old', row_to_json(OLD)::jsonb, 'new', row_to_json(NEW)::jsonb)
      WHEN TG_OP = 'DELETE' THEN row_to_json(OLD)::jsonb
    END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION create_default_notification_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  INSERT INTO public.notification_preferences (member_id, prefer_popup, prefer_email, prefer_whatsapp)
  VALUES (NEW.id, true, false, false);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION notify_assigned_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  PERFORM notify_task_assignment(
    NEW.task_id,
    NEW.member_id,
    NEW.assigned_by
  );
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = pg_catalog
AS $$
BEGIN
  RETURN check_is_admin();
END;
$$;

CREATE OR REPLACE FUNCTION get_user_tasks()
RETURNS TABLE(id uuid, title text, description text, status text, priority text, due_date timestamp, created_at timestamp, updated_at timestamp)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  RETURN QUERY
  SELECT t.id, t.title, t.description, t.status, t.priority, t.due_date, t.created_at, t.updated_at
  FROM public.tasks t
  WHERE check_is_admin()
    OR EXISTS (
      SELECT 1 FROM public.task_assignments ta
      JOIN public.team_members tm ON tm.id = ta.member_id
      WHERE ta.task_id = t.id
      AND tm.user_id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.id = t.created_by
      AND tm.user_id = (select auth.uid())
    );
END;
$$;

CREATE OR REPLACE FUNCTION calculate_time_sheet_hours()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.total_hours := EXTRACT(EPOCH FROM (
    (NEW.end_time::timestamp - NEW.start_time::timestamp) - (NEW.break_hours * '1 hour'::interval)
  )) / 3600;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION delete_team_member(p_member_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_result json;
  v_task_count int;
  v_assignment_count int;
BEGIN
  IF NOT check_is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem excluir membros da equipe';
  END IF;

  SELECT COUNT(*) INTO v_assignment_count
  FROM public.task_assignments
  WHERE member_id = p_member_id;

  SELECT COUNT(*) INTO v_task_count
  FROM public.tasks
  WHERE created_by = p_member_id;

  DELETE FROM public.task_assignments WHERE member_id = p_member_id;
  DELETE FROM public.time_sheets WHERE member_id = p_member_id;
  DELETE FROM public.notifications WHERE member_id = p_member_id;
  DELETE FROM public.user_roles WHERE member_id = p_member_id;
  DELETE FROM public.notification_preferences WHERE member_id = p_member_id;
  DELETE FROM public.audit_logs WHERE member_id = p_member_id;
  DELETE FROM public.task_comments WHERE member_id = p_member_id;
  
  UPDATE public.tasks SET created_by = NULL WHERE created_by = p_member_id;
  DELETE FROM public.team_members WHERE id = p_member_id;

  v_result := json_build_object(
    'success', true,
    'tasks_reassigned', v_task_count,
    'assignments_removed', v_assignment_count
  );

  RETURN v_result;
END;
$$;
