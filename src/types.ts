export type EisenhowerQuadrant =
  | 'urgent_important'
  | 'important_not_urgent'
  | 'urgent_not_important'
  | 'not_urgent_not_important'
  | 'completed';

export type KanbanStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskType = 'Projeto' | 'Rotina';

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  categoryId: string;
  assignee?: string;
  dueDate?: string;
  taskType: TaskType;
  eisenhowerQuadrant: EisenhowerQuadrant;
  kanbanStatus: KanbanStatus;
  kanbanPosition: number;
  createdAt: string;
}

export interface KanbanColumn {
  id: string;
  title: string;
  statusKey: KanbanStatus;
  position: number;
  color: string;
}

export const QUADRANT_LABELS: Record<EisenhowerQuadrant, string> = {
  urgent_important: 'Urgente e Importante',
  important_not_urgent: 'Importante, Não Urgente',
  urgent_not_important: 'Urgente, Não Importante',
  not_urgent_not_important: 'Não Urgente, Não Importante',
  completed: 'Concluídas',
};

export const QUADRANT_SHORT: Record<EisenhowerQuadrant, string> = {
  urgent_important: 'Fazer Agora',
  important_not_urgent: 'Agendar',
  urgent_not_important: 'Delegar',
  not_urgent_not_important: 'Eliminar',
  completed: 'Concluídas',
};

export const QUADRANT_COLORS: Record<EisenhowerQuadrant, { bg: string; border: string; accent: string; text: string }> = {
  urgent_important: { bg: '#fef2f2', border: '#ef4444', accent: '#dc2626', text: '#991b1b' },
  important_not_urgent: { bg: '#eff6ff', border: '#3b82f6', accent: '#2563eb', text: '#1e40af' },
  urgent_not_important: { bg: '#fffbeb', border: '#f59e0b', accent: '#d97706', text: '#92400e' },
  not_urgent_not_important: { bg: '#f0fdf4', border: '#10b981', accent: '#059669', text: '#166534' },
  completed: { bg: '#f9fafb', border: '#6b7280', accent: '#4b5563', text: '#374151' },
};

export const KANBAN_COLUMNS_DEFAULT: KanbanColumn[] = [
  { id: 'col-todo', title: 'A Fazer', statusKey: 'todo', position: 0, color: '#6b7280' },
  { id: 'col-progress', title: 'Em Progresso', statusKey: 'in_progress', position: 1, color: '#3b82f6' },
  { id: 'col-review', title: 'Em Revisão', statusKey: 'review', position: 2, color: '#f59e0b' },
  { id: 'col-done', title: 'Concluído', statusKey: 'done', position: 3, color: '#10b981' },
];

export const CATEGORIES_DEFAULT: Category[] = [
  { id: 'cat-comercial', name: 'Comercial/Vendas', color: '#10b981' },
  { id: 'cat-projetos', name: 'Projetos', color: '#3b82f6' },
  { id: 'cat-suporte', name: 'Suporte ao Cliente', color: '#8b5cf6' },
  { id: 'cat-tecnico', name: 'Técnico/IT', color: '#f59e0b' },
  { id: 'cat-rpa', name: 'RPA LIPATH', color: '#ef4444' },
];

export const QUADRANT_DESCRIPTIONS: Record<EisenhowerQuadrant, string> = {
  urgent_important: 'Crises e tarefas críticas que exigem ação imediata.',
  important_not_urgent: 'Planejamento, desenvolvimento e metas de longo prazo.',
  urgent_not_important: 'Interrupções e tarefas que podem ser delegadas.',
  not_urgent_not_important: 'Distrações que agregam pouco valor.',
  completed: 'Tarefas já finalizadas.',
};
