import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Notification, NotificationPreferences } from '../lib/supabase';
import { X, Clock, ExternalLink } from 'lucide-react';

export default function NotificationPopup() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const { member, user } = useAuth();

  useEffect(() => {
    if (member) {
      loadPreferences();
      const unsubscribe = subscribeToNotifications();
      return () => { unsubscribe?.(); };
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

    if (created) {
      setPreferences(created);
    }
  }

  function subscribeToNotifications() {
    if (!member) return;

    const channel = supabase
      .channel('popup_notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `member_id=eq.${member.id}`
        },
        (payload) => {
          const newNotification = payload.new as Notification;

          if (preferences?.enable_popup && !preferences?.mute_notifications) {
            setNotifications(prev => [...prev, newNotification]);

            setTimeout(() => {
              setNotifications(prev => prev.filter(n => n.id !== newNotification.id));
            }, 10000);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  function dismissNotification(id: string) {
    setDismissedIds(prev => new Set([...prev, id]));
    setNotifications(prev => prev.filter(n => n.id !== id));
  }

  async function snoozeNotification(id: string, minutes: number) {
    dismissNotification(id);
  }

  async function openTask(notification: Notification) {
    if (notification.related_task_id) {
      dismissNotification(notification.id);
    }
  }

  const visibleNotifications = notifications.filter(n => !dismissedIds.has(n.id));

  if (!preferences?.enable_popup || preferences?.mute_notifications || visibleNotifications.length === 0) {
    return null;
  }

  const positionClasses = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'center': 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
  };

  const position = positionClasses[preferences?.popup_position || 'top-right'];

  return (
    <div className={`fixed ${position} z-[100] space-y-3 max-w-sm w-full pointer-events-none`}>
      {visibleNotifications.map((notification, index) => {
        const typeConfig = {
          task_assigned: { icon: '📋', bg: 'bg-blue-50', border: 'border-blue-400', text: 'text-blue-800' },
          deadline_near: { icon: '⏰', bg: 'bg-orange-50', border: 'border-orange-400', text: 'text-orange-800' },
          task_overdue: { icon: '⚠️', bg: 'bg-red-50', border: 'border-red-400', text: 'text-red-800' },
          task_completed: { icon: '✅', bg: 'bg-green-50', border: 'border-green-400', text: 'text-green-800' },
          comment_added: { icon: '💬', bg: 'bg-purple-50', border: 'border-purple-400', text: 'text-purple-800' }
        };

        const config = typeConfig[notification.type];

        return (
          <div
            key={notification.id}
            className={`pointer-events-auto ${config.bg} border-l-4 ${config.border} rounded-lg shadow-lg p-4 animate-slide-in-right`}
            style={{
              animation: `slideInRight 0.3s ease-out ${index * 0.1}s both`
            }}
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl flex-shrink-0">{config.icon}</span>

              <div className="flex-1 min-w-0">
                <h4 className={`font-semibold ${config.text} mb-1`}>
                  {notification.title}
                </h4>
                <p className="text-sm text-slate-700 mb-3">
                  {notification.message}
                </p>

                <div className="flex items-center gap-2 flex-wrap">
                  {notification.related_task_id && (
                    <button
                      onClick={() => openTask(notification)}
                      className="flex items-center gap-1 text-xs bg-white/80 hover:bg-white px-3 py-1.5 rounded transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Abrir tarefa
                    </button>
                  )}

                  <button
                    onClick={() => snoozeNotification(notification.id, 30)}
                    className="flex items-center gap-1 text-xs bg-white/80 hover:bg-white px-3 py-1.5 rounded transition-colors"
                  >
                    <Clock className="w-3 h-3" />
                    Adiar 30min
                  </button>
                </div>
              </div>

              <button
                onClick={() => dismissNotification(notification.id)}
                className="flex-shrink-0 p-1 hover:bg-black/5 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}

      <style>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
