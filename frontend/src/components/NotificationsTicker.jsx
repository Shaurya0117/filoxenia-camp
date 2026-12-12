import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { Megaphone, X } from 'lucide-react';

export default function NotificationsTicker() {
  const [notifications, setNotifications] = useState([]);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        if (res.data?.notifications?.length > 0) {
          setNotifications(res.data.notifications);
        }
      } catch (err) {
        // Silently ignore if notifications route is not enabled on older backend
      }
    };
    fetchNotifications();
  }, []);

  if (notifications.length === 0 || !visible) return null;

  const latest = notifications[0];

  return (
    <div className="bg-white/85 backdrop-blur-xl border border-white/90 text-[#161616] px-4 py-2.5 rounded-full flex items-center justify-between gap-3 mb-6 shadow-[0_12px_30px_-14px_rgba(15,23,42,0.22)] animate-fade-in">
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-7 h-7 rounded-full bg-[#3f7d4e]/15 text-[#3f7d4e] flex items-center justify-center flex-shrink-0">
          <Megaphone className="w-3.5 h-3.5" />
        </span>
        <p className="text-xs sm:text-sm truncate">
          <span className="font-semibold text-[#3f7d4e] mr-2">{latest.title}:</span>
          <span className="text-[#161616]/80">{latest.message}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="Dismiss announcement"
        className="w-6 h-6 rounded-full hover:bg-black/5 text-[#161616]/50 hover:text-[#161616] flex items-center justify-center flex-shrink-0 transition"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
