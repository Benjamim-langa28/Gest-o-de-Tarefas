/*
  # Remove problematic task policies for fixing
*/

DROP POLICY IF EXISTS "Tasks visibility policy" ON tasks;
DROP POLICY IF EXISTS "Users can update tasks" ON tasks;
DROP POLICY IF EXISTS "Admins and creators can delete tasks" ON tasks;
DROP POLICY IF EXISTS "Anyone can create tasks" ON tasks;
DROP POLICY IF EXISTS "Users can view their own assignments" ON task_assignments;
DROP POLICY IF EXISTS "Everyone can view their own role" ON user_roles;
DROP POLICY IF EXISTS "Admins can manage roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can manage roles updates" ON user_roles;
DROP POLICY IF EXISTS "Admins can manage roles delete" ON user_roles;
DROP POLICY IF EXISTS "Users can view their own time sheets" ON time_sheets;
DROP POLICY IF EXISTS "Users can create their own time sheets" ON time_sheets;
DROP POLICY IF EXISTS "Users can update their own time sheets" ON time_sheets;
