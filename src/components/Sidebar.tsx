import { LayoutDashboard, SquareKanban as KanbanSquare, Plus, Settings, ChevronLeft, ChevronRight, ListTodo } from 'lucide-react';
import { useState } from 'react';

interface SidebarProps {
  totalTasks: number;
  onNewTask: () => void;
  route: 'dashboard' | 'kanban';
  onNavigate: (r: 'dashboard' | 'kanban') => void;
}

export default function Sidebar({ totalTasks, onNewTask, route, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const item = (active: boolean) => `nav-item ${active ? 'active' : ''}`;

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">T</div>
        {!collapsed && (
          <div className="sidebar-brand">
            <span className="sidebar-brand-name">TaskFlow</span>
            <span className="sidebar-brand-sub">Gestão de Tarefas</span>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Principal</div>
        <button className={item(route === 'dashboard')} style={{ width: '100%' }} onClick={() => onNavigate('dashboard')}>
          <LayoutDashboard className="nav-item-icon" />
          {!collapsed && <span>Dashboard</span>}
        </button>
        <button className={item(route === 'kanban')} style={{ width: '100%' }} onClick={() => onNavigate('kanban')}>
          <KanbanSquare className="nav-item-icon" />
          {!collapsed && <span>Kanban</span>}
          {!collapsed && <span className="nav-item-badge">{totalTasks}</span>}
        </button>

        <div className="nav-section-label">Tarefas</div>
        <button className="nav-item" style={{ width: '100%' }} onClick={onNewTask}>
          <Plus className="nav-item-icon" />
          {!collapsed && <span>Nova Tarefa</span>}
        </button>
        <button className="nav-item" style={{ width: '100%' }} onClick={() => onNavigate('kanban')}>
          <ListTodo className="nav-item-icon" />
          {!collapsed && <span>Todas as Tarefas</span>}
        </button>

        <div className="nav-section-label">Sistema</div>
        <button className="nav-item" style={{ width: '100%' }}>
          <Settings className="nav-item-icon" />
          {!collapsed && <span>Configurações</span>}
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="avatar">AS</div>
        {!collapsed && (
          <div className="sidebar-brand">
            <span className="sidebar-brand-name">Ana Souza</span>
            <span className="sidebar-brand-sub">Gerente</span>
          </div>
        )}
        <button className="icon-btn" style={{ marginLeft: 'auto', color: 'var(--text-light)' }} onClick={() => setCollapsed((c) => !c)}>
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
    </aside>
  );
}
