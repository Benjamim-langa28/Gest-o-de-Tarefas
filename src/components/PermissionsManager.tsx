import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Role, Permission, RoleWithPermissions, TeamMember } from '../lib/supabase';
import { Shield, Users, Save, Plus, CreditCard as Edit2, Trash2, Copy } from 'lucide-react';

export default function PermissionsManager() {
  const [roles, setRoles] = useState<RoleWithPermissions[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [rolesRes, permissionsRes, membersRes] = await Promise.all([
      supabase.from('roles').select('*').order('name'),
      supabase.from('permissions').select('*').order('category, name'),
      supabase.from('team_members').select('*').order('name')
    ]);

    if (rolesRes.data) {
      const rolesWithPerms = await Promise.all(
        rolesRes.data.map(async (role) => {
          const { data: rolePerms } = await supabase
            .from('role_permissions')
            .select('permission_id')
            .eq('role_id', role.id);

          const permIds = rolePerms?.map(rp => rp.permission_id) || [];
          const perms = permissionsRes.data?.filter(p => permIds.includes(p.id)) || [];

          return { ...role, permissions: perms };
        })
      );
      setRoles(rolesWithPerms);
    }

    if (permissionsRes.data) setPermissions(permissionsRes.data);
    if (membersRes.data) setMembers(membersRes.data);

    setLoading(false);
  }

  async function togglePermission(roleId: string, permissionId: string, has: boolean) {
    if (has) {
      await supabase
        .from('role_permissions')
        .delete()
        .eq('role_id', roleId)
        .eq('permission_id', permissionId);
    } else {
      await supabase
        .from('role_permissions')
        .insert({ role_id: roleId, permission_id: permissionId });
    }

    loadData();
  }

  const permissionsByCategory = permissions.reduce((acc, perm) => {
    if (!acc[perm.category]) acc[perm.category] = [];
    acc[perm.category].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  const categoryLabels = {
    tasks: 'Tarefas',
    users: 'Usuários',
    reports: 'Relatórios',
    system: 'Sistema'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-500">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Gestão de Permissões</h2>
        <p className="text-slate-600 mt-1">Controle quem pode fazer o quê no sistema</p>
      </div>

      <div className="grid lg:grid-cols-[300px_1fr] gap-6">
        <div className="space-y-3">
          <h3 className="font-semibold text-slate-800 mb-3">Funções</h3>
          {roles.map(role => (
            <button
              key={role.id}
              onClick={() => setSelectedRole(role.id)}
              className={`w-full text-left p-4 rounded-lg border transition-all ${
                selectedRole === role.id
                  ? 'bg-blue-50 border-blue-600'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="font-medium text-slate-800">{role.display_name}</h4>
                  {role.description && (
                    <p className="text-sm text-slate-600 mt-1">{role.description}</p>
                  )}
                  <p className="text-xs text-slate-500 mt-2">
                    {role.permissions?.length || 0} permissões
                  </p>
                </div>
                {role.is_system_role && (
                  <Shield className="w-4 h-4 text-blue-600 flex-shrink-0" />
                )}
              </div>
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          {selectedRole ? (
            (() => {
              const role = roles.find(r => r.id === selectedRole);
              if (!role) return null;

              return (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-slate-800">{role.display_name}</h3>
                      <p className="text-slate-600 mt-1">{role.description}</p>
                    </div>
                  </div>

                  {Object.entries(permissionsByCategory).map(([category, perms]) => (
                    <div key={category}>
                      <h4 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                        {categoryLabels[category as keyof typeof categoryLabels]}
                        <span className="text-xs text-slate-500 font-normal">
                          ({perms.filter(p => role.permissions?.some(rp => rp.id === p.id)).length}/{perms.length})
                        </span>
                      </h4>
                      <div className="space-y-2">
                        {perms.map(perm => {
                          const has = role.permissions?.some(rp => rp.id === perm.id) || false;
                          return (
                            <label
                              key={perm.id}
                              className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={has}
                                onChange={() => togglePermission(role.id, perm.id, has)}
                                disabled={role.is_system_role && role.name === 'admin'}
                                className="mt-0.5 w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                              />
                              <div className="flex-1">
                                <span className="text-sm font-medium text-slate-800">
                                  {perm.name}
                                </span>
                                {perm.description && (
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {perm.description}
                                  </p>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500">
              <Shield className="w-16 h-16 mb-4 opacity-30" />
              <p>Selecione uma função para gerenciar permissões</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
