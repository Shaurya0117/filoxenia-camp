import React, { useState, useEffect } from 'react';
import api from '../../lib/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Loader2 } from 'lucide-react';

export default function AnalyticsDashboard() {
  const [data, setData] = useState({ enrollments: [], revenue: [], occupancy: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const [periodsRes, regsRes, paymentsRes] = await Promise.allSettled([
          api.get('/periods'),
          api.get('/registrations'),
          api.get('/payments'),
        ]);

        const periods =
          periodsRes.status === 'fulfilled'
            ? Array.isArray(periodsRes.value.data)
              ? periodsRes.value.data
              : periodsRes.value.data?.periods || []
            : [];
        const regs =
          regsRes.status === 'fulfilled' && Array.isArray(regsRes.value.data)
            ? regsRes.value.data
            : [];
        const payments =
          paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value.data)
            ? paymentsRes.value.data
            : [];

        const orderedPeriods = [...periods].sort(
          (a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
        );

        const enrollments = orderedPeriods.map((p) => ({
          name: p.name.replace(' 2026', ''),
          count: regs.filter((r) => r.period_id === p.id).length,
        }));

        const revenueByPeriod = orderedPeriods.map((p) => {
          const periodRegIds = new Set(regs.filter((r) => r.period_id === p.id).map((r) => r.id));
          const amount = payments
            .filter((pay) => periodRegIds.has(pay.registration_id))
            .reduce((sum, pay) => sum + Number(pay.amount || 0), 0);
          return {
            name: p.name.replace(' 2026', ''),
            amount,
          };
        });

        const occupancy = orderedPeriods.map((p) => {
          const enrolled = regs.filter((r) => r.period_id === p.id).length;
          return {
            name: p.name,
            value: p.capacity > 0 ? Math.max(1, Math.round((enrolled / p.capacity) * 100)) : 0,
            enrolled,
            capacity: p.capacity,
          };
        });

        setData({ enrollments, revenue: revenueByPeriod, occupancy });
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  const COLORS = ['#1a2b4c', '#3f7d4e', '#eab308', '#f97316', '#6366f1'];

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-2 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading live analytics...
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h2>
          <p className="text-muted-foreground">Live overview of enrollments, recorded revenue, and capacity occupancy.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card p-6 border rounded-xl shadow-sm">
          <h3 className="font-semibold mb-4">Enrollments by Period</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.enrollments}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#1a2b4c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card p-6 border rounded-xl shadow-sm">
          <h3 className="font-semibold mb-4">Revenue by Period (€)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.revenue}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="amount" stroke="#3f7d4e" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card p-6 border rounded-xl shadow-sm md:col-span-2">
          <h3 className="font-semibold mb-4">Capacity Utilization by Period (%)</h3>
          {data.occupancy.length === 0 ? (
            <p className="text-sm text-muted-foreground py-10 text-center">No active periods available.</p>
          ) : (
            <div className="h-[300px] flex justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.occupancy}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={115}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, enrolled, capacity }) => `${name}: ${enrolled}/${capacity}`}
                  >
                    {data.occupancy.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
