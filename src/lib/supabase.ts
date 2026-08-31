import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type TeamMember = {
  id: string;
  user_id: string;
  name: string;
  role: string;
  email: string;
  avatar_url?: string;
  created_at: string;
};

export type ActivityCategory = {
  id: string;
  name: string;
  color: string;
  created_at: string;
};

export type Project = {
  id: string;
  name: string;
  description?: string;
  created_by?: string;
  created_at: string;
};

export type Task = {
  id: string;
  title: string;
  description?: string;
  category_id?: string;
  assigned_to?: string;
  created_by?: string;
  project_id?: string;
  priority: 'urgent_important' | 'important_not_urgent' | 'urgent_not_important' | 'neither';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  task_type: 'routine' | 'project';
  due_date?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
};

export type TaskWithDetails = Task & {
  category?: ActivityCategory;
  project?: Project;
  assigned_member?: TeamMember;
  created_member?: TeamMember;
};

export type TaskComment = {
  id: string;
  task_id: string;
  member_id: string;
  comment: string;
  created_at: string;
  member?: TeamMember;
};

export type UserRole = {
  id: string;
  member_id: string;
  role_type: 'admin' | 'coordinator' | 'collaborator' | 'viewer';
  permissions: {
    can_create_tasks: boolean;
    can_edit_all_tasks: boolean;
    can_delete_tasks: boolean;
    can_manage_team: boolean;
    can_view_reports: boolean;
    can_export_data: boolean;
  };
  created_at: string;
};

export type Subtask = {
  id: string;
  parent_task_id: string;
  title: string;
  description?: string;
  assigned_to?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  order_index: number;
  completed_at?: string;
  created_at: string;
  assigned_member?: TeamMember;
};

export type TaskDocument = {
  id: string;
  task_id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  uploaded_by?: string;
  created_at: string;
  uploader?: TeamMember;
};

export type Notification = {
  id: string;
  member_id: string;
  title: string;
  message: string;
  type: 'task_assigned' | 'deadline_near' | 'task_overdue' | 'task_completed' | 'comment_added';
  related_task_id?: string;
  is_read: boolean;
  created_at: string;
};

export type AuditLog = {
  id: string;
  member_id?: string;
  action: 'created' | 'updated' | 'deleted' | 'completed';
  entity_type: 'task' | 'subtask' | 'document' | 'comment';
  entity_id: string;
  changes: any;
  created_at: string;
  member?: TeamMember;
};

export type TaskTemplate = {
  id: string;
  name: string;
  description?: string;
  category_id?: string;
  priority: 'urgent_important' | 'important_not_urgent' | 'urgent_not_important' | 'neither';
  task_type: 'routine' | 'project';
  default_assigned_to?: string;
  is_recurring: boolean;
  recurrence_pattern?: 'daily' | 'weekly' | 'monthly';
  recurrence_interval: number;
  template_data: any;
  created_by?: string;
  created_at: string;
  category?: ActivityCategory;
  default_assignee?: TeamMember;
};

export type Role = {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  is_system_role: boolean;
  created_at: string;
};

export type Permission = {
  id: string;
  code: string;
  name: string;
  description?: string;
  category: 'tasks' | 'users' | 'reports' | 'system';
  created_at: string;
};

export type RoleWithPermissions = Role & {
  permissions?: Permission[];
};

export type NotificationPreferences = {
  id: string;
  member_id: string;
  enable_popup: boolean;
  enable_email: boolean;
  enable_whatsapp: boolean;
  popup_position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'center';
  deadline_reminder_hours: number[];
  mute_notifications: boolean;
  created_at: string;
  updated_at: string;
};

export type TaskAssignment = {
  id: string;
  task_id: string;
  member_id: string;
  assigned_at: string;
  assigned_by?: string;
  member?: TeamMember;
};

export type TimeSheet = {
  id: string;
  member_id: string;
  task_id?: string;
  date: string;
  start_time?: string;
  end_time?: string;
  total_hours?: number;
  break_hours?: number;
  is_overtime?: boolean;
  overtime_hours?: number;
  source?: 'manual' | 'task_completion';
  project_name?: string;
  activity_description?: string;
  observations?: string;
  status: 'pending' | 'approved' | 'rejected';
  approved_by?: string;
  approved_at?: string;
  created_at: string;
  updated_at: string;
  member?: TeamMember;
  task?: Task;
  approver?: TeamMember;
};
