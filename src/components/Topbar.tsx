import { Search, Bell, Plus } from 'lucide-react';

interface TopbarProps {
  title: string;
  subtitle?: string;
  onNewTask: () => void;
  search: string;
  onSearch: (v: string) => void;
}

export default function Topbar({ title, subtitle, onNewTask, search, onSearch }: TopbarProps) {
  return (
    <header className="topbar">
      <div>
        <span className="topbar-title">{title}</span>
        {subtitle && <span className="topbar-sub">— {subtitle}</span>}
      </div>
      <div className="topbar-search">
        <Search />
        <input placeholder="Buscar tarefas..." value={search} onChange={(e) => onSearch(e.target.value)} />
      </div>
      <button className="icon-btn"><Bell size={20} /></button>
      <button className="btn btn-primary" onClick={onNewTask}>
        <Plus size={18} /> Nova Tarefa
      </button>
    </header>
  );
}


export default Topbar