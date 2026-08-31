import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { NotificationPreferences } from '../lib/supabase';
import { Shield, Bell, User, Save, Eye, EyeOff, Check, X } from 'lucide-react';

export default function UserProfile() {
  const { member, user } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'notifications'>('profile');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);

  useEffect(() => {
    if (member) {
      loadPreferences();
    }
  }, [member]);

  async function loadPreferences() {
    if (!member) return;

    const { data } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('member_id', member.id)
      .maybeSingle();

    if (data) {
      setPreferences(data);
      return;
    }

    const { data: created } = await supabase
      .from('notification_preferences')
      .insert({ member_id: member.id })
      .select('*')
      .single();

    if (created) setPreferences(created);
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('As senhas não correspondem');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setError('A senha deve ter no mínimo 8 caracteres');
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: passwordData.newPassword
      });

      if (updateError) throw updateError;

      setSuccess('Senha alterada com sucesso!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar senha');
    } finally {
      setLoading(false);
    }
  }

  async function handlePreferencesUpdate() {
    if (!preferences || !member) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { error: updateError } = await supabase
        .from('notification_preferences')
        .update({
          enable_popup: preferences.enable_popup,
          enable_email: preferences.enable_email,
          enable_whatsapp: preferences.enable_whatsapp,
          popup_position: preferences.popup_position,
          deadline_reminder_hours: preferences.deadline_reminder_hours,
          mute_notifications: preferences.mute_notifications,
          updated_at: new Date().toISOString()
        })
        .eq('member_id', member.id);

      if (updateError) throw updateError;

      setSuccess('Preferências atualizadas com sucesso!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Erro ao atualizar preferências');
    } finally {
      setLoading(false);
    }
  }

  function getPasswordStrength(password: string): { strength: number; label: string; color: string } {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;

    const labels = ['Muito fraca', 'Fraca', 'Média', 'Forte', 'Muito forte'];
    const colors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-blue-500', 'bg-green-500'];

    return {
      strength,
      label: labels[strength] || 'Muito fraca',
      color: colors[strength] || 'bg-red-500'
    };
  }

  const passwordStrength = getPasswordStrength(passwordData.newPassword);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Meu Perfil</h2>
        <p className="text-slate-600 mt-1">Gerencie suas informações e preferências</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50">
          <div className="flex gap-1 px-6">
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                activeTab === 'profile'
                  ? 'border-blue-600 text-blue-600 font-medium'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <User className="w-5 h-5" />
              Perfil
            </button>
            <button
              onClick={() => setActiveTab('password')}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                activeTab === 'password'
                  ? 'border-blue-600 text-blue-600 font-medium'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <Shield className="w-5 h-5" />
              Senha
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                activeTab === 'notifications'
                  ? 'border-blue-600 text-blue-600 font-medium'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <Bell className="w-5 h-5" />
              Notificações
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
              <X className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
              <Check className="w-5 h-5 flex-shrink-0" />
              {success}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Nome Completo
                </label>
                <input
                  type="text"
                  value={member?.name || ''}
                  disabled
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  E-mail
                </label>
                <input
                  type="email"
                  value={member?.email || ''}
                  disabled
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Cargo/Função
                </label>
                <input
                  type="text"
                  value={member?.role || ''}
                  disabled
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50"
                />
              </div>

              <p className="text-sm text-slate-500 mt-4">
                Para alterar suas informações pessoais, entre em contato com o administrador do sistema.
              </p>
            </div>
          )}

          {activeTab === 'password' && (
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Senha Atual
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.current ? 'text' : 'password'}
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswords.current ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Nova Senha
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.new ? 'text' : 'password'}
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    required
                    minLength={8}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswords.new ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                {passwordData.newPassword && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600">Força da senha:</span>
                      <span className="font-medium">{passwordStrength.label}</span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${passwordStrength.color} transition-all`}
                        style={{ width: `${(passwordStrength.strength / 5) * 100}%` }}
                      />
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">
                      <li className={passwordData.newPassword.length >= 8 ? 'text-green-600' : ''}>
                        • Mínimo 8 caracteres
                      </li>
                      <li className={/[a-z]/.test(passwordData.newPassword) && /[A-Z]/.test(passwordData.newPassword) ? 'text-green-600' : ''}>
                        • Letras maiúsculas e minúsculas
                      </li>
                      <li className={/\d/.test(passwordData.newPassword) ? 'text-green-600' : ''}>
                        • Pelo menos um número
                      </li>
                      <li className={/[^a-zA-Z0-9]/.test(passwordData.newPassword) ? 'text-green-600' : ''}>
                        • Pelo menos um caractere especial
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Confirmar Nova Senha
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.confirm ? 'text' : 'password'}
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswords.confirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword && (
                  <p className="text-xs text-red-600 mt-1">As senhas não correspondem</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !passwordData.currentPassword || !passwordData.newPassword || passwordData.newPassword !== passwordData.confirmPassword}
                className="flex items-center justify-center gap-2 w-full bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-5 h-5" />
                {loading ? 'Alterando...' : 'Alterar Senha'}
              </button>
            </form>
          )}

          {activeTab === 'notifications' && preferences && (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-slate-800 mb-3">Canais de Notificação</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.enable_popup}
                      onChange={(e) => setPreferences({ ...preferences, enable_popup: e.target.checked })}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">Notificações popup no sistema</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.enable_email}
                      onChange={(e) => setPreferences({ ...preferences, enable_email: e.target.checked })}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">Notificações por e-mail</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.enable_whatsapp}
                      onChange={(e) => setPreferences({ ...preferences, enable_whatsapp: e.target.checked })}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">Notificações por WhatsApp</span>
                  </label>
                </div>
              </div>

              {preferences.enable_popup && (
                <div>
                  <h3 className="font-semibold text-slate-800 mb-3">Posição dos Popups</h3>
                  <select
                    value={preferences.popup_position}
                    onChange={(e) => setPreferences({ ...preferences, popup_position: e.target.value as any })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="top-right">Superior Direita</option>
                    <option value="top-left">Superior Esquerda</option>
                    <option value="bottom-right">Inferior Direita</option>
                    <option value="bottom-left">Inferior Esquerda</option>
                    <option value="center">Centro</option>
                  </select>
                </div>
              )}

              <div>
                <h3 className="font-semibold text-slate-800 mb-3">Alertas de Prazo</h3>
                <p className="text-sm text-slate-600 mb-2">
                  Ser notificado quando faltarem (em horas):
                </p>
                <div className="flex gap-2 flex-wrap">
                  {[1, 3, 6, 12, 24, 48].map(hours => (
                    <label key={hours} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences.deadline_reminder_hours.includes(hours)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setPreferences({
                              ...preferences,
                              deadline_reminder_hours: [...preferences.deadline_reminder_hours, hours].sort((a, b) => a - b)
                            });
                          } else {
                            setPreferences({
                              ...preferences,
                              deadline_reminder_hours: preferences.deadline_reminder_hours.filter(h => h !== hours)
                            });
                          }
                        }}
                        className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">{hours}h</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-3 cursor-pointer p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <input
                    type="checkbox"
                    checked={preferences.mute_notifications}
                    onChange={(e) => setPreferences({ ...preferences, mute_notifications: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                  />
                  <div>
                    <span className="block font-medium text-slate-800">Silenciar todas as notificações</span>
                    <span className="text-sm text-slate-600">Você não receberá nenhuma notificação</span>
                  </div>
                </label>
              </div>

              <button
                onClick={handlePreferencesUpdate}
                disabled={loading}
                className="flex items-center justify-center gap-2 w-full bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                {loading ? 'Salvando...' : 'Salvar Preferências'}
              </button>
            </div>
          )}

          {activeTab === 'admin' && (
            <div className="space-y-6">
              <AdminSetup />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
