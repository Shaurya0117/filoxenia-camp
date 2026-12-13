import React, { useState, useEffect } from 'react';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import {
  Sun,
  Plus,
  Users,
  CheckCircle2,
  Trash2,
  Loader2,
  Sparkles,
  Trees,
  Waves,
  Flame,
  Heart,
} from 'lucide-react';

const TYPE_META = {
  waterfront: { label: 'Waterfront', badge: 'bg-sky-50 text-sky-700 border-sky-200', icon: Waves },
  trail: { label: 'Mountain Trail', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Trees },
  campfire: { label: 'Campfire', badge: 'bg-amber-50 text-amber-800 border-amber-200', icon: Flame },
  postcard: { label: 'Parent Postcard', badge: 'bg-rose-50 text-rose-700 border-rose-200', icon: Heart },
  general: { label: 'Camp Update', badge: 'bg-slate-100 text-slate-700 border-slate-200', icon: Sun },
};

const ATTENDANCE_STATUSES = [
  { id: 'present', label: 'Present', chip: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { id: 'activity', label: 'At Activity', chip: 'bg-sky-100 text-sky-800 border-sky-300' },
  { id: 'infirmary', label: 'Infirmary', chip: 'bg-amber-100 text-amber-800 border-amber-300' },
  { id: 'absent', label: 'Absent', chip: 'bg-rose-100 text-rose-800 border-rose-300' },
];

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [groups, setGroups] = useState([]);
  const [campers, setCampers] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filterType, setFilterType] = useState('all');
  const [posting, setPosting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    activity_type: 'waterfront',
    description: '',
    group_id: '',
    period_id: '',
  });

  // Attendance Roll Call state
  const [rollGroupId, setRollGroupId] = useState('');
  const [rollSession, setRollSession] = useState('morning');
  const [rollMap, setRollMap] = useState({});
  const [savingRoll, setSavingRoll] = useState(false);

  const fetchAll = async () => {
    try {
      const [actRes, attRes, grpRes, cmpRes, perRes] = await Promise.allSettled([
        api.get('/activities'),
        api.get('/activities/attendance'),
        api.get('/groups'),
        api.get('/campers'),
        api.get('/periods'),
      ]);

      if (actRes.status === 'fulfilled' && Array.isArray(actRes.value.data)) {
        setActivities(actRes.value.data);
      }
      if (attRes.status === 'fulfilled' && Array.isArray(attRes.value.data)) {
        setAttendance(attRes.value.data);
      }
      if (grpRes.status === 'fulfilled' && Array.isArray(grpRes.value.data)) {
        setGroups(grpRes.value.data);
        if (!rollGroupId && grpRes.value.data.length > 0) {
          setRollGroupId(String(grpRes.value.data[0].id));
        }
      }
      if (cmpRes.status === 'fulfilled') {
        const list = cmpRes.value.data?.campers || cmpRes.value.data || [];
        setCampers(Array.isArray(list) ? list : []);
      }
      if (perRes.status === 'fulfilled') {
        const pList = Array.isArray(perRes.value.data) ? perRes.value.data : perRes.value.data?.periods || [];
        setPeriods(pList);
      }
    } catch {
      toast.error('Failed to load camp activities');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const selectedGroup = groups.find((g) => String(g.id) === String(rollGroupId)) || null;
  const rollCampers =
    selectedGroup && Array.isArray(selectedGroup.members) && selectedGroup.members.length > 0
      ? selectedGroup.members.map((m) => m.camper).filter(Boolean)
      : campers;

  useEffect(() => {
    const initial = {};
    rollCampers.forEach((c) => {
      initial[c.id] = rollMap[c.id] || 'present';
    });
    if (Object.keys(initial).length > 0 && Object.keys(rollMap).length === 0) {
      setRollMap(initial);
    }
  }, [rollGroupId, campers.length, groups.length]);

  const handlePostActivity = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) return;
    setPosting(true);
    try {
      const res = await api.post('/activities', {
        ...form,
        group_id: form.group_id || null,
        period_id: form.period_id || null,
      });
      setActivities((prev) => [res.data, ...prev]);
      setForm({ title: '', activity_type: 'waterfront', description: '', group_id: '', period_id: '' });
      toast.success('Activity posted to staff & parent feeds!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to post activity');
    } finally {
      setPosting(false);
    }
  };

  const handleDeletePost = async (id) => {
    try {
      await api.delete(`/activities/${id}`);
      setActivities((prev) => prev.filter((a) => a.id !== id));
      toast.success('Post removed');
    } catch {
      toast.error('Failed to remove post');
    }
  };

  const handleSaveRollCall = async () => {
    if (rollCampers.length === 0) {
      toast.error('No campers available in this group');
      return;
    }
    setSavingRoll(true);
    try {
      const records = rollCampers.map((c) => ({
        camper_id: c.id,
        status: rollMap[c.id] || 'present',
        notes: `${rollSession} roll call`,
      }));
      const res = await api.post('/activities/attendance', {
        group_id: rollGroupId || null,
        session_type: rollSession,
        records,
      });
      const added = Array.isArray(res.data) ? res.data : [];
      setAttendance((prev) => [...added, ...prev]);
      toast.success(`Saved ${rollSession} roll call for ${records.length} camper(s)!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save attendance');
    } finally {
      setSavingRoll(false);
    }
  };

  const visibleActivities =
    filterType === 'all' ? activities : activities.filter((a) => a.activity_type === filterType);

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-2 text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Daily Activities &amp; Roll Call...
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-2.5">
            <Sun className="w-7 h-7 text-amber-500" /> Activities &amp; Daily Attendance
          </h1>
          <p className="text-gray-500 mt-1">
            Post daily camp moments for parents, read incoming Type Garden postcards, and log cabin roll call.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Daily Camp Feed & Postcard Composer */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handlePostActivity} className="bg-white rounded-2xl border p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3f7d4e]" /> Post Daily Camp Moment
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Activity title (e.g. Cove Kayaking Session)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="px-3.5 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
              <select
                value={form.activity_type}
                onChange={(e) => setForm({ ...form, activity_type: e.target.value })}
                className="px-3.5 py-2.5 border rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="waterfront">Waterfront &amp; Kayaking</option>
                <option value="trail">Mountainfoot Trail</option>
                <option value="campfire">Evening Campfire</option>
                <option value="general">General Camp Update</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={form.group_id}
                onChange={(e) => setForm({ ...form, group_id: e.target.value })}
                className="px-3.5 py-2.5 border rounded-lg text-sm bg-white outline-none"
              >
                <option value="">All Cabins / Groups</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Group {g.group_number} {g.leader_name ? `— ${g.leader_name}` : ''}
                  </option>
                ))}
              </select>
              <select
                value={form.period_id}
                onChange={(e) => setForm({ ...form, period_id: e.target.value })}
                className="px-3.5 py-2.5 border rounded-lg text-sm bg-white outline-none"
              >
                <option value="">All 2026 Periods</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              required
              rows={2}
              placeholder="Share what the campers explored today (visible on Parent Portal Camp Moments)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/30"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={posting}
                className="px-5 py-2.5 rounded-lg bg-[#3f7d4e] hover:bg-[#336640] text-white text-sm font-semibold flex items-center gap-2 transition disabled:opacity-50"
              >
                {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Publish Moment
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-gray-900">Recent Feed &amp; Family Postcards</h2>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'waterfront', 'trail', 'campfire', 'postcard'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize transition ${
                      filterType === t ? 'bg-[#1a2b4c] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {visibleActivities.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">No activity updates recorded for this filter yet.</p>
            ) : (
              <div className="space-y-3">
                {visibleActivities.map((item) => {
                  const meta = TYPE_META[item.activity_type] || TYPE_META.general;
                  const Icon = meta.icon;
                  return (
                    <div key={item.id} className="p-4 rounded-xl border bg-gray-50/70 flex justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.badge}`}>
                            <Icon className="w-3 h-3" /> {meta.label}
                          </span>
                          {item.group && (
                            <span className="text-xs font-medium text-gray-500">Group {item.group.group_number}</span>
                          )}
                          <span className="text-xs text-gray-400">
                            {item.posted_at ? new Date(item.posted_at).toLocaleString() : ''}
                          </span>
                        </div>
                        <h3 className="font-semibold text-gray-900 text-sm">{item.title}</h3>
                        <p className="text-xs text-gray-600 leading-relaxed">{item.description}</p>
                        {item.author?.name && (
                          <p className="text-[11px] text-gray-400">Posted by {item.author.name}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(item.id)}
                        className="text-gray-400 hover:text-red-500 self-start p-1.5 rounded-lg hover:bg-red-50 transition"
                        aria-label="Delete post"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Daily Cabin Roll Call */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" /> Cabin Roll Call
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase">Cabin / Group</label>
                <select
                  value={rollGroupId}
                  onChange={(e) => setRollGroupId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="">All Campers</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      Group {g.group_number}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase">Session</label>
                <select
                  value={rollSession}
                  onChange={(e) => setRollSession(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {rollCampers.length === 0 ? (
                <p className="text-xs text-gray-500 py-4">No campers assigned to this cabin yet.</p>
              ) : (
                rollCampers.map((c) => {
                  const curStatus = rollMap[c.id] || 'present';
                  return (
                    <div key={c.id} className="p-3 rounded-xl border bg-gray-50 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-gray-900">
                          {c.first_name} {c.last_name}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {ATTENDANCE_STATUSES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setRollMap((prev) => ({ ...prev, [c.id]: st.id }))}
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition ${
                              curStatus === st.id
                                ? st.chip
                                : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-100'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveRollCall}
              disabled={savingRoll || rollCampers.length === 0}
              className="w-full py-2.5 rounded-lg bg-[#1a2b4c] hover:bg-[#0f1930] text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {savingRoll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Save Roll Call
            </button>
          </div>

          <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Recent Attendance Logs</h3>
            {attendance.length === 0 ? (
              <p className="text-xs text-gray-500">No roll calls logged yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {attendance.slice(0, 12).map((row) => (
                  <div key={row.id} className="flex items-center justify-between text-xs py-2 border-b last:border-b-0">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {row.camper ? `${row.camper.first_name} ${row.camper.last_name}` : `Camper #${row.camper_id}`}
                      </p>
                      <p className="text-gray-400">
                        {row.session_type} · {row.date ? new Date(row.date).toLocaleDateString() : 'Today'}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
