import React, { useState, useEffect } from 'react';
import { Bot, Send, User, Sparkles } from 'lucide-react';
import api from '../../lib/api';

export default function AiAssistant() {
  const [snapshot, setSnapshot] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am your Filoxenia Operations Assistant. Ask me about current camper counts, open 2026 periods, recorded payments, incident logs, or drafting a parent reminder.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      api.get('/campers'),
      api.get('/periods'),
      api.get('/registrations'),
      api.get('/payments'),
      api.get('/incidents'),
    ]).then(([c, p, r, pay, inc]) => {
      const campers =
        c.status === 'fulfilled'
          ? Array.isArray(c.value.data)
            ? c.value.data
            : c.value.data?.campers || []
          : [];
      const periods =
        p.status === 'fulfilled'
          ? Array.isArray(p.value.data)
            ? p.value.data
            : p.value.data?.periods || []
          : [];
      const registrations = r.status === 'fulfilled' && Array.isArray(r.value.data) ? r.value.data : [];
      const payments = pay.status === 'fulfilled' && Array.isArray(pay.value.data) ? pay.value.data : [];
      const incidents = inc.status === 'fulfilled' && Array.isArray(inc.value.data) ? inc.value.data : [];
      setSnapshot({ campers, periods, registrations, payments, incidents });
    });
  }, []);

  const buildReply = (prompt) => {
    const q = prompt.toLowerCase();
    if (!snapshot) {
      return 'Still syncing live camp records. Try asking again in a moment!';
    }

    const { campers, periods, registrations, payments, incidents } = snapshot;

    if (q.includes('camper') || q.includes('enroll') || q.includes('how many')) {
      const names = campers.slice(0, 5).map((c) => `${c.first_name} ${c.last_name}`).join(', ');
      return `There are currently ${campers.length} registered camper(s) and ${registrations.length} session enrollment(s).${names ? ` Recent campers: ${names}.` : ''}`;
    }

    if (q.includes('period') || q.includes('season') || q.includes('capacity')) {
      const list = periods
        .map((p) => {
          const count = registrations.filter((r) => r.period_id === p.id).length;
          return `${p.name} (${count}/${p.capacity} enrolled, €${p.price})`;
        })
        .join(' · ');
      return periods.length > 0
        ? `Active 2026 periods (${periods.length}): ${list}.`
        : 'No camp periods are configured yet.';
    }

    if (q.includes('payment') || q.includes('revenue') || q.includes('balance') || q.includes('money')) {
      const total = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      return `Recorded payments total €${total.toLocaleString()} across ${payments.length} transaction(s).`;
    }

    if (q.includes('incident') || q.includes('medical') || q.includes('safety')) {
      return incidents.length > 0
        ? `There are ${incidents.length} logged incident(s). Latest: ${incidents[0].type} — ${incidents[0].description}`
        : 'Zero incidents are currently logged in the archive.';
    }

    if (q.includes('email') || q.includes('draft') || q.includes('parent')) {
      return 'Draft for Parents:\n\n"Dear Filoxenia Families, please make sure your camper\'s medical record is submitted ahead of arrival and keep your digital check-in code ready at the Aegean Gulf gate. Opening Ceremony begins Aug 15 at 7:00 PM!"';
    }

    return `Live Camp Summary: ${campers.length} campers, ${periods.length} active periods, ${registrations.length} registrations, €${payments.reduce((s, p) => s + Number(p.amount || 0), 0).toLocaleString()} recorded payments, and ${incidents.length} logged incident(s). Ask about "campers", "periods", "payments", "incidents", or "draft email".`;
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'assistant', content: buildReply(userMessage.content) }]);
      setLoading(false);
    }, 250);
  };

  return (
    <div className="p-8 h-[calc(100vh-32px)] flex flex-col">
      <div className="mb-6 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#3f7d4e]" />
            Camp Assistant
          </h2>
          <p className="text-muted-foreground">Instant live insights across campers, periods, payments, and safety</p>
        </div>
      </div>

      <div className="flex-1 bg-card border rounded-xl shadow-sm flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-4 ${msg.role === 'assistant' ? '' : 'flex-row-reverse'}`}>
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === 'assistant' ? 'bg-[#3f7d4e]/15 text-[#3f7d4e]' : 'bg-primary/10 text-primary'
                }`}
              >
                {msg.role === 'assistant' ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
              </div>
              <div
                className={`max-w-[75%] p-4 rounded-xl text-sm whitespace-pre-line ${
                  msg.role === 'assistant' ? 'bg-muted/50 rounded-tl-none' : 'bg-primary text-primary-foreground rounded-tr-none'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#3f7d4e]/15 text-[#3f7d4e] flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div className="p-4 rounded-xl bg-muted/50 rounded-tl-none text-sm text-muted-foreground">Thinking...</div>
            </div>
          )}
        </div>
        <div className="p-4 border-t bg-muted/20 shrink-0">
          <form onSubmit={handleSend} className="relative">
            <input
              type="text"
              className="w-full pl-4 pr-12 py-3 rounded-lg border bg-white focus:ring-2 focus:ring-[#3f7d4e] focus:outline-none"
              placeholder="Ask about campers, periods, payments, incidents, or draft a parent email..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="absolute right-2 top-2 p-2 bg-[#3f7d4e] text-white rounded-md hover:bg-[#336640] disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
