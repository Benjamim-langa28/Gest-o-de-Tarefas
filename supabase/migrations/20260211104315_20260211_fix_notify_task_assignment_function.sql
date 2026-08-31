/*
  # Fix Missing notify_task_assignment Function
  
  The application was throwing an error: "function notify_task_assignment(uuid, uuid, uuid) does not exist"
  
  This migration:
  1. Recreates the notify_task_assignment function
  2. Ensures the notify_assigned_users trigger exists and is correctly configured
  3. Attaches the trigger to the task_assignments table
  
  This function is called when a task is assigned to a collaborator to send notifications.
*/

-- Create or replace the notify_task_assignment function
CREATE OR REPLACE FUNCTION public.notify_task_assignment(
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
  
  PERFORM public.create_notification(
    p_member_id,
    p_task_id,
    'Nova Tarefa Atribuída',
    'Você foi atribuído a: ' || COALESCE(v_task_title, 'Tarefa'),
    'task_assigned'
  );
END;
$$;

-- Create or replace the notify_assigned_users trigger function
CREATE OR REPLACE FUNCTION public.notify_assigned_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  PERFORM public.notify_task_assignment(
    NEW.task_id,
    NEW.member_id,
    NEW.assigned_by
  );
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_notify_assigned_users ON public.task_assignments;

-- Create the trigger on task_assignments table
CREATE TRIGGER trigger_notify_assigned_users
AFTER INSERT ON public.task_assignments
FOR EACH ROW
EXECUTE FUNCTION public.notify_assigned_users();

-- Also ensure the other triggers exist for task_assignments table
DROP TRIGGER IF EXISTS trigger_check_task_assignment_limit ON public.task_assignments;

CREATE TRIGGER trigger_check_task_assignment_limit
BEFORE INSERT ON public.task_assignments
FOR EACH ROW
EXECUTE FUNCTION public.check_task_assignment_limit();
