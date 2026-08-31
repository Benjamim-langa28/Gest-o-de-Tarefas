import { useMemo } from 'react';
import { CircleCheck as CheckCircle2, Clock, TriangleAlert as AlertTriangle, ListTodo, TrendingUp, TrendingDown } from 'lucide-react';
import type { Category, Task } from '../types';
import { QUADRANT_LABELS, QUADRANT_COLORS, QUADRANT_DESCRIPTIONS } from '../types';
import type { EisenhowerQuadrant } from '../types';
import { getCategoryColor, getCategoryName } from '../data';
import { format, isPast, isToday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DashboardProps {
  tasks: Task[];
  categories: Category[];
  search: string;
  onEditTask: (task: Task) => void;
  onMoveQuadrant: (taskId: string, quadrant: EisenhowerQuadrant) => void;
}

export default function Dashboard({ tasks, categories, search, onEditTask, onMoveQuadrant }: DashboardProps) {
  const filtered = useMemo(() => {
    if (!search.trim()) return tasks;
    const q = search.toLowerCase();
    return tasks.filter((t) => t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q));
  }, [tasks, search]);

  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.eisenhowerQuadrant === 'completed' || t.kanbanStatus === 'done').length;
    const inProgress = tasks.filter((t) => t.kanbanStatus === 'in_progress').length;
    const overdue = tasks.filter((t) => t.dueDate && isPast(parseISO(t.dueDate)) && !isToday(parseISO(t.dueDate)) && t.kanbanStatus !== 'done').length;
    const urgent = tasks.filter((t) => t.eisenhowerQuadrant === 'urgent_important' && t.kanbanStatus !== 'done').length;
    return { total: tasks.length, done, inProgress, overdue, urgent };
  }, [tasks]);

  const quadrants: EisenhowerQuadrant[] = [
    'urgent_important',
    'important_not_urgent',
    'urgent_not_important',
    'not_urgent_not_important',
  ];

  const byQuadrant = useMemo(() => {
    const map: Record<string, Task[]> = {};
    for (const q of quadrants) map[q] = filtered.filter((t) => t.eisenhowerQuadrant === q);
    map['completed'] = filtered.filter((t) => t.eisenhowerQuadrant === 'completed');
    return map;
  }, [filtered]);

  const categoryBreakdown = useMemo(() => {
    return categories.map((c) => ({ ...c, count: tasks.filter((t) => t.categoryId === c.id).length }));
  }, [categories, tasks]);

  const formatDate = (d?: string) => {
    if (!d) return '';
    try { return format(parseISO(d), 'dd/MM', { locale: ptBR }); } catch { return d; }
  };

  const isOverdue = (d?: string) => d && isPast(parseISO(d)) && !isToday(parseISO(d));

  return (
    <div>
      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon" style={{ background: '#dbeafe', color: '#2563eb' }}><ListTodo size={22} /></div>
            <span className="stat-trend trend-up"><TrendingUp size={14} /> Total</span>
          </div>
          <div><div className="stat-value">{stats.total}</div><div className="stat-label">Tarefas cadastradas</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}><CheckCircle2 size={22} /></div>
            <span className="stat-trend trend-up"><TrendingUp size={14} /> {Math.round(stats.total ? (stats.done / stats.total) * 100 : 0)}%</span>
          </div>
          <div><div className="stat-value">{stats.done}</div><div className="stat-label">Concluídas</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}><Clock size={22} /></div>
            <span className="stat-trend" style={{ color: '#d97706' }}>Em execução</span>
          </div>
          <div><div className="stat-value">{stats.inProgress}</div><div className="stat-label">Em progresso</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}><AlertTriangle size={22} /></div>
            <span className="stat-trend trend-down"><TrendingDown size={14} /> Atenção</span>
          </div>
          <div><div className="stat-value">{stats.overdue}</div><div className="stat-label">Atrasadas</div></div>
        </div>
      </div>

      {/* Eisenhower Matrix */}
      <div className="matrix-section">
        <div className="section-header">
          <div>
            <div className="section-title">Matriz de Eisenhower</div>
            <div className="section-sub">Priorize tarefas por urgência e importância — arraste entre quadrantes</div>
          </div>
        </div>

        <div className="matrix-grid">
          {quadrants.map((q) => {
            const colors = QUADRANT_COLORS[q];
            const list = byQuadrant[q] ?? [];
            return (
              <div
                key={q}
                className="quadrant"
                style={{ background: colors.bg, borderColor: colors.border }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain');
                  if (taskId) onMoveQuadrant(taskId, q);
                }}
              >
                <div className="quadrant-header">
                  <span className="quadrant-dot" style={{ background: colors.accent }} />
                  <span className="quadrant-title" style={{ color: colors.text }}>{QUADRANT_LABELS[q]}</span>
                  <span className="quadrant-count" style={{ color: colors.text }}>{list.length}</span>
                </div>
                <div className="quadrant-desc">{QUADRANT_DESCRIPTIONS[q]}</div>
                <div className="quadrant-tasks">
                  {list.length === 0 && <div className="empty-state">Nenhuma tarefa aqui</div>}
                  {list.map((t) => (
                    <div
                      key={t.id}
                      className="task-chip"
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                      onClick={() => onEditTask(t)}
                    >
                      <div className="task-chip-cat" style={{ background: getCategoryColor(categories, t.categoryId) }} />
                      <div className="task-chip-body">
                        <div className="task-chip-title">{t.title}</div>
                        <div className="task-chip-meta">
                          <span className="meta-pill">{getCategoryName(categories, t.categoryId)}</span>
                          {t.dueDate && (
                            <span className={`meta-pill ${isOverdue(t.dueDate) ? 'meta-overdue' : ''}`}>
                              <Clock size={12} /> {formatDate(t.dueDate)}
                            </span>
                          )}
                          {t.assignee && <span className="meta-pill">{t.assignee}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category breakdown */}
      <div className="dash-row">
        <div className="breakdown-card">
          <div className="section-header" style={{ marginBottom: '12px' }}>
            <div className="section-title" style={{ fontSize: '16px' }}>Tarefas por Categoria</div>
          </div>
          {categoryBreakdown.map((c) => {
            const pct = stats.total ? (c.count / stats.total) * 100 : 0;
            return (
              <div className="breakdown-row" key={c.id}>
                <span className="breakdown-dot" style={{ background: c.color }} />
                <span className="breakdown-name">{c.name}</span>
                <div className="breakdown-bar-bg"><div className="breakdown-bar" style={{ width: `${pct}%`, background: c.color }} /></div>
                <span className="breakdown-count">{c.count}</span>
              </div>
            );
          })}
        </div>

        <div className="breakdown-card">
          <div className="section-header" style={{ marginBottom: '12px' }}>
            <div className="section-title" style={{ fontSize: '16px' }}>Concluídas</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 0' }}>
            <div style={{ fontSize: '48px', fontWeight: 800, color: 'var(--success)' }}>
              {Math.round(stats.total ? (stats.done / stats.total) * 100 : 0)}%
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
              {stats.done} de {stats.total} tarefas concluídas
            </div>
            <div style={{ marginTop: '16px', width: '100%', height: '10px', background: 'var(--surface-2)', borderRadius: '5px', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${stats.total ? (stats.done / stats.total) * 100 : 0}%`,
                background: 'linear-gradient(90deg, #10b981, #059669)',
                borderRadius: '5px',
                transition: 'width 0.5s ease',
              }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
