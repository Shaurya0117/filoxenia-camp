import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { Users, Tent, DollarSign, Activity, Megaphone, Loader2, Trash2, ArrowUpRight, BellRing } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [stats, setStats] = useState({
    campers: 0,
    periods: 0,
    revenue: 0,
    incidents: 0,
  });
  const [chartData, setChartData] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);
  const [sendingReminders, setSendingReminders] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const [campersRes, periodsRes, paymentsRes, incidentsRes, regsRes, notifRes] =
        await Promise.allSettled([
          api.get('/campers'),
          api.get('/periods'),
          api.get('/payments'),
          api.get('/incidents'),
          api.get('/registrations'),
          api.get('/notifications'),
        ]);

      const campersPayload = campersRes.status === 'fulfilled' ? campersRes.value.data : {};
      const campersCount =
        campersPayload?.total ??
        (Array.isArray(campersPayload) ? campersPayload.length : campersPayload?.campers?.length || 0);

      const periodsList =
        periodsRes.status === 'fulfilled'
          ? Array.isArray(periodsRes.value.data)
            ? periodsRes.value.data
            : periodsRes.value.data?.periods || []
          : [];

      const paymentsList =
        paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value.data)
          ? paymentsRes.value.data
          : [];
      const totalRevenue = paymentsList.reduce((sum, p) => sum + Number(p.amount || 0), 0);

      const incidentsList =
        incidentsRes.status === 'fulfilled' && Array.isArray(incidentsRes.value.data)
          ? incidentsRes.value.data
          : [];

      const regsList =
        regsRes.status === 'fulfilled' && Array.isArray(regsRes.value.data)
          ? regsRes.value.data
          : [];

      const notifList =
        notifRes.status === 'fulfilled' && Array.isArray(notifRes.value.data?.notifications)
          ? notifRes.value.data.notifications
          : [];

      setStats({
        campers: campersCount,
        periods: periodsList.filter((p) => p.status === 'active').length || periodsList.length,
        revenue: totalRevenue,
        incidents: incidentsList.length,
      });
      setBroadcasts(notifList);

      if (periodsList.length > 0) {
        const orderedPeriods = [...periodsList].sort(
          (a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
        );
        setChartData(
          orderedPeriods.map((p) => ({
            name: p.name.replace(' 2026', ''),
            registrations: regsList.filter((r) => r.period_id === p.id).length,
          }))
        );
      } else {
        setChartData([{ name: 'Current', registrations: regsList.length }]);
      }
    } catch (error) {
      toast.error('Failed to load dashboard overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) return;
    setBroadcasting(true);
    try {
      await api.post('/notifications/broadcast', {
        title: broadcastTitle.trim(),
        message: broadcastMsg.trim(),
        type: 'broadcast',
      });
      toast.success('Broadcast sent to all parents!');
      setBroadcastTitle('');
      setBroadcastMsg('');
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send broadcast');
    } finally {
      setBroadcasting(false);
    }
  };

  const handleDeleteBroadcast = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setBroadcasts((prev) => prev.filter((item) => item.id !== id));
      toast.success('Announcement removed');
    } catch (err) {
      toast.error('Failed to delete announcement');
    }
  };

  const handleDispatchReminders = async () => {
    setSendingReminders(true);
    try {
      const res = await api.post('/notifications/reminders', { category: 'all' });
      toast.success(res.data?.message || 'Dispatched pending medical & payment reminders');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send reminders');
    } finally {
      setSendingReminders(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-2 text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Filoxenia Command Center...
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 opacity-0-start animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Overview</h1>
          <p className="text-gray-500 mt-1">Welcome to the Filoxenia Command Center.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDispatchReminders}
            disabled={sendingReminders}
            className="px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-sm font-medium hover:bg-amber-100 transition flex items-center gap-1.5 disabled:opacity-50"
          >
            {sendingReminders ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}
            Send Medical/Fee Reminders
          </button>
          <Link
            to="/admin/activities"
            className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition"
          >
            Activities &amp; Roll Call
          </Link>
          <Link
            to="/admin/checkin"
            className="px-4 py-2 rounded-lg bg-[#1a2b4c] text-white text-sm font-medium hover:bg-[#0f1930] transition"
          >
            Rapid Check-In
          </Link>
          <Link
            to="/admin/analytics"
            className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition"
          >
            Full Analytics
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          to="/admin/campers"
          title="Total Campers"
          value={stats.campers}
          icon={<Users className="w-5 h-5 text-blue-500" />}
          trend="View camper directory"
        />
        <StatCard
          to="/admin/periods"
          title="Active Periods"
          value={stats.periods}
          icon={<Tent className="w-5 h-5 text-emerald-600" />}
          trend="Manage 2026 sessions"
        />
        <StatCard
          to="/admin/payments"
          title="Payments Recorded"
          value={`€${stats.revenue.toLocaleString()}`}
          icon={<DollarSign className="w-5 h-5 text-green-500" />}
          trend="View payments & receipts"
        />
        <StatCard
          to="/admin/incidents"
          title="Logged Incidents"
          value={stats.incidents}
          icon={<Activity className="w-5 h-5 text-red-500" />}
          trend="Open incident archive"
        />
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Registrations by Period</h2>
            <p className="text-xs text-gray-500">Live enrollment counts across camp sessions</p>
          </div>
          <Link to="/admin/registrations" className="text-xs font-semibold text-[#1a2b4c] hover:underline flex items-center gap-1">
            Manage Registrations <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorReg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1a2b4c" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#1a2b4c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dy={10} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                itemStyle={{ color: '#1a2b4c', fontWeight: 'bold' }}
              />
              <Area type="monotone" dataKey="registrations" stroke="#1a2b4c" strokeWidth={3} fillOpacity={1} fill="url(#colorReg)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-amber-50 p-6 rounded-2xl shadow-sm border border-amber-100 space-y-5">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
          <div className="bg-amber-100 p-4 rounded-xl">
            <Megaphone className="w-8 h-8 text-amber-600" />
          </div>
          <div className="flex-1 w-full">
            <h2 className="text-lg font-bold text-amber-900 mb-1">Send a Broadcast</h2>
            <p className="text-sm text-amber-700 mb-4">Post an announcement that appears immediately on the Parent Portal.</p>
            <form onSubmit={handleBroadcast} className="flex flex-col md:flex-row gap-3">
              <input
                required
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                placeholder="Title (e.g. Bus Arriving)"
                className="px-4 py-2 rounded-lg border border-amber-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <input
                required
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="Message..."
                className="flex-1 px-4 py-2 rounded-lg border border-amber-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="submit"
                disabled={broadcasting}
                className="bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 px-6 rounded-lg transition disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {broadcasting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send'}
              </button>
            </form>
          </div>
        </div>

        {broadcasts.length > 0 && (
          <div className="pt-4 border-t border-amber-200/70 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Active Parent Portal Broadcasts</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {broadcasts.slice(0, 4).map((b) => (
                <div key={b.id} className="bg-white/90 border border-amber-200/80 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <span className="font-bold text-amber-950 mr-1.5">{b.title}:</span>
                    <span className="text-amber-900/80 truncate">{b.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteBroadcast(b.id)}
                    aria-label="Delete broadcast"
                    className="p-1.5 text-amber-700/70 hover:text-red-600 hover:bg-red-50 rounded-lg transition flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ to, title, value, icon, trend }) {
  return (
    <Link
      to={to}
      className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col hover:shadow-md hover:border-gray-200 transition-all group"
    >
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-sm font-semibold text-gray-500">{title}</h3>
        <div className="p-2 bg-gray-50 rounded-xl">{icon}</div>
      </div>
      <div className="text-3xl font-black text-gray-900 mb-1">{value}</div>
      <div className="text-xs font-medium text-gray-400 group-hover:text-[#1a2b4c] transition-colors flex items-center gap-1">
        {trend} <ArrowUpRight className="w-3 h-3" />
      </div>
    </Link>
  );
}
