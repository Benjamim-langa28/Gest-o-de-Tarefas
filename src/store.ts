import { useEffect, useState, useCallback } from 'react';
import type { Category, EisenhowerQuadrant, KanbanStatus, Task } from './types';
import {
  CATEGORIES_DEFAULT,
  KANBAN_COLUMNS_DEFAULT,
} from './types';
import { seedTasks, makeTask, uid } from './data';

const STORAGE_KEY = 'taskflow-state-v1';

interface StoreState {
  tasks: Task[];
  categories: Category[];
}

function loadState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed.tasks && parsed.categories) return parsed;
    }
  } catch {
    // ignore
  }
  return { tasks: seedTasks, categories: CATEGORIES_DEFAULT };
}

export function useStore() {
  const [state, setState] = useState<StoreState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const addTask = useCallback((partial: Partial<Task>) => {
    setState((s) => {
      const sameCol = s.tasks.filter((t) => t.kanbanStatus === (partial.kanbanStatus ?? 'todo'));
      const maxPos = sameCol.reduce((m, t) => Math.max(m, t.kanbanPosition), -1);
      const task = makeTask({ ...partial, kanbanPosition: partial.kanbanPosition ?? maxPos + 1 });
      return { ...s, tasks: [...s.tasks, task] };
    });
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  }, []);

  const moveTaskKanban = useCallback((taskId: string, newStatus: KanbanStatus, newIndex: number) => {
    setState((s) => {
      const task = s.tasks.find((t) => t.id === taskId);
      if (!task) return s;
      const others = s.tasks.filter((t) => t.id !== taskId);
      const inTarget = others
        .filter((t) => t.kanbanStatus === newStatus)
        .sort((a, b) => a.kanbanPosition - b.kanbanPosition);
      inTarget.splice(newIndex, 0, { ...task, kanbanStatus: newStatus });
      const repositioned = inTarget.map((t, i) => ({ ...t, kanbanPosition: i }));
      const untouched = others.filter((t) => t.kanbanStatus !== newStatus);
      return { ...s, tasks: [...untouched, ...repositioned] };
    });
  }, []);

  const moveTaskQuadrant = useCallback((taskId: string, quadrant: EisenhowerQuadrant) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const newStatus: KanbanStatus =
          quadrant === 'completed'
            ? 'done'
            : t.kanbanStatus === 'done'
              ? 'todo'
              : t.kanbanStatus;
        return { ...t, eisenhowerQuadrant: quadrant, kanbanStatus: newStatus };
      }),
    }));
  }, []);

  const addCategory = useCallback((name: string, color: string) => {
    setState((s) => ({ ...s, categories: [...s.categories, { id: uid(), name, color }] }));
  }, []);

  return {
    tasks: state.tasks,
    categories: state.categories,
    kanbanColumns: KANBAN_COLUMNS_DEFAULT,
    addTask,
    updateTask,
    deleteTask,
    moveTaskKanban,
    moveTaskQuadrant,
    addCategory,
  };
}

export type Store = ReturnType<typeof useStore>;
