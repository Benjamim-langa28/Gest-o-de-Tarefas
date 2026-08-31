/*
  # Corrige as notificações que não funcionavam

  1. Problema encontrado
    - Todos os colaboradores criados antes de 17/02/2026 nunca receberam uma linha
      em `notification_preferences` (a função que a criava tinha nomes de colunas
      errados nessa altura). Sem essa linha:
        - os pop-ups de notificação nunca aparecem no ecrã
        - o separador "Notificações" no Perfil fica vazio, sem erro nenhum
    - A função `notify_task_assignment(uuid, uuid, uuid)` (usada quando uma tarefa
      é atribuída via task_assignments) chamava `create_notification` com os
      parâmetros na ordem errada, o que causaria um erro caso esse fluxo seja
      usado no futuro.

  2. Correção
    - Cria a linha de preferências em falta para todos os colaboradores existentes,
      com as predefinições normais (pop-up ativo, e-mail ativo, WhatsApp desativo).
    - Corrige a função notify_task_assignment(uuid, uuid, uuid) para chamar
      create_notification com os parâmetros corretos.
*/

-- 1) Cria preferências em falta para colaboradores já existentes
INSERT INTO public.notification_preferences (member_id, enable_popup, enable_email, enable_whatsapp, popup_position)
SELECT tm.id, true, true, false, 'top-right'
FROM public.team_members tm
WHERE NOT EXISTS (
  SELECT 1 FROM public.notification_preferences np WHERE np.member_id = tm.id
);

-- 2) Corrige a função que estava a chamar create_notification com parâmetros trocados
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
    'Nova Tarefa Atribuída',
    'Você foi atribuído a: ' || COALESCE(v_task_title, 'Tarefa'),
    'task_assigned',
    p_task_id
  );
END;
$$;
