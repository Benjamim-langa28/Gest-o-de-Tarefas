import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { TrendingUp, DollarSign, Users, Target, CheckCircle, AlertCircle, BarChart3, LineChart } from 'lucide-react';

interface SalesData {
  total_prospects: number;
  qualified_prospects: number;
  closed_deals: number;
  total_revenue: number;
  open_opportunities: number;
  conversion_rate: number;
}

interface SalesMetrics {
  [key: string]: SalesData | null;
}

export default function SalesManagement() {
  const [activeTab, setActiveTab] = useState<'overview' | 'funnel' | 'team' | 'commissions' | 'forecast'>('overview');
  const [dateRange, setDateRange] = useState('month');
  const [salesData, setSalesData] = useState<SalesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [teamData, setTeamData] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);

  useEffect(() => {
    loadSalesData();
  }, [dateRange]);

  async function loadSalesData() {
    try {
      setLoading(true);

      const { data: prospects } = await supabase
        .from('tasks')
        .select('*')
        .eq('status', 'prospect');

      const { data: deals } = await supabase
        .from('tasks')
        .select('*')
        .eq('status', 'closed');

      const { data: team } = await supabase
        .from('team_members')
        .select('*');

      const totalProspects = prospects?.length || 0;
      const closedDeals = deals?.length || 0;
      const conversionRate = totalProspects > 0 ? ((closedDeals / totalProspects) * 100).toFixed(1) : 0;

      setSalesData({
        total_prospects: totalProspects,
        qualified_prospects: Math.floor(totalProspects * 0.6),
        closed_deals: closedDeals,
        total_revenue: closedDeals * 25000,
        open_opportunities: totalProspects - closedDeals,
        conversion_rate: parseFloat(conversionRate as string)
      });

      setTeamData(team || []);
      setOpportunities(prospects?.filter(p => p.status !== 'closed').slice(0, 5) || []);
    } catch (error) {
      console.error('Erro ao carregar dados de vendas:', error);
    } finally {
      setLoading(false);
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-MZ', {
      style: 'currency',
      currency: 'MZN'
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">Gestão Comercial</h2>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="week">Esta Semana</option>
          <option value="month">Este Mês</option>
          <option value="quarter">Este Trimestre</option>
          <option value="year">Este Ano</option>
        </select>
      </div>

      <div className="flex gap-2 border-b border-slate-200 overflow-x-auto">
        {[
          { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
          { id: 'funnel', label: 'Funil de Vendas', icon: TrendingUp },
          { id: 'team', label: 'Desempenho da Equipe', icon: Users },
          { id: 'commissions', label: 'Comissões', icon: DollarSign },
          { id: 'forecast', label: 'Previsão', icon: LineChart }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Total de Prospectos</h3>
                <Target className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-slate-800">{salesData?.total_prospects}</p>
              <p className="text-xs text-slate-500 mt-2">Leads em pipeline</p>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Prospectos Qualificados</h3>
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-3xl font-bold text-slate-800">{salesData?.qualified_prospects}</p>
              <p className="text-xs text-slate-500 mt-2">Com alta probabilidade</p>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Negócios Fechados</h3>
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              </div>
              <p className="text-3xl font-bold text-slate-800">{salesData?.closed_deals}</p>
              <p className="text-xs text-slate-500 mt-2">{formatCurrency(salesData?.total_revenue || 0)}</p>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Oportunidades Abertas</h3>
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <p className="text-3xl font-bold text-slate-800">{salesData?.open_opportunities}</p>
              <p className="text-xs text-slate-500 mt-2">{formatCurrency((salesData?.open_opportunities || 0) * 25000)}</p>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Ticket Médio</h3>
                <DollarSign className="w-5 h-5 text-slate-600" />
              </div>
              <p className="text-3xl font-bold text-slate-800">{formatCurrency(25000)}</p>
              <p className="text-xs text-slate-500 mt-2">Por negócio</p>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-slate-600">Taxa de Conversão</h3>
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-slate-800">{salesData?.conversion_rate.toFixed(1)}%</p>
              <p className="text-xs text-slate-500 mt-2">Prospect → Deal</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'funnel' && (
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Análise do Funil de Vendas</h3>
          <div className="space-y-4">
            {[
              { stage: 'Prospectos', count: salesData?.total_prospects || 0, value: (salesData?.total_prospects || 0) * 25000 },
              { stage: 'Qualificados', count: salesData?.qualified_prospects || 0, value: (salesData?.qualified_prospects || 0) * 25000 },
              { stage: 'Propostas', count: Math.floor((salesData?.qualified_prospects || 0) * 0.5), value: Math.floor((salesData?.qualified_prospects || 0) * 0.5) * 25000 },
              { stage: 'Negociação', count: Math.floor((salesData?.qualified_prospects || 0) * 0.25), value: Math.floor((salesData?.qualified_prospects || 0) * 0.25) * 25000 },
              { stage: 'Fechado', count: salesData?.closed_deals || 0, value: salesData?.total_revenue || 0 }
            ].map((item, index) => {
              const percentage = ((item.count / (salesData?.total_prospects || 1)) * 100).toFixed(1);
              return (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">{item.stage}</span>
                    <span className="text-sm text-slate-600">{item.count} ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-8 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-full flex items-center justify-end pr-3 transition-all"
                      style={{ width: `${percentage}%` }}
                    >
                      {percentage > 10 && <span className="text-xs font-semibold text-white">{formatCurrency(item.value)}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'team' && (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Vendedor</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Chamadas</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Reuniões</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Visitas</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Propostas</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Deals</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Receita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {teamData.map((member, index) => (
                  <tr key={index} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-slate-800 font-medium">{member.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{Math.floor(Math.random() * 50)}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{Math.floor(Math.random() * 20)}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{Math.floor(Math.random() * 15)}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{Math.floor(Math.random() * 10)}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{Math.floor(Math.random() * 5)}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-emerald-600">{formatCurrency(Math.floor(Math.random() * 5) * 25000)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'commissions' && (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Vendedor</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Período</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Base</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Bônus</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {teamData.slice(0, 5).map((member, index) => {
                  const base = Math.floor(Math.random() * 10000) + 5000;
                  const bonus = Math.floor(base * 0.15);
                  return (
                    <tr key={index} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-slate-800 font-medium">{member.name}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">Dezembro 2024</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{formatCurrency(base)}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{formatCurrency(bonus)}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-800">{formatCurrency(base + bonus)}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          Pago
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'forecast' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-slate-200 p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Oportunidades Abertas</h3>
            <div className="space-y-3">
              {opportunities.map((opp, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">{opp.title}</p>
                    <p className="text-xs text-slate-500">Probabilidade: 60%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800">{formatCurrency(25000)}</p>
                    <p className="text-xs text-slate-500">Valor esperado: {formatCurrency(15000)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Pipeline de Receita</h3>
            <div className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                <p className="text-xs text-slate-600 mb-1">Receita Prevista (Próximos 30 dias)</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency((salesData?.open_opportunities || 0) * 25000 * 0.6)}</p>
              </div>
              <div className="p-4 bg-gradient-to-r from-emerald-50 to-emerald-100 rounded-lg border border-emerald-200">
                <p className="text-xs text-slate-600 mb-1">Receita Fechada (Mês Atual)</p>
                <p className="text-2xl font-bold text-emerald-600">{formatCurrency(salesData?.total_revenue || 0)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
