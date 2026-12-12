import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle, AlertCircle, FilePlus, X, Loader2 } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function FireProtection() {
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchChecks = async () => {
    try {
      setLoading(true);
      const res = await api.get('/safety');
      setChecks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error('Failed to load safety checks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChecks();
  }, []);

  const handleCreateInspection = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.target);
    try {
      await api.post('/safety', {
        area: formData.get('area'),
        status: formData.get('status'),
        notes: formData.get('notes'),
      });
      toast.success('Safety inspection recorded!');
      setShowModal(false);
      fetchChecks();
    } catch (err) {
      toast.error('Failed to record inspection');
    } finally {
      setSubmitting(false);
    }
  };

  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const pendingCount = checks.filter((c) => c.status !== 'pass').length;
  const complianceRate = checks.length > 0 ? Math.round((passedCount / checks.length) * 100) : 100;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-red-100">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-900">
            <ShieldCheck className="text-red-500 w-8 h-8" />
            Fire Protection &amp; Safety
          </h1>
          <p className="text-gray-500 mt-2">Manage safety checks, fire equipment status, and compliance logs.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-xl transition flex items-center gap-2 font-medium shadow-sm"
        >
          <FilePlus className="w-5 h-5" /> New Inspection
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-6 rounded-2xl border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-gray-500 font-medium">Checks Passed</p>
            <h3 className="text-2xl font-bold text-gray-900">
              {passedCount} / {checks.length}
            </h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-gray-500 font-medium">Compliance Rate</p>
            <h3 className="text-2xl font-bold text-gray-900">{complianceRate}%</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border shadow-sm border-amber-200 flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-gray-500 font-medium">Pending Actions</p>
            <h3 className="text-2xl font-bold text-gray-900">{pendingCount}</h3>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b bg-gray-50">
          <h2 className="text-xl font-bold text-gray-800">Recent Safety Checks</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-4 font-semibold text-gray-600">Date</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Location</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Notes</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Inspector</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan="5" className="p-6 text-center text-gray-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading safety checks...
                  </td>
                </tr>
              ) : checks.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-6 text-center text-gray-500">No safety checks found</td>
                </tr>
              ) : (
                checks.map((chk) => (
                  <tr key={chk.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 font-medium">
                      {new Date(chk.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">{chk.area}</td>
                    <td className="px-6 py-4 text-gray-700">{chk.notes || 'General Inspection'}</td>
                    <td className="px-6 py-4 text-gray-600">{chk.inspector?.name || 'Staff'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          chk.status === 'pass' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {(chk.status || 'pass').toUpperCase()}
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
              <h2 className="text-xl font-bold text-gray-900">New Safety Inspection</h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 rounded-full hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleCreateInspection} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700">Camp Area / Cabin</label>
                <input required name="area" type="text" placeholder="e.g. Dining Hall Kitchen" className="mt-1 w-full p-2.5 border rounded-lg bg-gray-50" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700">Inspection Result</label>
                <select required name="status" className="mt-1 w-full p-2.5 border rounded-lg bg-gray-50">
                  <option value="pass">Pass</option>
                  <option value="action_needed">Action Needed</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700">Notes</label>
                <textarea name="notes" rows={3} placeholder="Extinguisher pressure gauge verified..." className="mt-1 w-full p-2.5 border rounded-lg bg-gray-50" />
              </div>
              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-5 py-2 rounded-lg bg-red-500 text-white font-semibold disabled:opacity-50">
                  {submitting ? 'Saving...' : 'Save Inspection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
