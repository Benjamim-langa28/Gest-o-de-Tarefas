import { useMemo } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { Plus, Clock, MoveHorizontal as MoreHorizontal } from 'lucide-react';
import type { Category, KanbanColumn, Task } from '../types';
import { getCategoryColor, getCategoryName } from '../data';
import { format, isPast, isToday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface KanbanProps {
  tasks: Task[];
  categories: Category[];
  columns: KanbanColumn[];
  search: string;
  onDragEnd: (result: DropResult) => void;
  onEditTask: (task: Task) => void;
  onAddToColumn: (status: Task['kanbanStatus']) => void;
}

function initials(name: string): string {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

function avatarColor(name: string): string {
  if (!name) return '#6b7280';
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function Kanban({ tasks, categories, columns, search, onDragEnd, onEditTask, onAddToColumn }: KanbanProps) {
  const filtered = useMemo(() => {
    if (!search.trim()) return tasks;
    const q = search.toLowerCase();
    return tasks.filter((t) => t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q));
  }, [tasks, search]);

  const byStatus = useMemo(() => {
    const map: Record<string, Task[]> = {};
    for (const col of columns) {
      map[col.statusKey] = filtered
        .filter((t) => t.kanbanStatus === col.statusKey)
        .sort((a, b) => a.kanbanPosition - b.kanbanPosition);
    }
    return map;
  }, [filtered, columns]);

  const formatDate = (d?: string) => {
    if (!d) return '';
    try { return format(parseISO(d), 'dd/MM', { locale: ptBR }); } catch { return d; }
  };

  const isOverdue = (d?: string, status?: string) => d && status !== 'done' && isPast(parseISO(d)) && !isToday(parseISO(d));

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="kanban-board">
        {columns.map((col) => {
          const list = byStatus[col.statusKey] ?? [];
          return (
            <div className="kanban-column" key={col.id}>
              <div className="kanban-column-header">
                <span className="kanban-col-dot" style={{ background: col.color }} />
                <span className="kanban-col-title">{col.title}</span>
                <span className="kanban-col-count">{list.length}</span>
                <button className="icon-btn" style={{ width: '28px', height: '28px' }} onClick={() => onAddToColumn(col.statusKey)}>
                  <Plus size={16} />
                </button>
              </div>

              <Droppable droppableId={col.statusKey}>
                {(provided, snapshot) => (
                  <div
                    className="kanban-cards"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    style={{ background: snapshot.isDraggingOver ? '#eef2ff' : undefined, transition: 'background 0.15s' }}
                  >
                    {list.map((t, index) => {
                      const catColor = getCategoryColor(categories, t.categoryId);
                      return (
                        <Draggable key={t.id} draggableId={t.id} index={index}>
                          {(prov, snap) => (
                            <div
                              className={`kanban-card ${snap.isDragging ? 'dragging' : ''}`}
                              ref={prov.innerRef}
                              {...prov.draggableProps}
                              {...prov.dragHandleProps}
                              onClick={() => onEditTask(t)}
                            >
                              <span className="card-cat-tag" style={{ background: `${catColor}1a`, color: catColor }}>
                                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: catColor }} />
                                {getCategoryName(categories, t.categoryId)}
                              </span>
                              <div className="card-title">{t.title}</div>
                              {t.description && <div className="card-desc">{t.description}</div>}
                              <div className="card-footer">
                                <span className={`card-type-badge ${t.taskType === 'Projeto' ? 'type-projeto' : 'type-rotina'}`}>
                                  {t.taskType}
                                </span>
                                {t.assignee && (
                                  <span className="card-assignee">
                                    <span className="card-assignee-avatar" style={{ background: avatarColor(t.assignee) }}>
                                      {initials(t.assignee)}
                                    </span>
                                  </span>
                                )}
                                {t.dueDate && (
                                  <span className={`card-due ${isOverdue(t.dueDate, t.kanbanStatus) ? 'meta-overdue' : ''}`}>
                                    <Clock size={12} /> {formatDate(t.dueDate)}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                    {list.length === 0 && (
                      <div className="empty-state">Solte tarefas aqui</div>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}
