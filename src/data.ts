import {
  CATEGORIES_DEFAULT,
  KANBAN_COLUMNS_DEFAULT,
  type Category,
  type EisenhowerQuadrant,
  type KanbanStatus,
  type Task,
  type TaskType,
} from './types';

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export const seedTasks: Task[] = [
  {
    id: uid(),
    title: 'Fechar contrato cliente Acme Corp',
    description: 'Finalizar negociação e enviar proposta para assinatura.',
    categoryId: 'cat-comercial',
    assignee: 'Ana Souza',
    dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    taskType: 'Projeto',
    eisenhowerQuadrant: 'urgent_important',
    kanbanStatus: 'in_progress',
    kanbanPosition: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Revisar proposta comercial Q3',
    description: 'Ajustar valores e prazos da proposta do terceiro trimestre.',
    categoryId: 'cat-comercial',
    assignee: 'Carlos Lima',
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    taskType: 'Projeto',
    eisenhowerQuadrant: 'important_not_urgent',
    kanbanStatus: 'todo',
    kanbanPosition: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Implantação automação RPA financeiro',
    description: 'Configurar robô de conciliação bancária no ambiente de produção.',
    categoryId: 'cat-rpa',
    assignee: 'Bruno Alves',
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    taskType: 'Projeto',
    eisenhowerQuadrant: 'important_not_urgent',
    kanbanStatus: 'review',
    kanbanPosition: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Responder chamados de suporte nivel 1',
    description: 'Triagem e atendimento dos chamados abertos no portal.',
    categoryId: 'cat-suporte',
    assignee: 'Júlia Reis',
    dueDate: new Date().toISOString().slice(0, 10),
    taskType: 'Rotina',
    eisenhowerQuadrant: 'urgent_not_important',
    kanbanStatus: 'in_progress',
    kanbanPosition: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Atualizar documentação API interna',
    description: 'Revisar e atualizar endpoints no Swagger.',
    categoryId: 'cat-tecnico',
    assignee: 'Diego Martins',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    taskType: 'Rotina',
    eisenhowerQuadrant: 'not_urgent_not_important',
    kanbanStatus: 'todo',
    kanbanPosition: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Reunião de alinhamento com marketing',
    description: 'Discutir campanha de lançamento do novo produto.',
    categoryId: 'cat-projetos',
    assignee: 'Ana Souza',
    dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    taskType: 'Projeto',
    eisenhowerQuadrant: 'urgent_important',
    kanbanStatus: 'todo',
    kanbanPosition: 2,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Deploy release v2.4',
    description: 'Publicar nova versão com correções de bugs críticos.',
    categoryId: 'cat-tecnico',
    assignee: 'Diego Martins',
    dueDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
    taskType: 'Projeto',
    eisenhowerQuadrant: 'completed',
    kanbanStatus: 'done',
    kanbanPosition: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Backup mensal dos servidores',
    description: 'Verificar integridade dos backups automáticos.',
    categoryId: 'cat-tecnico',
    assignee: 'Bruno Alves',
    dueDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
    taskType: 'Rotina',
    eisenhowerQuadrant: 'not_urgent_not_important',
    kanbanStatus: 'done',
    kanbanPosition: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: 'Onboarding novo cliente Beta Ltda',
    description: 'Configurar ambiente e treinar equipe do cliente.',
    categoryId: 'cat-projetos',
    assignee: 'Carlos Lima',
    dueDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
    taskType: 'Projeto',
    eisenhowerQuadrant: 'important_not_urgent',
    kanbanStatus: 'in_progress',
    kanbanPosition: 2,
    createdAt: new Date().toISOString(),
  },
];

export function makeTask(partial: Partial<Task>): Task {
  return {
    id: uid(),
    title: partial.title ?? 'Nova tarefa',
    description: partial.description ?? '',
    categoryId: partial.categoryId ?? CATEGORIES_DEFAULT[0].id,
    assignee: partial.assignee ?? '',
    dueDate: partial.dueDate ?? '',
    taskType: partial.taskType ?? ('Projeto' as TaskType),
    eisenhowerQuadrant: partial.eisenhowerQuadrant ?? ('urgent_important' as EisenhowerQuadrant),
    kanbanStatus: partial.kanbanStatus ?? ('todo' as KanbanStatus),
    kanbanPosition: partial.kanbanPosition ?? 0,
    createdAt: new Date().toISOString(),
  };
}

export function getCategoryName(categories: Category[], id: string): string {
  return categories.find((c) => c.id === id)?.name ?? 'Sem categoria';
}

export function getCategoryColor(categories: Category[], id: string): string {
  return categories.find((c) => c.id === id)?.color ?? '#6b7280';
}
