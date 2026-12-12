import React, { useState, useEffect } from 'react';
import { Search, Plus, AlertTriangle, CheckCircle2, X, Loader2 } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [campers, setCampers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchIncidents = async () => {
    try {
      setLoading(true);
      const res = await api.get('/incidents');
      setIncidents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error('Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  const fetchCampers = async () => {
    try {
      const res = await api.get('/campers?limit=200');
      setCampers(Array.isArray(res.data) ? res.data : res.data?.campers || []);
    } catch (err) {
      console.error('Failed to load campers');
    }
  };

  useEffect(() => {
    fetchIncidents();
    fetchCampers();
  }, []);

  const handleLogIncident = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.target);
    const payload = {
      camper_id: formData.get('camper_id') || null,
      type: formData.get('type'),
      description: formData.get('description'),
      action_taken: formData.get('action_taken'),
    };
    try {
      await api.post('/incidents', payload);
      toast.success('Incident logged successfully!');
      setShowModal(false);
      fetchIncidents();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to log incident');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = incidents.filter((inc) => {
    const q = search.toLowerCase();
    if (!q) return true;
    const camperName = inc.camper ? `${inc.camper.first_name} ${inc.camper.last_name}`.toLowerCase() : 'general';
    return (
      camperName.includes(q) ||
      (inc.type || '').toLowerCase().includes(q) ||
      (inc.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-900">
            <AlertTriangle className="text-amber-500 w-8 h-8" />
            Incidents Archive
          </h1>
          <p className="text-gray-500 mt-2">Track camper incidents, medical events, and actions taken.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="bg-[#1a2b4c] hover:bg-[#0f1930] text-white px-6 py-3 rounded-xl transition flex items-center gap-2 font-medium shadow-sm"
        >
          <Plus className="w-5 h-5" /> Log Incident
        </button>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b bg-gray-50 flex flex-wrap gap-3 items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">Recent Logs ({filtered.length})</h2>
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search incidents..."
              className="pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#1a2b4c] outline-none"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-4 font-semibold text-gray-600">Date</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Camper</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Type</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Description</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan="5" className="p-6 text-center text-gray-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading incidents...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-6 text-center text-gray-500">No incidents found</td>
                </tr>
              ) : (
                filtered.map((inc) => (
                  <tr key={inc.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 font-medium">
                      {new Date(inc.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">
                      {inc.camper ? `${inc.camper.first_name} ${inc.camper.last_name}` : 'General'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          inc.type === 'Medical' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {inc.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 max-w-xs truncate">{inc.description}</td>
                    <td className="px-6 py-4">
                      <span className="flex items-center gap-1 text-green-600 font-medium text-sm">
                        <CheckCircle2 className="w-4 h-4" /> {inc.action_taken ? 'Action Logged' : 'Recorded'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="p-5 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900">Log New Incident</h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 rounded-full hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleLogIncident} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700">Camper (optional)</label>
                <select name="camper_id" className="mt-1 w-full p-2.5 border rounded-lg bg-gray-50">
                  <option value="">General / Facility</option>
                  {campers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.first_name} {c.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700">Incident Type</label>
                <select required name="type" className="mt-1 w-full p-2.5 border rounded-lg bg-gray-50">
                  <option value="Medical">Medical</option>
                  <option value="Behavioral">Behavioral</option>
                  <option value="Safety">Safety / Equipment</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700">Description</label>
                <textarea required name="description" rows={3} className="mt-1 w-full p-2.5 border rounded-lg bg-gray-50" placeholder="What happened?" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700">Action Taken</label>
                <input name="action_taken" type="text" className="mt-1 w-full p-2.5 border rounded-lg bg-gray-50" placeholder="First aid, parent notified, etc." />
              </div>
              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-5 py-2 rounded-lg bg-[#1a2b4c] text-white font-semibold disabled:opacity-50">
                  {submitting ? 'Saving...' : 'Save Incident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
