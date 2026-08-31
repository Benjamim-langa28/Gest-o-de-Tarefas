/*
  # Remove Old Policies and Fix Performance Issues - Part 1
  
  1. Drop all problematic RLS policies
  2. Drop unused indexes
  3. Prepare for recreating optimized policies
*/

-- Drop ALL existing policies that need optimization
DROP POLICY IF EXISTS "Users can insert their own member profile" ON team_members;
DROP POLICY IF EXISTS "Users can update their own member profile" ON team_members;
DROP POLICY IF EXISTS "Comment authors can update their comments" ON task_comments;
DROP POLICY IF EXISTS "Comment authors can delete their comments" ON task_comments;
DROP POLICY IF EXISTS "Members can view their own role" ON user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON user_roles;
DROP POLICY IF EXISTS "Everyone can view their own role" ON user_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can update roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON user_roles;
DROP POLICY IF EXISTS "Document uploaders can delete their documents" ON task_documents;
DROP POLICY IF EXISTS "Members can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Members can update their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can view their own preferences" ON notification_preferences;
DROP POLICY IF EXISTS "Users can update their own preferences" ON notification_preferences;
DROP POLICY IF EXISTS "Users can view their own tokens" ON password_reset_tokens;
DROP POLICY IF EXISTS "Users can view their own assignments" ON task_assignments;
DROP POLICY IF EXISTS "Users can view their own time sheets" ON time_sheets;
DROP POLICY IF EXISTS "Users can create their own time sheets" ON time_sheets;
DROP POLICY IF EXISTS "Users can update their own time sheets" ON time_sheets;
DROP POLICY IF EXISTS "Tasks visibility policy" ON tasks;
DROP POLICY IF EXISTS "Anyone can create tasks" ON tasks;
DROP POLICY IF EXISTS "Users can update tasks" ON tasks;
DROP POLICY IF EXISTS "Admins and creators can delete tasks" ON tasks;

-- Drop unused indexes
DROP INDEX IF EXISTS idx_tasks_category_id;
DROP INDEX IF EXISTS idx_tasks_status;
DROP INDEX IF EXISTS idx_audit_logs_entity;
DROP INDEX IF EXISTS idx_task_templates_category;
DROP INDEX IF EXISTS idx_task_templates_recurring;
DROP INDEX IF EXISTS idx_password_reset_tokens_user;
DROP INDEX IF EXISTS idx_password_reset_tokens_token;
DROP INDEX IF EXISTS idx_task_assignments_task;
DROP INDEX IF EXISTS idx_time_sheets_date;
DROP INDEX IF EXISTS idx_time_sheets_task;
