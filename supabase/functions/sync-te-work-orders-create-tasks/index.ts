import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============================================================
// SUPABASE
// ============================================================

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// ============================================================
// CONFIG
// ============================================================

// Nome da categoria (activity_categories.name) usada para as tarefas
// criadas a partir dos Work Orders da TotalEnergies.
const CATEGORY_NAME = "TotalEnergies";

// team_members.id opcional para atribuir automaticamente as tarefas.
// Se não for definido, as tarefas ficam por atribuir.
const DEFAULT_ASSIGNEE_ID = Deno.env.get("TE_DEFAULT_ASSIGNEE_ID") || null;

// Quantos WOs pendentes processar por chamada.
const DEFAULT_BATCH_LIMIT = 50;

// Mapeamento MaintenanceType (TotalEnergies) -> task_priority (Multisis)
const PRIORITY_MAP: Record<string, string> = {
  Emergency: "urgent_important",
  Emergencia: "urgent_important",
  Corrective: "urgent_not_important",
  Corretiva: "urgent_not_important",
  Preventive: "important_not_urgent",
  Preventiva: "important_not_urgent",
};

const DEFAULT_PRIORITY = "important_not_urgent";

// ============================================================
// TYPES
// ============================================================

interface TeWorkOrderRow {
  id: number;
  wo_id: string;
  wo_number: string | null;
  incident_number: string | null;
  site_name: string | null;
  site_address: string | null;
  maintenance_type: string | null;
  component_type: string | null;
  equipment_type: string | null;
  opened_at: string | null;
  due_date: string | null;
  breach_time_or_due_date: string | null;
  short_description: string | null;
  state: string | null;
  sync_status: string | null;
}

// ============================================================
// HELPERS
// ============================================================

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=UTF-8" },
  });
}

function toDateOnly(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function buildTitle(wo: TeWorkOrderRow): string {
  const woNumber = wo.wo_number ?? wo.wo_id;
  const equipment = wo.equipment_type?.trim();
  const site = wo.site_name?.trim();

  const parts = [woNumber, equipment, site].filter(Boolean);
  const title = parts.join(" · ");

  // tasks.title é NOT NULL; garante sempre algum valor e um tamanho razoável
  return (title || `WO ${wo.wo_id}`).slice(0, 200);
}

function buildDescription(wo: TeWorkOrderRow): string {
  const lines = [
    `Work Order TotalEnergies: ${wo.wo_number ?? wo.wo_id}`,
    wo.incident_number ? `Incidente: ${wo.incident_number}` : null,
    wo.site_name ? `Site: ${wo.site_name}` : null,
    wo.site_address ? `Morada: ${wo.site_address}` : null,
    wo.maintenance_type ? `Tipo de manutenção: ${wo.maintenance_type}` : null,
    wo.component_type ? `Componente: ${wo.component_type}` : null,
    wo.equipment_type ? `Equipamento: ${wo.equipment_type}` : null,
    wo.opened_at ? `Aberto em: ${wo.opened_at}` : null,
    wo.state ? `Estado na TotalEnergies: ${wo.state}` : null,
    wo.short_description ? `\nDescrição:\n${wo.short_description}` : null,
  ].filter(Boolean);

  return lines.join("\n");
}

function resolvePriority(wo: TeWorkOrderRow): string {
  if (!wo.maintenance_type) return DEFAULT_PRIORITY;
  return PRIORITY_MAP[wo.maintenance_type.trim()] ?? DEFAULT_PRIORITY;
}

function resolveDueDate(wo: TeWorkOrderRow): string | null {
  return toDateOnly(wo.due_date) ?? toDateOnly(wo.breach_time_or_due_date);
}

// ============================================================
// GARANTIR CATEGORIA
// ============================================================

async function getOrCreateCategoryId(): Promise<
  { categoryId: string; error: null } | { categoryId: null; error: string }
> {
  const { data: existing, error: selectError } = await supabase
    .from("activity_categories")
    .select("id")
    .eq("name", CATEGORY_NAME)
    .maybeSingle();

  if (selectError) {
    return { categoryId: null, error: selectError.message };
  }

  if (existing) {
    return { categoryId: existing.id, error: null };
  }

  const { data: created, error: insertError } = await supabase
    .from("activity_categories")
    .insert({ name: CATEGORY_NAME, color: "#DC2626" })
    .select("id")
    .single();

  if (insertError || !created) {
    return {
      categoryId: null,
      error: insertError?.message ?? "Falha ao criar categoria TotalEnergies.",
    };
  }

  return { categoryId: created.id, error: null };
}

// ============================================================
// EDGE FUNCTION
// ============================================================

Deno.serve(async (req) => {
  try {
    if (req.method !== "GET" && req.method !== "POST") {
      return jsonResponse(
        {
          success: false,
          error: "Método HTTP não permitido.",
          allowedMethods: ["GET", "POST"],
        },
        405,
      );
    }

    const url = new URL(req.url);
    const limitParam = Number(url.searchParams.get("limit"));
    const limit =
      Number.isFinite(limitParam) && limitParam > 0
        ? Math.min(limitParam, 200)
        : DEFAULT_BATCH_LIMIT;

    // --------------------------------------------------------
    // 1. GARANTIR CATEGORIA
    // --------------------------------------------------------

    const { categoryId, error: categoryError } = await getOrCreateCategoryId();

    if (!categoryId) {
      return jsonResponse(
        {
          success: false,
          error: "Não foi possível obter/criar a categoria TotalEnergies.",
          details: categoryError,
        },
        500,
      );
    }

    // --------------------------------------------------------
    // 2. BUSCAR WORK ORDERS PENDENTES
    // --------------------------------------------------------

    const { data: pendingWorkOrders, error: fetchError } = await supabase
      .from("te_work_orders")
      .select(
        "id, wo_id, wo_number, incident_number, site_name, site_address, maintenance_type, component_type, equipment_type, opened_at, due_date, breach_time_or_due_date, short_description, state, sync_status",
      )
      .eq("sync_status", "pending")
      .order("opened_at", { ascending: true })
      .limit(limit);

    if (fetchError) {
      return jsonResponse(
        {
          success: false,
          error: "Falha ao ler Work Orders pendentes.",
          details: fetchError.message,
        },
        500,
      );
    }

    const workOrders = (pendingWorkOrders ?? []) as TeWorkOrderRow[];

    // --------------------------------------------------------
    // 3. CRIAR TAREFA POR CADA WORK ORDER
    // --------------------------------------------------------

    const createdTasks: unknown[] = [];
    const failedWorkOrders: unknown[] = [];

    for (const wo of workOrders) {
      const taskPayload = {
        title: buildTitle(wo),
        description: buildDescription(wo),
        category_id: categoryId,
        assigned_to: DEFAULT_ASSIGNEE_ID,
        created_by: null,
        priority: resolvePriority(wo),
        status: "pending",
        task_type: "routine",
        due_date: resolveDueDate(wo),
      };

      const { data: insertedTask, error: insertTaskError } = await supabase
        .from("tasks")
        .insert(taskPayload)
        .select("id")
        .single();

      if (insertTaskError || !insertedTask) {
        const message =
          insertTaskError?.message ?? "Falha desconhecida ao criar a tarefa.";

        failedWorkOrders.push({
          woId: wo.wo_id,
          woNumber: wo.wo_number,
          error: message,
        });

        await supabase
          .from("te_work_orders")
          .update({ sync_status: "failed", sync_error: message })
          .eq("id", wo.id);

        continue;
      }

      const { error: updateWoError } = await supabase
        .from("te_work_orders")
        .update({
          multisis_task_id: insertedTask.id,
          multisis_created_at: new Date().toISOString(),
          sync_status: "synced",
          sync_error: null,
        })
        .eq("id", wo.id);

      if (updateWoError) {
        // A tarefa foi criada, mas não conseguimos marcar o WO como
        // sincronizado — regista o erro para não voltar a criar duplicado
        // sem se aperceber.
        failedWorkOrders.push({
          woId: wo.wo_id,
          woNumber: wo.wo_number,
          taskId: insertedTask.id,
          error: `Tarefa criada mas falhou atualizar te_work_orders: ${updateWoError.message}`,
        });

        continue;
      }

      createdTasks.push({
        woId: wo.wo_id,
        woNumber: wo.wo_number,
        taskId: insertedTask.id,
      });
    }

    // --------------------------------------------------------
    // 4. RETORNO
    // --------------------------------------------------------

    return jsonResponse(
      {
        success: failedWorkOrders.length === 0,
        totalPending: workOrders.length,
        createdCount: createdTasks.length,
        failedCount: failedWorkOrders.length,
        createdTasks,
        failedWorkOrders,
        message:
          failedWorkOrders.length === 0
            ? "Tarefas criadas na Multisis com sucesso."
            : "Processamento concluído com alguns erros.",
      },
      200,
    );
  } catch (error) {
    return jsonResponse(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      },
      500,
    );
  }
});
