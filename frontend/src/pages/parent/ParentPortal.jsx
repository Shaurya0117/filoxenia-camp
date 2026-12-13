import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  User,
  Calendar,
  ClipboardList,
  Stethoscope,
  LogOut,
  Plus,
  X,
  Menu,
  Loader2,
  Sparkles,
  MapPin,
  Mail,
  CheckCircle2,
  ArrowUpRight,
  QrCode,
  CreditCard,
  Backpack,
  Copy,
  Download,
  Bot,
  Send,
  BellRing,
  Sun,
  Waves,
  Trees,
  Flame,
  Heart,
  Flower2,
  Edit3,
  XCircle,
} from 'lucide-react';
import mainBg from '../../assets/main-bg.jpg';
import NotificationsTicker from '../../components/NotificationsTicker';
import TypeGarden from '../../components/TypeGarden';
import QrPassModal from '../../components/QrPassModal';

const PACKING_ITEMS = [
  { id: 'swim', label: 'Swimwear & Aegean goggles' },
  { id: 'hiking', label: 'Mountainfoot hiking shoes' },
  { id: 'sun', label: 'Sunscreen (SPF 50) & sun hat' },
  { id: 'bottle', label: 'Refillable water bottle' },
  { id: 'towel', label: 'Beach towel & light bedding' },
  { id: 'torch', label: 'Flashlight for campfire nights' },
];

export default function ParentPortal() {
  const { user, logout } = useAuth();
  const [children, setChildren] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [payments, setPayments] = useState([]);
  const [balances, setBalances] = useState({});
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [activities, setActivities] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [activeView, setActiveView] = useState('overview'); // overview | moments | packing | billing
  const [selectedMedicalCamper, setSelectedMedicalCamper] = useState(null);
  const [selectedDetailCamper, setSelectedDetailCamper] = useState(null);
  const [selectedPassCamper, setSelectedPassCamper] = useState(null);
  const [editingDetails, setEditingDetails] = useState(false);
  const [editForm, setEditForm] = useState({
    contact_phone: '',
    address: '',
    father_name: '',
    mother_name: '',
    period_id: '',
    overnight_type: 'camp',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [cancellingReg, setCancellingReg] = useState(false);
  const [medicalSubmitting, setMedicalSubmitting] = useState(false);
  const [submittedMedicalIds, setSubmittedMedicalIds] = useState({});
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showSeasonsModal, setShowSeasonsModal] = useState(false);
  const [showAssistantModal, setShowAssistantModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [packingState, setPackingState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('filoxenia_packing_v1') || '{}');
    } catch {
      return {};
    }
  });

  const [assistantInput, setAssistantInput] = useState('');
  const [assistantMessages, setAssistantMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am your Filoxenia Parent Helper. Ask me about your camper check-in codes, session balances, packing essentials, or 2026 dates.',
    },
  ]);

  const firstName = (user?.name || 'Parent').split(' ')[0];

  const fetchPortalData = async () => {
    try {
      const [
        campersRes,
        periodsRes,
        regsRes,
        paymentsRes,
        medRes,
        remRes,
        actRes,
        attRes,
      ] = await Promise.allSettled([
        api.get('/campers'),
        api.get('/periods'),
        api.get('/registrations'),
        api.get('/payments'),
        api.get('/medical'),
        api.get('/notifications/reminders'),
        api.get('/activities'),
        api.get('/activities/attendance'),
      ]);

      let camperList = [];
      if (campersRes.status === 'fulfilled') {
        const list = campersRes.value.data?.campers || campersRes.value.data || [];
        camperList = Array.isArray(list) ? list : [];
        setChildren(camperList);
      } else {
        toast.error('Failed to load campers');
      }

      if (periodsRes.status === 'fulfilled') {
        const pList = periodsRes.value.data;
        setPeriods(Array.isArray(pList) ? pList : pList?.periods || []);
      }

      if (regsRes.status === 'fulfilled' && Array.isArray(regsRes.value.data)) {
        setRegistrations(regsRes.value.data);
      }

      if (paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value.data)) {
        setPayments(paymentsRes.value.data);
      }

      if (medRes.status === 'fulfilled' && Array.isArray(medRes.value.data)) {
        setMedicalRecords(medRes.value.data);
      }

      if (remRes.status === 'fulfilled') {
        setReminders(remRes.value.data?.reminders || []);
      }

      if (actRes.status === 'fulfilled' && Array.isArray(actRes.value.data)) {
        setActivities(actRes.value.data);
      }

      if (attRes.status === 'fulfilled' && Array.isArray(attRes.value.data)) {
        setAttendance(attRes.value.data);
      }

      if (camperList.length > 0) {
        const balEntries = await Promise.allSettled(
          camperList.map((c) => api.get(`/payments/camper/${c.id}/balance`))
        );
        const balMap = {};
        camperList.forEach((c, idx) => {
          if (balEntries[idx]?.status === 'fulfilled') {
            balMap[c.id] = balEntries[idx].value.data;
          }
        });
        setBalances(balMap);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const viteOverlay = document.querySelector('vite-error-overlay');
    if (viteOverlay) viteOverlay.remove();
    fetchPortalData();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowRegisterModal(false);
        setShowSeasonsModal(false);
        setShowAssistantModal(false);
        setSelectedMedicalCamper(null);
        setSelectedDetailCamper(null);
        setSelectedPassCamper(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const getCamperRegistration = (camperId) =>
    registrations.find((r) => r.camper_id === camperId) || null;

  const getCamperMedical = (camperId) =>
    medicalRecords.find((m) => m.camper_id === camperId) || null;

  const openCamperDetails = (child) => {
    const reg = getCamperRegistration(child.id);
    setSelectedDetailCamper(child);
    setEditingDetails(false);
    setEditForm({
      contact_phone: child.contact_phone || '',
      address: child.address || '',
      father_name: child.father_name || '',
      mother_name: child.mother_name || '',
      period_id: reg?.period_id ? String(reg.period_id) : '',
      overnight_type: reg?.overnight_type || 'camp',
    });
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!selectedDetailCamper) return;
    setSavingEdit(true);
    try {
      await api.put(`/campers/${selectedDetailCamper.id}`, {
        contact_phone: editForm.contact_phone,
        address: editForm.address,
        father_name: editForm.father_name,
        mother_name: editForm.mother_name,
      });
      const reg = getCamperRegistration(selectedDetailCamper.id);
      if (reg && (editForm.period_id || editForm.overnight_type)) {
        await api.put(`/registrations/${reg.id}/parent`, {
          period_id: editForm.period_id ? Number(editForm.period_id) : undefined,
          overnight_type: editForm.overnight_type,
        });
      }
      toast.success('Camper profile & registration updated!');
      setEditingDetails(false);
      setSelectedDetailCamper(null);
      fetchPortalData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update registration details');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCancelRegistration = async (reg) => {
    if (!reg) return;
    if (!window.confirm('Cancel this camper registration for the selected 2026 period?')) return;
    setCancellingReg(true);
    try {
      await api.put(`/registrations/${reg.id}/cancel`);
      toast.success('Registration cancelled.');
      setSelectedDetailCamper(null);
      fetchPortalData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel registration');
    } finally {
      setCancellingReg(false);
    }
  };

  const handleSendPostcard = async (payload) => {
    try {
      const res = await api.post('/activities/postcard', payload);
      setActivities((prev) => [res.data, ...prev]);
      toast.success('Floral Type Garden postcard sent to cabin feed!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send postcard');
    }
  };

  const getAgeLabel = (dob) => {
    if (!dob) return '';
    const years = Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return years > 0 && years < 25 ? `${years} yrs` : '';
  };

  const togglePackingItem = (camperId, itemId) => {
    setPackingState((prev) => {
      const current = prev[camperId] || {};
      const next = {
        ...prev,
        [camperId]: { ...current, [itemId]: !current[itemId] },
      };
      localStorage.setItem('filoxenia_packing_v1', JSON.stringify(next));
      return next;
    });
  };

  const getPackedCount = (camperId) => {
    const map = packingState[camperId] || {};
    return PACKING_ITEMS.filter((item) => map[item.id]).length;
  };

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied pass code: ${code}`);
    } catch {
      toast.success(`Pass code: ${code}`);
    }
  };

  const downloadReceipt = (payment) => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('Filoxenia Camp Receipt', 14, 22);
    const camperName = payment.registration?.camper
      ? `${payment.registration.camper.first_name} ${payment.registration.camper.last_name}`
      : 'Filoxenia Camper';
    const dateStr = payment.payment_date ? new Date(payment.payment_date).toLocaleDateString() : 'N/A';

    const tableConfig = {
      startY: 30,
      head: [['Field', 'Details']],
      body: [
        ['Payment ID', String(payment.id)],
        ['Camper', camperName],
        ['Session', payment.registration?.period?.name || '2026 Session'],
        ['Amount', `€${Number(payment.amount || 0).toFixed(2)}`],
        ['Date', dateStr],
        ['Method', payment.method || 'Card'],
        ['Note', payment.note || '-'],
      ],
    };

    if (typeof autoTable === 'function') {
      autoTable(doc, tableConfig);
    } else if (typeof doc.autoTable === 'function') {
      doc.autoTable(tableConfig);
    }
    doc.save(`filoxenia-receipt-${payment.id}.pdf`);
  };

  const answerAssistant = (question) => {
    const q = question.toLowerCase();
    if (q.includes('balance') || q.includes('pay') || q.includes('price') || q.includes('fee')) {
      if (children.length === 0) return 'No campers are enrolled yet. Click "+ Enroll Camper" to view session fees.';
      return children
        .map((c) => {
          const bal = balances[c.id];
          if (!bal) return `${c.first_name}: balance not available yet.`;
          return `${c.first_name}: €${bal.totalPaid} paid of €${bal.totalDue} (€${bal.balance} remaining).`;
        })
        .join(' ');
    }
    if (q.includes('code') || q.includes('pass') || q.includes('check')) {
      const codes = children
        .map((c) => {
          const reg = getCamperRegistration(c.id);
          return reg?.registration_code ? `${c.first_name}: ${reg.registration_code}` : null;
        })
        .filter(Boolean);
      return codes.length > 0
        ? `Your arrival check-in pass codes: ${codes.join(' · ')}. Gates open 08:30 at the Aegean Gulf entrance.`
        : 'Once a camper registration is active, their check-in code appears on their camper card and Pass modal.';
    }
    if (q.includes('pack') || q.includes('bring')) {
      return `Pack: ${PACKING_ITEMS.map((i) => i.label).join(', ')}. Use the "Packing & Passes" tab to track each camper's bag.`;
    }
    if (q.includes('season') || q.includes('period') || q.includes('date') || q.includes('visit')) {
      return `2026 highlights: Opening Ceremony on Aug 15 (7:00 PM) and Parent Visiting Day on Aug 22 (10:00 AM). ${periods.length} camp periods are listed under "2026 Seasons".`;
    }
    return `You currently have ${children.length} camper profile(s) and ${periods.length} active 2026 period(s). Ask about "balance", "check-in code", "packing", or "dates"!`;
  };

  const handleAssistantSubmit = (e, preset) => {
    if (e) e.preventDefault();
    const prompt = (preset ?? assistantInput).trim();
    if (!prompt) return;
    setAssistantMessages((prev) => [
      ...prev,
      { role: 'user', content: prompt },
      { role: 'assistant', content: answerAssistant(prompt) },
    ]);
    if (!preset) setAssistantInput('');
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.target);
    const payload = {
      first_name: formData.get('first_name'),
      last_name: formData.get('last_name'),
      dob: formData.get('dob'),
      gender: formData.get('gender'),
      period_id: formData.get('period_id'),
    };

    try {
      await api.post('/campers/enroll', payload);
      toast.success('Camper enrolled successfully!');
      setShowRegisterModal(false);
      fetchPortalData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to enroll camper');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMedicalSubmit = async (e) => {
    e.preventDefault();
    setMedicalSubmitting(true);
    const formData = new FormData(e.target);
    const payload = {
      camper_id: selectedMedicalCamper.id,
      allergies: formData.get('allergies'),
      medications: formData.get('medications'),
      emergency_contact: formData.get('emergency_contact'),
      emergency_phone: formData.get('emergency_phone'),
    };

    try {
      await api.post('/medical', payload);
      setSubmittedMedicalIds((prev) => ({ ...prev, [selectedMedicalCamper.id]: true }));
      toast.success('Medical record submitted securely!');
      setSelectedMedicalCamper(null);
      fetchPortalData();
    } catch (err) {
      toast.error('Failed to submit medical record');
    } finally {
      setMedicalSubmitting(false);
    }
  };

  const childIds = new Set(children.map((c) => c.id));
  const parentPayments = payments.filter((p) => childIds.has(p.registration?.camper_id));
  const totalBalanceRemaining = Object.values(balances).reduce(
    (sum, b) => sum + Number(b?.balance || 0),
    0
  );

  return (
    <div className="min-h-screen relative font-sans text-[#161616] bg-[#efefee] overflow-x-hidden">
      {/* Scenic Filoxenia mountain & gulf background */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `url(${mainBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
        }}
      />
      {/* Editorial warm-ivory atmospheric veil for crisp contrast */}
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-[#efefee]/90 via-[#efefee]/60 to-[#161616]/25" />

      {/* Floating Header */}
      <header className="relative z-20 max-w-7xl mx-auto px-4 sm:px-8 pt-5 pb-3">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <svg viewBox="0 0 24 24" className="w-7 h-7 transition-transform group-hover:scale-105" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M12 22V10.5" fill="none" stroke="#161616" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M12 12.5C12 7.6 8.4 4.6 3.5 4.6c0 4.9 3.3 7.9 8.5 7.9z" fill="#3f7d4e" />
              <path d="M12 15.2c0-4.2 3-6.9 8.5-6.9 0 4.4-3.2 6.9-8.5 6.9z" fill="#161616" />
            </svg>
            <span
              className="text-2xl italic tracking-tight text-[#161616]"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Filoxenia
            </span>
          </Link>

          {/* Center Frosted Navigation Pill */}
          <nav className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-white/75 backdrop-blur-xl border border-black/10 shadow-sm">
            <Link
              to="/"
              className="px-3.5 py-1.5 rounded-full text-sm font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5 transition"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => setActiveView('overview')}
              className={`px-3.5 py-1.5 rounded-full text-sm transition ${
                activeView === 'overview'
                  ? 'font-semibold bg-white text-[#161616] shadow-sm'
                  : 'font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveView('moments')}
              className={`px-3.5 py-1.5 rounded-full text-sm transition ${
                activeView === 'moments'
                  ? 'font-semibold bg-white text-[#161616] shadow-sm'
                  : 'font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5'
              }`}
            >
              Camp Moments
            </button>
            <button
              type="button"
              onClick={() => setActiveView('packing')}
              className={`px-3.5 py-1.5 rounded-full text-sm transition ${
                activeView === 'packing'
                  ? 'font-semibold bg-white text-[#161616] shadow-sm'
                  : 'font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5'
              }`}
            >
              Packing &amp; Passes
            </button>
            <button
              type="button"
              onClick={() => setActiveView('billing')}
              className={`px-3.5 py-1.5 rounded-full text-sm transition ${
                activeView === 'billing'
                  ? 'font-semibold bg-white text-[#161616] shadow-sm'
                  : 'font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5'
              }`}
            >
              Billing &amp; Receipts
            </button>
            <button
              type="button"
              onClick={() => setShowSeasonsModal(true)}
              className="px-3.5 py-1.5 rounded-full text-sm font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5 transition"
            >
              2026 Seasons
            </button>
          </nav>

          {/* User Chip & Actions */}
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-xl border border-white/90 shadow-sm">
              <div className="w-7 h-7 rounded-full bg-[#3f7d4e] text-white text-xs font-bold flex items-center justify-center">
                {(user?.name || 'P').charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-[#161616]">{user?.name || 'Parent'}</span>
              {user?.isDemo && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#3f7d4e]/15 text-[#3f7d4e]">
                  Demo
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Sign out"
              className="w-10 h-10 rounded-full bg-white/85 hover:bg-white border border-black/10 text-[#161616] flex items-center justify-center shadow-sm transition hover:scale-105"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle mobile menu"
              className="md:hidden w-10 h-10 rounded-full bg-white/85 border border-black/10 text-[#161616] flex items-center justify-center shadow-sm"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden mt-3 p-4 rounded-3xl bg-white/95 backdrop-blur-xl border border-white shadow-xl flex flex-col gap-2 text-sm font-medium">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-black/5">
              Home
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('overview');
              }}
              className="text-left px-3 py-2 rounded-xl hover:bg-black/5"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('moments');
              }}
              className="text-left px-3 py-2 rounded-xl hover:bg-black/5"
            >
              Camp Moments
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('packing');
              }}
              className="text-left px-3 py-2 rounded-xl hover:bg-black/5"
            >
              Packing &amp; Passes
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('billing');
              }}
              className="text-left px-3 py-2 rounded-xl hover:bg-black/5"
            >
              Billing &amp; Receipts
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setShowSeasonsModal(true);
              }}
              className="text-left px-3 py-2 rounded-xl hover:bg-black/5"
            >
              2026 Seasons
            </button>
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-4 pb-14">
        <NotificationsTicker />

        {/* Editorial Welcome Hero + Quick Metrics */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 opacity-0-start animate-fade-in-up delay-100">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.12em] bg-[#3f7d4e]/15 text-[#3f7d4e] border border-[#3f7d4e]/20 mb-3">
              <Sparkles className="w-3 h-3" /> Parent Portal · Aegean Gulf, Greece
            </span>
            <h1 className="text-4xl sm:text-5xl text-[#161616] tracking-tight leading-[0.98]">
              <span
                className="italic font-normal mr-2.5"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Welcome back,
              </span>
              <span className="font-semibold">{firstName}</span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#161616]/75 leading-relaxed max-w-lg">
              Manage your campers&apos; enrollments, check-in passes, packing lists, medical clearances, and receipts in one calm space.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="bg-[#3f7d4e] hover:bg-[#336640] text-white px-6 py-3 rounded-full text-sm font-semibold shadow-lg shadow-[#3f7d4e]/25 transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Enroll Camper
              </button>
              <button
                type="button"
                onClick={() => setShowAssistantModal(true)}
                className="bg-white/85 hover:bg-white text-[#161616] border border-black/10 px-5 py-3 rounded-full text-sm font-medium shadow-sm transition flex items-center gap-2"
              >
                <Bot className="w-4 h-4 text-[#3f7d4e]" /> Ask Camp Assistant
              </button>
              <button
                type="button"
                onClick={() => setShowSeasonsModal(true)}
                className="bg-white/75 hover:bg-white text-[#161616] border border-black/10 px-4 py-3 rounded-full text-sm font-medium shadow-sm transition flex items-center gap-1"
              >
                2026 Periods <ArrowUpRight className="w-4 h-4 text-[#3f7d4e]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  document.getElementById('type-garden-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-white/75 hover:bg-white text-[#161616] border border-black/10 px-4 py-3 rounded-full text-sm font-medium shadow-sm transition flex items-center gap-1.5"
              >
                <Flower2 className="w-4 h-4 text-[#3f7d4e]" /> Type Garden
              </button>
            </div>
          </div>

          {/* Compact Glass KPI Chips */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:w-auto">
            <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-2xl px-4 py-3.5 shadow-[0_14px_30px_-18px_rgba(15,23,42,0.28)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#161616]/50">Campers</p>
              <p className="text-2xl font-bold text-[#161616] mt-0.5">{children.length}</p>
              <p className="text-[11px] text-[#3f7d4e] font-medium">Active profiles</p>
            </div>
            <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-2xl px-4 py-3.5 shadow-[0_14px_30px_-18px_rgba(15,23,42,0.28)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#161616]/50">Balance Due</p>
              <p className="text-2xl font-bold text-[#161616] mt-0.5">€{Math.max(0, totalBalanceRemaining)}</p>
              <p className="text-[11px] text-[#161616]/60 font-medium">Across sessions</p>
            </div>
            <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-2xl px-4 py-3.5 shadow-[0_14px_30px_-18px_rgba(15,23,42,0.28)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#161616]/50">Next Event</p>
              <p className="text-2xl font-bold text-[#161616] mt-0.5">Aug 15</p>
              <p className="text-[11px] text-[#161616]/60 font-medium">Opening Night</p>
            </div>
          </div>
        </section>

        {/* VIEW 1: OVERVIEW */}
        {activeView === 'overview' && (
          <div className="space-y-6 opacity-0-start animate-fade-in-up delay-300">
            {reminders.length > 0 && (
              <div className="bg-amber-50/90 backdrop-blur-xl border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-sm">
                <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm mb-2.5">
                  <BellRing className="w-4 h-4 text-amber-600" />
                  <span>Action Reminders ({reminders.length})</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {reminders.map((rem) => {
                    const targetCamper = children.find((c) => c.id === rem.camper_id);
                    return (
                      <div
                        key={rem.id}
                        className="bg-white/95 border border-amber-200/70 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#161616]">{rem.title}</p>
                          <p className="text-[#161616]/65 mt-0.5">{rem.message}</p>
                        </div>
                        {rem.category === 'medical' && targetCamper && (
                          <button
                            type="button"
                            onClick={() => setSelectedMedicalCamper(targetCamper)}
                            className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold whitespace-nowrap transition"
                          >
                            Update Form
                          </button>
                        )}
                        {rem.category === 'payment' && (
                          <button
                            type="button"
                            onClick={() => setActiveView('billing')}
                            className="px-3 py-1.5 rounded-full bg-[#3f7d4e]/15 hover:bg-[#3f7d4e]/25 text-[#3f7d4e] font-semibold whitespace-nowrap transition"
                          >
                            View Balance
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: Your Campers */}
            <div className="lg:col-span-7 bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-6 shadow-[0_24px_54px_-24px_rgba(15,23,42,0.28)]">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#3f7d4e]/15 text-[#3f7d4e] flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h2
                      className="text-2xl italic text-[#161616] leading-none"
                      style={{ fontFamily: "'Instrument Serif', serif" }}
                    >
                      Your Campers
                    </h2>
                    <p className="text-xs text-[#161616]/55 mt-1">Profiles, check-in passes, balances, and health forms</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(true)}
                  className="text-xs font-semibold px-3.5 py-2 rounded-full bg-black/5 hover:bg-black/10 text-[#161616] transition flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              <div className="space-y-3.5">
                {loading ? (
                  <div className="py-12 text-center text-[#161616]/60 flex justify-center items-center gap-2 text-sm">
                    <Loader2 className="w-5 h-5 animate-spin text-[#3f7d4e]" /> Loading camper profiles...
                  </div>
                ) : children.length === 0 ? (
                  <div className="text-center py-12 px-4 rounded-2xl bg-black/[0.03] border border-dashed border-black/10">
                    <p className="text-sm text-[#161616]/70 mb-4">You haven&apos;t registered any children yet.</p>
                    <button
                      type="button"
                      onClick={() => setShowRegisterModal(true)}
                      className="bg-[#3f7d4e] text-white px-5 py-2.5 rounded-full text-xs font-semibold hover:bg-[#336640] transition"
                    >
                      Enroll Your First Camper
                    </button>
                  </div>
                ) : (
                  children.map((child) => {
                    const reg = getCamperRegistration(child.id);
                    const bal = balances[child.id];
                    const med = getCamperMedical(child.id);
                    const age = getAgeLabel(child.dob);
                    const initials = `${(child.first_name || 'C')[0]}${(child.last_name || '')[0] || ''}`.toUpperCase();
                    const medicalSaved = Boolean(submittedMedicalIds[child.id]) || med?.status === 'parent_submitted';
                    const medicalCleared = med?.status === 'doctor_reviewed';
                    const packed = getPackedCount(child.id);

                    return (
                      <div
                        key={child.id}
                        className="rounded-2xl bg-white/95 border border-black/[0.06] p-4 sm:p-5 hover:border-[#3f7d4e]/35 hover:shadow-md transition-all"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-3.5">
                          <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-2xl bg-[#161616] text-white font-semibold text-sm flex items-center justify-center flex-shrink-0">
                              {initials}
                            </div>
                            <div>
                              <h3 className="text-base sm:text-lg font-semibold text-[#161616] leading-snug">
                                {child.first_name} {child.last_name}
                              </h3>
                              <p className="text-xs text-[#161616]/60 mt-0.5">
                                Born {new Date(child.dob).toLocaleDateString()}
                                {age ? ` · ${age}` : ''}
                                {child.gender ? ` · ${child.gender}` : ''}
                                {` · Packed ${packed}/${PACKING_ITEMS.length}`}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {medicalCleared ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" /> Cleared
                              </span>
                            ) : medicalSaved ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                <CheckCircle2 className="w-3 h-3" /> Awaiting Doctor
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                Medical Needed
                              </span>
                            )}
                            <span className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wider border ${
                              reg?.status === 'cancelled'
                                ? 'bg-gray-100 text-gray-500 border-gray-200'
                                : 'bg-[#3f7d4e]/15 text-[#3f7d4e] border-[#3f7d4e]/20'
                            }`}>
                              {reg?.status ? reg.status.toUpperCase() : 'ENROLLED'}
                            </span>
                          </div>
                        </div>

                        {(reg || bal) && (
                          <div className="mb-3.5 px-3 py-2 rounded-xl bg-[#efefee]/75 text-xs text-[#161616]/75 flex flex-wrap items-center justify-between gap-2">
                            <span>
                              {reg ? (
                                <>
                                  Session: <strong className="text-[#161616]">{reg.period?.name || '2026 Session'}</strong>
                                </>
                              ) : (
                                'No session selected'
                              )}
                              {bal && bal.totalDue > 0 && (
                                <span className="ml-2 text-[#161616]/65">
                                  · Balance: <strong className="text-[#161616]">€{Math.max(0, bal.balance)}</strong>
                                </span>
                              )}
                            </span>
                            {reg?.registration_code && (
                              <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white border border-black/10">
                                {reg.registration_code}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => openCamperDetails(child)}
                            className="py-2.5 px-2.5 rounded-xl bg-[#efefee]/85 hover:bg-[#e5e5e3] text-[#161616] text-xs font-semibold transition flex items-center justify-center gap-1.5"
                          >
                            <ClipboardList className="w-3.5 h-3.5 text-[#161616]/70" /> Details
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedPassCamper(child)}
                            className="py-2.5 px-2.5 rounded-xl bg-[#3f7d4e]/15 hover:bg-[#3f7d4e]/20 text-[#3f7d4e] text-xs font-semibold transition flex items-center justify-center gap-1.5"
                          >
                            <QrCode className="w-3.5 h-3.5" /> Check-In Pass
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedMedicalCamper(child)}
                            className="py-2.5 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-700 text-xs font-semibold transition flex items-center justify-center gap-1.5"
                          >
                            <Stethoscope className="w-3.5 h-3.5" /> Medical
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right 5 Cols: Schedule + Camp Desk */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-6 shadow-[0_24px_54px_-24px_rgba(15,23,42,0.28)]">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-700 flex items-center justify-center">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h2
                        className="text-2xl italic text-[#161616] leading-none"
                        style={{ fontFamily: "'Instrument Serif', serif" }}
                      >
                        Upcoming Events
                      </h2>
                      <p className="text-xs text-[#161616]/55 mt-1">Key dates at the Aegean Gulf camp</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-2xl bg-white/95 border border-black/[0.06] p-4 flex items-center gap-4">
                    <div className="bg-[#3f7d4e]/15 text-[#3f7d4e] font-bold px-3 py-2.5 rounded-xl text-center min-w-[64px]">
                      <div className="text-[10px] uppercase tracking-widest">Aug</div>
                      <div className="text-xl leading-tight">15</div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#161616] text-sm sm:text-base">Opening Ceremony</h3>
                      <p className="text-xs text-[#161616]/60 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> Main Campfire Ring · 7:00 PM
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/95 border border-black/[0.06] p-4 flex items-center gap-4">
                    <div className="bg-amber-500/15 text-amber-800 font-bold px-3 py-2.5 rounded-xl text-center min-w-[64px]">
                      <div className="text-[10px] uppercase tracking-widest">Aug</div>
                      <div className="text-xl leading-tight">22</div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#161616] text-sm sm:text-base">Parent Visiting Day</h3>
                      <p className="text-xs text-[#161616]/60 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> Lakefront &amp; Cabins · 10:00 AM
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contrast Camp Concierge Card */}
              <div className="bg-[#161616]/90 backdrop-blur-xl border border-white/15 rounded-3xl p-6 text-white shadow-[0_24px_54px_-24px_rgba(15,23,42,0.45)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#86efac] mb-2">
                  Filoxenia Camp Desk
                </p>
                <h3
                  className="text-2xl italic font-normal leading-snug"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  Need packing checklists, payment receipts, or arrival help?
                </h3>
                <p className="text-xs text-white/70 mt-2 leading-relaxed">
                  Switch tabs above anytime or ask our instant Parent Helper about your registrations and balances.
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAssistantModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3f7d4e] text-white text-xs font-semibold hover:bg-[#336640] transition"
                  >
                    <Bot className="w-3.5 h-3.5" /> Ask Assistant
                  </button>
                  <a
                    href="mailto:contact@filoxenia.com"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#161616] text-xs font-semibold hover:bg-white/90 transition"
                  >
                    <Mail className="w-3.5 h-3.5" /> contact@filoxenia.com
                  </a>
                </div>
              </div>
            </div>
            </div>
          </div>
        )}

        {/* VIEW 1B: CAMP MOMENTS & ATTENDANCE */}
        {activeView === 'moments' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in-up">
            <div className="lg:col-span-7 bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-6 shadow-[0_24px_54px_-24px_rgba(15,23,42,0.28)] space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#3f7d4e]/15 text-[#3f7d4e] flex items-center justify-center">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-2xl italic text-[#161616] leading-none" style={{ fontFamily: "'Instrument Serif', serif" }}>
                    Daily Camp Moments &amp; Postcards
                  </h2>
                  <p className="text-xs text-[#161616]/55 mt-1">Updates shared by Filoxenia counselors &amp; your floral cabin notes</p>
                </div>
              </div>

              {activities.length === 0 ? (
                <p className="text-sm text-[#161616]/65 py-6">No daily cabin moments posted yet.</p>
              ) : (
                <div className="space-y-3">
                  {activities.map((item) => {
                    const iconEl =
                      item.activity_type === 'waterfront' ? <Waves className="w-3.5 h-3.5 text-sky-600" /> :
                      item.activity_type === 'trail' ? <Trees className="w-3.5 h-3.5 text-emerald-600" /> :
                      item.activity_type === 'campfire' ? <Flame className="w-3.5 h-3.5 text-amber-600" /> :
                      item.activity_type === 'postcard' ? <Heart className="w-3.5 h-3.5 text-rose-600" /> :
                      <Sun className="w-3.5 h-3.5 text-[#3f7d4e]" />;
                    return (
                      <div key={item.id} className="rounded-2xl bg-white/95 border border-black/[0.06] p-4 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#efefee] text-[#161616]/75">
                            {iconEl} {item.activity_type || 'update'}
                          </span>
                          <span className="text-[11px] text-[#161616]/50">
                            {item.posted_at ? new Date(item.posted_at).toLocaleString() : ''}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#161616]">{item.title}</h3>
                        <p className="text-xs text-[#161616]/70 leading-relaxed">{item.description}</p>
                        {item.author?.name && (
                          <p className="text-[11px] text-[#3f7d4e] font-medium">Posted by {item.author.name}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-6 shadow-[0_24px_54px_-24px_rgba(15,23,42,0.28)] space-y-4">
              <div>
                <h2 className="text-2xl italic text-[#161616] leading-none" style={{ fontFamily: "'Instrument Serif', serif" }}>
                  Counselor Roll Call
                </h2>
                <p className="text-xs text-[#161616]/55 mt-1">Latest daily attendance check-ins for your campers</p>
              </div>
              {attendance.length === 0 ? (
                <p className="text-sm text-[#161616]/65 py-6">No roll call updates logged yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {attendance.map((rec) => (
                    <div key={rec.id} className="rounded-2xl bg-white/95 border border-black/[0.06] p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#161616]">
                          {rec.camper ? `${rec.camper.first_name} ${rec.camper.last_name}` : 'Camper'}
                        </p>
                        <p className="text-xs text-[#161616]/60 mt-0.5">
                          {rec.session_type || 'Morning'} · {rec.notes || 'Session check-in'}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-[#3f7d4e]/15 text-[#3f7d4e]">
                        {rec.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: PACKING & PASSES */}
        {activeView === 'packing' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
            {children.length === 0 ? (
              <div className="col-span-full bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-10 text-center">
                <p className="text-sm text-[#161616]/70 mb-4">Enroll a camper first to track packing items and access their Check-In Pass.</p>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(true)}
                  className="bg-[#3f7d4e] text-white px-6 py-2.5 rounded-full text-sm font-semibold"
                >
                  Enroll Camper
                </button>
              </div>
            ) : (
              children.map((child) => {
                const reg = getCamperRegistration(child.id);
                const packed = getPackedCount(child.id);
                const pct = Math.round((packed / PACKING_ITEMS.length) * 100);
                const passCode = reg?.registration_code || `FX-CAMPER-${child.id}`;

                return (
                  <div
                    key={child.id}
                    className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-6 shadow-[0_24px_54px_-24px_rgba(15,23,42,0.28)] space-y-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#3f7d4e]/15 text-[#3f7d4e] flex items-center justify-center">
                          <Backpack className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-[#161616]">
                            {child.first_name} {child.last_name}
                          </h3>
                          <p className="text-xs text-[#161616]/60">
                            {reg?.period?.name || '2026 Session'} · {packed} of {PACKING_ITEMS.length} packed ({pct}%)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(passCode)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/10 text-xs font-mono font-semibold text-[#161616] hover:bg-gray-50 transition"
                      >
                        <Copy className="w-3 h-3 text-[#3f7d4e]" /> {passCode}
                      </button>
                    </div>

                    <div className="w-full h-2 rounded-full bg-black/5 overflow-hidden">
                      <div
                        className="h-full bg-[#3f7d4e] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PACKING_ITEMS.map((item) => {
                        const checked = Boolean(packingState[child.id]?.[item.id]);
                        return (
                          <label
                            key={item.id}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition text-xs font-medium ${
                              checked
                                ? 'bg-[#3f7d4e]/10 border-[#3f7d4e]/30 text-[#161616]'
                                : 'bg-white/90 border-black/8 text-[#161616]/75 hover:bg-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePackingItem(child.id, item.id)}
                              className="accent-[#3f7d4e] w-4 h-4 rounded"
                            />
                            <span className={checked ? 'line-through opacity-75' : ''}>{item.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* VIEW 3: BILLING & RECEIPTS */}
        {activeView === 'billing' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {children.map((child) => {
                const bal = balances[child.id] || { totalDue: 0, totalPaid: 0, balance: 0 };
                return (
                  <div
                    key={child.id}
                    className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-5 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.25)]"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-[#161616]">
                        {child.first_name} {child.last_name}
                      </h3>
                      <CreditCard className="w-4 h-4 text-[#3f7d4e]" />
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#161616]/65">
                        <span>Session Fees</span>
                        <span className="font-semibold text-[#161616]">€{bal.totalDue}</span>
                      </div>
                      <div className="flex justify-between text-[#161616]/65">
                        <span>Total Paid</span>
                        <span className="font-semibold text-[#3f7d4e]">€{bal.totalPaid}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-black/8 text-sm font-bold text-[#161616]">
                        <span>Remaining</span>
                        <span>€{Math.max(0, bal.balance)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-3xl p-6 shadow-[0_24px_54px_-24px_rgba(15,23,42,0.28)]">
              <h2
                className="text-2xl italic text-[#161616] mb-4"
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Payment History &amp; PDF Receipts
              </h2>
              {parentPayments.length === 0 ? (
                <p className="text-sm text-[#161616]/65 py-6">
                  No recorded payments yet for your enrolled campers. Contact contact@filoxenia.com for payment updates.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-black/10 text-xs uppercase tracking-wider text-[#161616]/55">
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 pr-4">Camper</th>
                        <th className="py-3 pr-4">Method</th>
                        <th className="py-3 pr-4">Amount</th>
                        <th className="py-3 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {parentPayments.map((pay) => (
                        <tr key={pay.id}>
                          <td className="py-3 pr-4 text-[#161616]/75">
                            {pay.payment_date ? new Date(pay.payment_date).toLocaleDateString() : '-'}
                          </td>
                          <td className="py-3 pr-4 font-semibold text-[#161616]">
                            {pay.registration?.camper
                              ? `${pay.registration.camper.first_name} ${pay.registration.camper.last_name}`
                              : 'Camper'}
                          </td>
                          <td className="py-3 pr-4 uppercase text-xs font-semibold text-[#161616]/70">{pay.method}</td>
                          <td className="py-3 pr-4 font-bold text-[#3f7d4e]">€{Number(pay.amount).toFixed(2)}</td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => downloadReceipt(pay)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#161616] text-white text-xs font-semibold hover:bg-[#333] transition"
                            >
                              <Download className="w-3.5 h-3.5" /> PDF
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TYPE GARDEN — Botanical Studio below Parent Portal features */}
        <TypeGarden initialWord="FILOXENIA" campers={children} onSendPostcard={handleSendPostcard} />
      </main>

      {/* Scannable QR Check-In Pass & Printable Badge Modal */}
      {selectedPassCamper && (
        <QrPassModal
          camper={selectedPassCamper}
          registration={getCamperRegistration(selectedPassCamper.id)}
          onClose={() => setSelectedPassCamper(null)}
          onCopyCode={handleCopyCode}
        />
      )}

      {/* Parent Camp Assistant Modal */}
      {showAssistantModal && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAssistantModal(false);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden text-[#161616] flex flex-col max-h-[82vh]">
            <div className="p-5 border-b flex justify-between items-center bg-[#efefee]/70">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#3f7d4e] text-white flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    className="text-xl italic leading-none"
                    style={{ fontFamily: "'Instrument Serif', serif" }}
                  >
                    Filoxenia Parent Helper
                  </h2>
                  <p className="text-[11px] text-[#161616]/60 mt-0.5">Instant answers from your live camp portal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAssistantModal(false)}
                className="p-2 hover:bg-black/5 rounded-full transition"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {assistantMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                    msg.role === 'assistant'
                      ? 'bg-[#efefee] text-[#161616] mr-8'
                      : 'bg-[#3f7d4e] text-white ml-8'
                  }`}
                >
                  {msg.content}
                </div>
              ))}
              <div className="flex flex-wrap gap-1.5 pt-2">
                {['Check my balance', 'Show check-in codes', 'What should we pack?', '2026 dates'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAssistantSubmit(null, chip)}
                    className="px-3 py-1 rounded-full bg-black/5 hover:bg-black/10 text-xs font-medium text-[#161616]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={(e) => handleAssistantSubmit(e)} className="p-4 border-t flex gap-2">
              <input
                type="text"
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                placeholder="Ask about balances, packing, or passes..."
                className="flex-1 px-4 py-2.5 rounded-full border border-gray-200 text-sm outline-none focus:border-[#3f7d4e]"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-[#3f7d4e] text-white flex items-center justify-center hover:bg-[#336640] transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Camper Enrollment Modal */}
      {showRegisterModal && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRegisterModal(false);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-[#161616] border border-black/5">
            <div className="p-6 border-b sticky top-0 bg-white/95 backdrop-blur z-10 flex justify-between items-center">
              <div>
                <h2
                  className="text-2xl italic text-[#161616]"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  New Camper Registration
                </h2>
                <p className="text-[#161616]/60 text-xs mt-0.5">Enroll your child for Filoxenia Summer 2026</p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleRegisterSubmit} className="p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">First Name</label>
                  <input
                    required
                    name="first_name"
                    type="text"
                    placeholder="Sofia"
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#3f7d4e]/40 focus:border-[#3f7d4e] outline-none transition text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Last Name</label>
                  <input
                    required
                    name="last_name"
                    type="text"
                    placeholder="Papadopoulos"
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#3f7d4e]/40 focus:border-[#3f7d4e] outline-none transition text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Date of Birth</label>
                  <input
                    required
                    name="dob"
                    type="date"
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#3f7d4e]/40 focus:border-[#3f7d4e] outline-none transition text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Gender</label>
                  <select
                    required
                    name="gender"
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#3f7d4e]/40 focus:border-[#3f7d4e] outline-none transition text-sm"
                  >
                    <option value="">Select gender...</option>
                    <option value="Boy">Boy</option>
                    <option value="Girl">Girl</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Select Camp Period</label>
                <select
                  required
                  name="period_id"
                  className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#3f7d4e]/40 focus:border-[#3f7d4e] outline-none transition text-sm"
                >
                  <option value="">Choose a period...</option>
                  {periods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({new Date(p.start_date).toLocaleDateString()} – {new Date(p.end_date).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-4 border-t flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-full transition"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-2.5 bg-[#3f7d4e] hover:bg-[#336640] text-white text-sm font-semibold rounded-full shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Submitting...' : 'Submit Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Medical Form Modal */}
      {selectedMedicalCamper && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMedicalCamper(null);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-[#161616]">
            <div className="p-6 border-b sticky top-0 bg-rose-50/90 backdrop-blur z-10 flex justify-between items-center">
              <div>
                <h2
                  className="text-2xl italic text-rose-950 flex items-center gap-2"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  <Stethoscope className="w-5 h-5 text-rose-600" /> Medical Record
                </h2>
                <p className="text-rose-700 text-xs font-medium mt-0.5">
                  For {selectedMedicalCamper.first_name} {selectedMedicalCamper.last_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMedicalCamper(null)}
                className="p-2 hover:bg-rose-100 rounded-full transition text-rose-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleMedicalSubmit} className="p-6 sm:p-8 space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Allergies (if any)</label>
                <input
                  name="allergies"
                  type="text"
                  placeholder="e.g. Peanuts, Penicillin, None"
                  className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-rose-300 outline-none transition text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Current Medications</label>
                <input
                  name="medications"
                  type="text"
                  placeholder="e.g. Inhaler, None"
                  className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-rose-300 outline-none transition text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Emergency Contact Name</label>
                  <input
                    required
                    name="emergency_contact"
                    type="text"
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-rose-300 outline-none transition text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Emergency Phone</label>
                  <input
                    required
                    name="emergency_phone"
                    type="text"
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-rose-300 outline-none transition text-sm"
                  />
                </div>
              </div>
              <div className="pt-4 border-t flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedMedicalCamper(null)}
                  className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-full transition"
                  disabled={medicalSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={medicalSubmitting}
                  className="px-7 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-full shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                >
                  {medicalSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {medicalSubmitting ? 'Saving...' : 'Save Securely'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Camper Details / Edit & Cancel Modal */}
      {selectedDetailCamper && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedDetailCamper(null);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto text-[#161616]">
            <div className="p-6 border-b flex justify-between items-center bg-[#efefee]/70">
              <div>
                <h2
                  className="text-2xl italic text-[#161616]"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  {selectedDetailCamper.first_name} {selectedDetailCamper.last_name}
                </h2>
                <p className="text-xs text-[#161616]/60 mt-0.5">Camper Profile &amp; Registration</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailCamper(null)}
                className="p-2 hover:bg-black/5 rounded-full transition"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {editingDetails ? (
              <form onSubmit={handleSaveDetails} className="p-6 space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold uppercase text-[#161616]/60">Mother&apos;s Name</label>
                    <input
                      value={editForm.mother_name}
                      onChange={(e) => setEditForm({ ...editForm, mother_name: e.target.value })}
                      className="mt-1 w-full p-2.5 border rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#161616]/60">Father&apos;s Name</label>
                    <input
                      value={editForm.father_name}
                      onChange={(e) => setEditForm({ ...editForm, father_name: e.target.value })}
                      className="mt-1 w-full p-2.5 border rounded-xl text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold uppercase text-[#161616]/60">Emergency Phone</label>
                    <input
                      value={editForm.contact_phone}
                      onChange={(e) => setEditForm({ ...editForm, contact_phone: e.target.value })}
                      placeholder="+30 694..."
                      className="mt-1 w-full p-2.5 border rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#161616]/60">Camp Stay Option</label>
                    <select
                      value={editForm.overnight_type}
                      onChange={(e) => setEditForm({ ...editForm, overnight_type: e.target.value })}
                      className="mt-1 w-full p-2.5 border rounded-xl text-sm bg-white"
                    >
                      <option value="camp">Overnight Cabin Stay</option>
                      <option value="day">Day Camper Only</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#161616]/60">Home Address</label>
                  <input
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    className="mt-1 w-full p-2.5 border rounded-xl text-sm"
                  />
                </div>
                {getCamperRegistration(selectedDetailCamper.id) && (
                  <div>
                    <label className="text-xs font-bold uppercase text-[#161616]/60">Assigned Period</label>
                    <select
                      value={editForm.period_id}
                      onChange={(e) => setEditForm({ ...editForm, period_id: e.target.value })}
                      className="mt-1 w-full p-2.5 border rounded-xl text-sm bg-white"
                    >
                      {periods.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="pt-3 border-t flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingDetails(false)}
                    className="px-4 py-2 rounded-full text-sm font-medium text-gray-600 hover:bg-black/5"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-6 py-2 rounded-full text-sm font-semibold bg-[#3f7d4e] text-white hover:bg-[#336640] disabled:opacity-50"
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="p-6 space-y-3.5 text-sm">
                  <div className="flex justify-between py-2 border-b border-black/5">
                    <span className="text-[#161616]/55 font-medium">Date of Birth</span>
                    <span className="font-semibold">{new Date(selectedDetailCamper.dob).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-black/5">
                    <span className="text-[#161616]/55 font-medium">Gender</span>
                    <span className="font-semibold">{selectedDetailCamper.gender || 'Not specified'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-black/5">
                    <span className="text-[#161616]/55 font-medium">Emergency Phone</span>
                    <span className="font-semibold">{selectedDetailCamper.contact_phone || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-black/5">
                    <span className="text-[#161616]/55 font-medium">Address</span>
                    <span className="font-semibold text-right">{selectedDetailCamper.address || 'Not set'}</span>
                  </div>
                  {getCamperRegistration(selectedDetailCamper.id) && (
                    <>
                      <div className="flex justify-between py-2 border-b border-black/5">
                        <span className="text-[#161616]/55 font-medium">Session</span>
                        <span className="font-semibold">
                          {getCamperRegistration(selectedDetailCamper.id).period?.name || '2026 Session'}
                        </span>
                      </div>
                      {getCamperRegistration(selectedDetailCamper.id).registration_code && (
                        <div className="flex justify-between py-2 border-b border-black/5">
                          <span className="text-[#161616]/55 font-medium">Check-In Code</span>
                          <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-gray-100 font-semibold">
                            {getCamperRegistration(selectedDetailCamper.id).registration_code}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex justify-between py-2">
                    <span className="text-[#161616]/55 font-medium">Status</span>
                    <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#3f7d4e]/15 text-[#3f7d4e]">
                      {(getCamperRegistration(selectedDetailCamper.id)?.status || 'ENROLLED').toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="p-5 bg-[#efefee]/50 border-t flex flex-wrap items-center justify-between gap-2.5">
                  {getCamperRegistration(selectedDetailCamper.id) &&
                  getCamperRegistration(selectedDetailCamper.id).status !== 'cancelled' ? (
                    <button
                      type="button"
                      disabled={cancellingReg}
                      onClick={() => handleCancelRegistration(getCamperRegistration(selectedDetailCamper.id))}
                      className="px-4 py-2 rounded-full text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1.5 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {cancellingReg ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingDetails(true)}
                      className="px-4 py-2 rounded-full text-xs font-semibold bg-white border border-black/15 text-[#161616] hover:bg-gray-50 flex items-center gap-1.5 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Contacts
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const camper = selectedDetailCamper;
                        setSelectedDetailCamper(null);
                        setSelectedMedicalCamper(camper);
                      }}
                      className="px-5 py-2 rounded-full text-xs font-semibold bg-[#3f7d4e] text-white hover:bg-[#336640] transition"
                    >
                      Medical Form
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 2026 Seasons Modal */}
      {showSeasonsModal && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSeasonsModal(false);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto text-[#161616]">
            <div className="p-6 border-b sticky top-0 bg-white/95 backdrop-blur z-10 flex justify-between items-center">
              <div>
                <h2
                  className="text-2xl italic text-[#161616]"
                  style={{ fontFamily: "'Instrument Serif', serif" }}
                >
                  2026 Camp Periods
                </h2>
                <p className="text-xs text-[#161616]/60 mt-0.5">Available Filoxenia sessions and pricing</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSeasonsModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {periods.length === 0 ? (
                <p className="text-sm text-[#161616]/65 col-span-2 py-4">No active periods loaded yet.</p>
              ) : (
                periods.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-black/10 bg-[#efefee]/55 p-4 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#3f7d4e]/15 text-[#3f7d4e]">
                        {p.status || 'Active'}
                      </span>
                      {p.price && <span className="text-sm font-bold text-[#161616]">€{p.price}</span>}
                    </div>
                    <h3 className="font-semibold text-base text-[#161616] mt-1">{p.name}</h3>
                    <p className="text-xs text-[#161616]/65">
                      {new Date(p.start_date).toLocaleDateString()} – {new Date(p.end_date).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-[#161616]/60">
                      Capacity {p.capacity}
                      {p.early_bird_price ? ` · Early bird €${p.early_bird_price}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
            <div className="p-6 border-t bg-[#efefee]/40 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSeasonsModal(false)}
                className="px-5 py-2.5 rounded-full text-sm font-medium text-gray-600 hover:bg-black/5 transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSeasonsModal(false);
                  setShowRegisterModal(true);
                }}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#3f7d4e] text-white hover:bg-[#336640] transition"
              >
                Enroll a Camper
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
