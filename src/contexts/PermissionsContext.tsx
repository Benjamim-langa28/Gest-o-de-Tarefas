import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { Permission } from '../lib/supabase';

type PermissionsContextType = {
  permissions: Permission[];
  loading: boolean;
  isAdmin: boolean;
  hasPermission: (code: string) => boolean;
  hasAnyPermission: (codes: string[]) => boolean;
  hasAllPermissions: (codes: string[]) => boolean;
  refreshPermissions: () => Promise<void>;
};

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined);

const ADMIN_EMAILS = [
  'frederico.vicente@multisis-mz.com',
  'paulo.borges@multisis-mz.com',
  'benjamim.langa@multisis-mz.com',
  'jlm@multisis-mz.com'
];

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadPermissions();
    } else {
      setPermissions([]);
      setIsAdmin(false);
      setLoading(false);
    }
  }, [user]);

  async function loadPermissions() {
    if (!user) return;

    setLoading(true);
    try {
      const isAdminUser = ADMIN_EMAILS.includes(user.email || '');
      setIsAdmin(isAdminUser);

      if (isAdminUser) {
        const { data: allPerms } = await supabase
          .from('permissions')
          .select('*');

        if (allPerms) {
          setPermissions(allPerms);
        }
      } else {
        const { data, error } = await supabase.rpc('get_user_permissions', {
          p_user_id: user.id
        });

        if (!error && data) {
          setPermissions(data.map((p: any) => ({
            id: '',
            code: p.permission_code,
            name: p.permission_name,
            category: p.category,
            created_at: ''
          })));
        }
      }
    } catch (error) {
      console.error('Error loading permissions:', error);
    } finally {
      setLoading(false);
    }
  }

  function hasPermission(code: string): boolean {
    if (isAdmin) return true;
    return permissions.some(p => p.code === code);
  }

  function hasAnyPermission(codes: string[]): boolean {
    if (isAdmin) return true;
    return codes.some(code => hasPermission(code));
  }

  function hasAllPermissions(codes: string[]): boolean {
    if (isAdmin) return true;
    return codes.every(code => hasPermission(code));
  }

  async function refreshPermissions() {
    await loadPermissions();
  }

  return (
    <PermissionsContext.Provider
      value={{
        permissions,
        loading,
        isAdmin,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        refreshPermissions
      }}
    >
      {children}
    </PermissionsContext.Provider>
  );
}

export function usePermissions() {
  const context = useContext(PermissionsContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return context;
}
