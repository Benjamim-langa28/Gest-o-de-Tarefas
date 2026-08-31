/*
  # Fix JSON to JSONB Type Conversion Error
  
  The log_task_changes() function was returning JSON type from CASE statement
  but the audit_logs.changes column expects JSONB type, causing conversion errors.
  
  Solution: Cast row_to_json() results to ::jsonb explicitly
*/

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
