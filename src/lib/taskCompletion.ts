import { supabase } from './supabase';

export interface TaskCompletionHoursInput {
  memberId: string;
  taskId: string;
  taskTitle: string;
  categoryName?: string | null;
  date: string;
  hours: number;
  hadOvertime: boolean;
  overtimeHours: number;
}

/**
 * Regista automaticamente as horas de uma tarefa concluída na folha de horas
 * do colaborador. Se já existir um registo automático (source = 'task_completion')
 * para esta tarefa, atualiza-o em vez de criar um duplicado — mantém a folha de
 * horas coerente mesmo que a tarefa seja reaberta e concluída novamente.
 */
export async function registerTaskCompletionTimesheet(input: TaskCompletionHoursInput) {
  const { data: existing } = await supabase
    .from('time_sheets')
    .select('id')
    .eq('task_id', input.taskId)
    .eq('source', 'task_completion')
    .maybeSingle();

  const payload = {
    member_id: input.memberId,
    task_id: input.taskId,
    date: input.date,
    total_hours: input.hours,
    break_hours: 0,
    is_overtime: input.hadOvertime,
    overtime_hours: input.hadOvertime ? input.overtimeHours : 0,
    project_name: input.categoryName || null,
    activity_description: `Conclusão da tarefa: ${input.taskTitle}`,
    status: 'pending' as const,
    source: 'task_completion' as const,
  };

  if (existing) {
    return supabase.from('time_sheets').update(payload).eq('id', existing.id);
  }
  return supabase.from('time_sheets').insert(payload);
}
