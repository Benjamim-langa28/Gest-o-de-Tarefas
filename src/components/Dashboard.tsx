import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../contexts/PermissionsContext';
import EisenhowerMatrix from './EisenhowerMatrix';
import KanbanBoard from './KanbanBoard';
import ProjectsManager from './ProjectsManager';
import WeeklyCalendar from './WeeklyCalendar';
import Statistics from './Statistics';
import TeamPanel from './TeamPanel';
import TaskTemplates from './TaskTemplates';
import UserProfile from './UserProfile';
import PermissionsManager from './PermissionsManager';
import TimeSheets from './TimeSheets';
import NotificationCenter from './NotificationCenter';
import NotificationPopup from './NotificationPopup';
import SalesManagement from './SalesManagement';
import SalesContactsManager from './SalesContactsManager';
import { BarChart3, Building2, Calendar, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, FolderKanban, LayoutDashboard, LogOut, Menu, Shield, Store, Trello, User, Users, X } from 'lucide-react';

type View = 'eisenhower' | 'kanban' | 'calendar' | 'statistics' | 'team' | 'projects' | 'templates' | 'timesheets' | 'profile' | 'permissions' | 'sales' | 'clients';
type Group = 'work' | 'sales' | 'settings';
interface NavItem { id: View; icon: React.ComponentType<{ className?: string }>; label: string; group: Group; }

const navItems: NavItem[] = [
  { id: 'eisenhower', icon: LayoutDashboard, label: 'Quadro de Tarefas', group: 'work' },
  { id: 'kanban', icon: Trello, label: 'Kanban', group: 'work' },
  { id: 'projects', icon: FolderKanban, label: 'Projetos', group: 'work' },
  { id: 'calendar', icon: Calendar, label: 'Calendário', group: 'work' },
  { id: 'statistics', icon: BarChart3, label: 'Estatísticas', group: 'work' },
  { id: 'team', icon: Users, label: 'Equipe', group: 'work' },
  { id: 'sales', icon: Store, label: 'Gestão Comercial', group: 'sales' },
  { id: 'clients', icon: Building2, label: 'Gestão de Clientes', group: 'sales' },
  { id: 'templates', icon: Copy, label: 'Templates', group: 'settings' },
  { id: 'timesheets', icon: Clock, label: 'Folha de Horas', group: 'settings' },
  { id: 'profile', icon: User, label: 'Perfil', group: 'settings' },
  { id: 'permissions', icon: Shield, label: 'Permissões', group: 'settings' },
];

export default function Dashboard() {
  const [activeView, setActiveView] = useState<View>('eisenhower');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { member, signOut } = useAuth();
  const { isAdmin } = usePermissions();
  const items = navItems.filter((item) => !(item.id === 'permissions' && !isAdmin));
  const current = items.find((item) => item.id === activeView);
  const selectView = (view: View) => { setActiveView(view); setMobileMenuOpen(false); };
  const renderView = () => ({
    eisenhower: <EisenhowerMatrix />, kanban: <KanbanBoard />, projects: <ProjectsManager />, calendar: <WeeklyCalendar />, statistics: <Statistics />, team: <TeamPanel />, templates: <TaskTemplates />, timesheets: <TimeSheets />, profile: <UserProfile />, permissions: <PermissionsManager />, sales: <SalesManagement />, clients: <SalesContactsManager />,
  })[activeView];

  return <div className="min-h-screen bg-[#f3f5f6] text-slate-800">
    <NotificationPopup />
    <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#2d414d] text-slate-200 shadow-2xl transition-[transform,width] duration-200 lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'w-20' : 'w-72'}`}>
      <div className={`flex items-center gap-3 border-b border-white/10 py-5 ${collapsed ? 'justify-center px-2' : 'px-6'}`}>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#2d414d] shadow-inner"><LayoutDashboard className="h-6 w-6" /></div>
        {!collapsed && <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-semibold text-white">Multisis</h1><p className="truncate text-xs text-slate-400">Gestão de Atividades</p></div>}
        <button onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"><X className="h-5 w-5" /></button>
      </div>
      <nav className="flex-1 overflow-y-auto py-4">
        <SidebarGroup items={items.filter((item) => item.group === 'work')} activeView={activeView} onSelect={selectView} collapsed={collapsed} />
        <div className="mx-5 my-3 border-t border-white/10" />
        {!collapsed && <p className="px-6 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Comercial</p>}
        <SidebarGroup items={items.filter((item) => item.group === 'sales')} activeView={activeView} onSelect={selectView} collapsed={collapsed} />
        <div className="mx-5 my-3 border-t border-white/10" />
        <button onClick={() => setSettingsOpen(!settingsOpen)} title="Configurações" className={`flex w-full items-center gap-3 py-3 text-left text-sm font-medium transition-colors ${collapsed ? 'justify-center px-2' : 'px-6'} ${items.some((item) => item.group === 'settings' && item.id === activeView) ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}><Shield className="h-5 w-5 shrink-0 text-slate-400" />{!collapsed && <>Configurações<ChevronDown className={`ml-auto h-4 w-4 transition-transform ${settingsOpen ? 'rotate-180' : ''}`} /></>}</button>
        {settingsOpen && <SidebarGroup items={items.filter((item) => item.group === 'settings')} activeView={activeView} onSelect={selectView} nested={!collapsed} collapsed={collapsed} />}
      </nav>
      <div className={`flex items-center border-t border-white/10 p-4 ${collapsed ? 'justify-center' : ''}`}>
        <button onClick={() => signOut()} title="Sair da conta" className={`flex items-center gap-3 rounded-lg py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white ${collapsed ? 'justify-center px-2' : 'w-full px-3'}`}><LogOut className="h-5 w-5 shrink-0" />{!collapsed && 'Sair da conta'}</button>
      </div>
      <button onClick={() => setCollapsed((c) => !c)} title={collapsed ? 'Expandir menu' : 'Recolher menu'} className="absolute -right-3 top-20 hidden h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-[#2d414d] text-slate-300 shadow-md hover:bg-white/10 hover:text-white lg:flex">
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>
    </aside>
    {mobileMenuOpen && <button aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}
    <div className={`transition-[margin] duration-200 ${collapsed ? 'lg:ml-20' : 'lg:ml-72'}`}>
      <header className="sticky top-0 z-30 flex h-20 items-center gap-4 bg-[#4caf50] px-4 text-white shadow-lg sm:px-7">
        <button onClick={() => setMobileMenuOpen(true)} className="rounded-lg p-2 hover:bg-white/10 lg:hidden"><Menu className="h-6 w-6" /></button>
        <div className="min-w-0 flex-1"><p className="text-xs font-medium uppercase tracking-widest text-green-100">Multisis</p><h2 className="truncate text-xl font-semibold">{current?.label}</h2></div>
        <div className="hidden text-right sm:block"><p className="text-sm font-semibold">{member?.name}</p><p className="text-xs text-green-100">{member?.role}</p></div>
        <div className="h-8 w-px bg-white/30" /><NotificationCenter />
      </header>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-7 lg:p-9"><div className="animate-fade-in">{renderView()}</div></main>
    </div>
  </div>;
}

function SidebarGroup({ items, activeView, onSelect, nested = false, collapsed = false }: { items: NavItem[]; activeView: View; onSelect: (view: View) => void; nested?: boolean; collapsed?: boolean }) {
  return <div>{items.map((item) => { const Icon = item.icon; const active = item.id === activeView; return <button key={item.id} onClick={() => onSelect(item.id)} title={item.label} className={`flex w-full items-center gap-3 py-3 text-left text-sm font-medium transition-colors ${collapsed ? 'justify-center px-2' : nested ? 'pl-12 pr-6' : 'px-6'} ${active ? 'border-l-4 border-[#63c566] bg-white/10 text-white' : 'border-l-4 border-transparent text-slate-300 hover:bg-white/5 hover:text-white'}`}><Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#7ddd80]' : 'text-slate-400'}`} />{!collapsed && item.label}</button>; })}</div>;
}
