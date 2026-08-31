/*
  # Registo automático de horas ao concluir tarefas

  1. Alterações à tabela `time_sheets`
    - `is_overtime` (boolean, default false) — indica se o registo inclui hora extra
    - `overtime_hours` (decimal, default 0) — quantidade de horas extra reportadas
    - `source` (text, default 'manual') — origem do registo: 'manual' (criado pelo colaborador
      no formulário da folha de horas) ou 'task_completion' (criado automaticamente quando
      uma tarefa é marcada como concluída)

  2. Notas
    - Registos existentes ficam com is_overtime = false, overtime_hours = 0 e source = 'manual'
    - O campo `source` permite ao sistema localizar e atualizar (em vez de duplicar) o registo
      automático já criado para uma tarefa, caso o colaborador ajuste as horas depois
*/

ALTER TABLE time_sheets
  ADD COLUMN IF NOT EXISTS is_overtime boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS overtime_hours decimal(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';

CREATE INDEX IF NOT EXISTS idx_time_sheets_task_source ON time_sheets(task_id, source);
