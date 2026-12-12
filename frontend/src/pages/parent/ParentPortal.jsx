import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import toast from 'react-hot-toast';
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
} from 'lucide-react';
import mainBg from '../../assets/main-bg.jpg';
import NotificationsTicker from '../../components/NotificationsTicker';

export default function ParentPortal() {
  const { user, logout } = useAuth();
  const [children, setChildren] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedMedicalCamper, setSelectedMedicalCamper] = useState(null);
  const [selectedDetailCamper, setSelectedDetailCamper] = useState(null);
  const [medicalSubmitting, setMedicalSubmitting] = useState(false);
  const [submittedMedicalIds, setSubmittedMedicalIds] = useState({});
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showSeasonsModal, setShowSeasonsModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const firstName = (user?.name || 'Parent').split(' ')[0];

  const fetchPortalData = async () => {
    try {
      const [campersRes, periodsRes, regsRes] = await Promise.allSettled([
        api.get('/campers'),
        api.get('/periods'),
        api.get('/registrations'),
      ]);

      if (campersRes.status === 'fulfilled') {
        const list = campersRes.value.data?.campers || campersRes.value.data || [];
        setChildren(Array.isArray(list) ? list.slice(0, 6) : []);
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
        setSelectedMedicalCamper(null);
        setSelectedDetailCamper(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const getCamperRegistration = (camperId) =>
    registrations.find((r) => r.camper_id === camperId) || null;

  const getAgeLabel = (dob) => {
    if (!dob) return '';
    const years = Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return years > 0 && years < 25 ? `${years} yrs` : '';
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
    } catch (err) {
      toast.error('Failed to submit medical record');
    } finally {
      setMedicalSubmitting(false);
    }
  };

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
          <nav className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-white/70 backdrop-blur-xl border border-black/10 shadow-sm">
            <Link
              to="/"
              className="px-4 py-1.5 rounded-full text-sm font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5 transition"
            >
              Home
            </Link>
            <span className="px-4 py-1.5 rounded-full text-sm font-semibold bg-white text-[#161616] shadow-sm">
              Parent Portal
            </span>
            <button
              type="button"
              onClick={() => setShowSeasonsModal(true)}
              className="px-4 py-1.5 rounded-full text-sm font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5 transition"
            >
              2026 Seasons
            </button>
            <a
              href="mailto:contact@filoxenia.com"
              className="px-4 py-1.5 rounded-full text-sm font-medium text-[#161616]/65 hover:text-[#161616] hover:bg-black/5 transition"
            >
              Contact
            </a>
          </nav>

          {/* User Chip & Actions */}
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white/75 backdrop-blur-xl border border-white/80 shadow-sm">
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
              className="w-10 h-10 rounded-full bg-white/80 hover:bg-white border border-black/10 text-[#161616] flex items-center justify-center shadow-sm transition hover:scale-105"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle mobile menu"
              className="md:hidden w-10 h-10 rounded-full bg-white/80 border border-black/10 text-[#161616] flex items-center justify-center shadow-sm"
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
                setShowSeasonsModal(true);
              }}
              className="text-left px-3 py-2 rounded-xl hover:bg-black/5"
            >
              2026 Seasons
            </button>
            <a
              href="mailto:contact@filoxenia.com"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-black/5"
            >
              Contact Camp Office
            </a>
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
              Manage your campers&apos; seasonal enrollments, submit medical clearances, and follow upcoming arrival dates at Filoxenia.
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
                onClick={() => setShowSeasonsModal(true)}
                className="bg-white/85 hover:bg-white text-[#161616] border border-black/10 px-5 py-3 rounded-full text-sm font-medium shadow-sm transition flex items-center gap-1.5"
              >
                View 2026 Periods <ArrowUpRight className="w-4 h-4 text-[#3f7d4e]" />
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
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#161616]/50">Seasons</p>
              <p className="text-2xl font-bold text-[#161616] mt-0.5">{periods.length || 5}</p>
              <p className="text-[11px] text-[#161616]/60 font-medium">2026 periods</p>
            </div>
            <div className="bg-white/85 backdrop-blur-xl border border-white/90 rounded-2xl px-4 py-3.5 shadow-[0_14px_30px_-18px_rgba(15,23,42,0.28)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#161616]/50">Next Event</p>
              <p className="text-2xl font-bold text-[#161616] mt-0.5">Aug 15</p>
              <p className="text-[11px] text-[#161616]/60 font-medium">Opening Night</p>
            </div>
          </div>
        </section>

        {/* Main Bento Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 opacity-0-start animate-fade-in-up delay-300">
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
                  <p className="text-xs text-[#161616]/55 mt-1">Profiles, session codes, and health clearances</p>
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
                  const age = getAgeLabel(child.dob);
                  const initials = `${(child.first_name || 'C')[0]}${(child.last_name || '')[0] || ''}`.toUpperCase();
                  const medicalSaved = Boolean(submittedMedicalIds[child.id]);

                  return (
                    <div
                      key={child.id}
                      className="rounded-2xl bg-white/95 border border-black/[0.06] p-4 sm:p-5 hover:border-[#3f7d4e]/35 hover:shadow-md transition-all"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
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
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {medicalSaved && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Form Saved
                            </span>
                          )}
                          <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wider bg-[#3f7d4e]/15 text-[#3f7d4e] border border-[#3f7d4e]/20">
                            {reg?.status ? reg.status.toUpperCase() : 'ENROLLED'}
                          </span>
                        </div>
                      </div>

                      {reg && (
                        <div className="mb-3.5 px-3 py-2 rounded-xl bg-[#efefee]/75 text-xs text-[#161616]/75 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            Session: <strong className="text-[#161616]">{reg.period?.name || '2026 Session'}</strong>
                          </span>
                          {reg.registration_code && (
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white border border-black/10">
                              {reg.registration_code}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDetailCamper(child)}
                          className="py-2.5 px-3 rounded-xl bg-[#efefee]/85 hover:bg-[#e5e5e3] text-[#161616] text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2"
                        >
                          <ClipboardList className="w-4 h-4 text-[#161616]/70" /> Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMedicalCamper(child)}
                          className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-700 text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2"
                        >
                          <Stethoscope className="w-4 h-4" /> Medical Form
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
                Questions about periods, dietary needs, or cabin requests?
              </h3>
              <p className="text-xs text-white/70 mt-2 leading-relaxed">
                Our camp coordinators and medical staff review parent updates daily before arrival.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <a
                  href="mailto:contact@filoxenia.com"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#161616] text-xs font-semibold hover:bg-white/90 transition"
                >
                  <Mail className="w-3.5 h-3.5" /> contact@filoxenia.com
                </a>
                <button
                  type="button"
                  onClick={() => setShowSeasonsModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition"
                >
                  All 2026 Periods
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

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

      {/* Camper Details Modal */}
      {selectedDetailCamper && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedDetailCamper(null);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden text-[#161616]">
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
            <div className="p-6 space-y-3.5 text-sm">
              <div className="flex justify-between py-2 border-b border-black/5">
                <span className="text-[#161616]/55 font-medium">Date of Birth</span>
                <span className="font-semibold">{new Date(selectedDetailCamper.dob).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-black/5">
                <span className="text-[#161616]/55 font-medium">Gender</span>
                <span className="font-semibold">{selectedDetailCamper.gender || 'Not specified'}</span>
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
                <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#3f7d4e]/15 text-[#3f7d4e]">ENROLLED</span>
              </div>
            </div>
            <div className="p-6 bg-[#efefee]/50 border-t flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedDetailCamper(null)}
                className="px-5 py-2.5 rounded-full text-sm font-medium text-gray-600 hover:bg-black/5 transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const camper = selectedDetailCamper;
                  setSelectedDetailCamper(null);
                  setSelectedMedicalCamper(camper);
                }}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#3f7d4e] text-white hover:bg-[#336640] transition"
              >
                Update Medical Form
              </button>
            </div>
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
