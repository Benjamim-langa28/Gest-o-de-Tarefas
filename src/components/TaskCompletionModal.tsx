import { useState } from 'react';
import { Clock, X } from 'lucide-react';

export interface CompletionHoursData {
  date: string;
  hours: number;
  hadOvertime: boolean;
  overtimeHours: number;
}

interface TaskCompletionModalProps {
  taskTitle: string;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: (data: CompletionHoursData) => void;
}

export default function TaskCompletionModal({ taskTitle, saving, onCancel, onConfirm }: TaskCompletionModalProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [hours, setHours] = useState('');
  const [hadOvertime, setHadOvertime] = useState(false);
  const [overtimeHours, setOvertimeHours] = useState('');
  const [error, setError] = useState('');

  function handleConfirm() {
    const hoursValue = Number(hours);
    if (!date) {
      setError('Indique a data em que a tarefa foi concluída.');
      return;
    }
    if (!hours || isNaN(hoursValue) || hoursValue <= 0) {
      setError('Indique quantas horas foram gastas nesta tarefa.');
      return;
    }
    const overtimeValue = Number(overtimeHours);
    if (hadOvertime && (!overtimeHours || isNaN(overtimeValue) || overtimeValue <= 0)) {
      setError('Indique quantas horas extra foram feitas, ou desmarque a opção.');
      return;
    }

    setError('');
    onConfirm({
      date,
      hours: hoursValue,
      hadOvertime,
      overtimeHours: hadOvertime ? overtimeValue : 0,
    });
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-[60]" onClick={(e) => { e.stopPropagation(); onCancel(); }}>
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Registar horas da tarefa</h3>
              <p className="text-xs text-slate-500 truncate max-w-[240px]" title={taskTitle}>{taskTitle}</p>
            </div>
          </div>
          <button onClick={onCancel} className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-600">
            Para manter a folha de horas coerente, registe quanto tempo dedicou a esta tarefa antes de a concluir.
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data de conclusão *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Horas gastas *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="Ex: 4"
                autoFocus
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Houve hora extra?</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setHadOvertime(false)}
                className={`flex-1 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  !hadOvertime ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                Não
              </button>
              <button
                type="button"
                onClick={() => setHadOvertime(true)}
                className={`flex-1 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  hadOvertime ? 'border-amber-500 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                Sim
              </button>
            </div>
          </div>

          {hadOvertime && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Quantas horas extra? *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={overtimeHours}
                onChange={(e) => setOvertimeHours(e.target.value)}
                placeholder="Ex: 1.5"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 p-5 border-t border-slate-200 bg-slate-50">
          <button
            onClick={onCancel}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {saving ? 'A guardar...' : 'Confirmar e concluir'}
          </button>
        </div>
      </div>
    </div>
  );
}
