/*
  # Categoria para Work Orders da TotalEnergies

  1. Objetivo
    - Garante que existe uma categoria dedicada ("TotalEnergies") em
      `activity_categories`, para que as tarefas criadas automaticamente
      a partir dos Work Orders da TotalEnergies fiquem bem identificadas
      no Kanban / Matriz de Eisenhower.

  2. Notas
    - Insert idempotente (ON CONFLICT no nome, que já é UNIQUE).
    - Não faz nada às tarefas ou categorias existentes.
*/

INSERT INTO activity_categories (name, color) VALUES
  ('TotalEnergies', '#DC2626')
ON CONFLICT (name) DO NOTHING;
