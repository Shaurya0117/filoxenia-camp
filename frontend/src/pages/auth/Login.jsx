import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Tent,
  Loader2,
  User,
  ShieldCheck,
  CheckSquare,
  Sparkles,
  QrCode,
} from 'lucide-react';
import toast from 'react-hot-toast';
import mainBg from '../../assets/main-bg.jpg';
import Login3DScene from '../../components/Login3DScene';

const DEMO_ROLES = [
  {
    role: 'parent',
    label: 'Parent',
    person: 'Elena',
    icon: User,
  },
  {
    role: 'admin',
    label: 'Admin',
    person: 'Nikos',
    icon: ShieldCheck,
  },
  {
    role: 'staff',
    label: 'Staff',
    person: 'Maria',
    icon: CheckSquare,
  },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Interactive 3D perspective tilt state for the login glass card
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30 });
  const [scenePointer, setScenePointer] = useState({ x: 0, y: 0 });
  const cardRef = useRef(null);

  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();

  const redirectByRole = (userRole) => {
    if (['admin', 'staff', 'doctor', 'accountant'].includes(userRole)) {
      navigate('/admin/dashboard');
    } else if (userRole === 'parent') {
      navigate('/parent/dashboard');
    } else {
      navigate('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const user = await login(email, password);
      redirectByRole(user.role);
    } catch (err) {
      if (!err.response) {
        setError('Unable to reach server. If the backend is waking up, please wait ~30 seconds and try again.');
      } else {
        setError(err.response?.data?.error || 'Failed to login. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setDemoLoadingRole(role);
    setError(null);
    try {
      const user = await demoLogin(role);
      toast.success(
        user.isDemo
          ? `Demo Preview: signed in as ${user.name} (${user.role})`
          : `Signed in as ${user.name} (${user.role})`
      );
      redirectByRole(user.role);
    } catch (err) {
      if (!err.response) {
        setError('Unable to reach server for demo sign-in. Start the backend server or wait ~30 seconds if Render is waking up.');
      } else {
        setError(err.response?.data?.error || 'Demo sign-in failed. Please try again.');
      }
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handlePageMouseMove = (e) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    setScenePointer({ x: nx, y: ny });

    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const cy = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (cx >= -0.25 && cx <= 1.25 && cy >= -0.25 && cy <= 1.25) {
      const clampedX = Math.max(0, Math.min(1, cx));
      const clampedY = Math.max(0, Math.min(1, cy));
      setTilt({
        rx: (0.5 - clampedY) * 7,
        ry: (clampedX - 0.5) * 9,
        gx: Math.round(clampedX * 100),
        gy: Math.round(clampedY * 100),
      });
    } else {
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });
    }
  };

  const busy = loading || demoLoadingRole !== null;

  return (
    <div
      onMouseMove={handlePageMouseMove}
      onMouseLeave={() => {
        setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });
        setScenePointer({ x: 0, y: 0 });
      }}
      className="relative min-h-screen w-full flex items-center overflow-hidden font-sans bg-[#e8ede9]"
    >
      {/* Background scenic illustration with depth-parallax shift */}
      <div
        className="absolute inset-[-3%] pointer-events-none transition-transform duration-300 ease-out"
        style={{
          backgroundImage: `url(${mainBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'right center',
          transform: `translate3d(${(-scenePointer.x * 14).toFixed(1)}px, ${(-scenePointer.y * 10).toFixed(1)}px, 0) scale(1.03)`,
        }}
      />
      {/* Subtle radial depth vignette for richer 3D lighting contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 75% 45%, rgba(16, 40, 28, 0.22), rgba(15, 23, 42, 0.36) 75%)',
        }}
      />

      {/* Procedural 3D Torus Knot, Faceted Crystals & Gyroscope Rings */}
      <Login3DScene pointer={scenePointer} />

      {/* Top Left Logo */}
      <Link
        to="/"
        className="absolute top-6 md:top-8 left-6 md:left-12 z-30 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-md border border-white/80 shadow-md hover:scale-[1.03] transition"
      >
        <Tent className="w-6 h-6 text-[#3f7d4e]" />
        <span
          className="text-xl italic text-[#161616] tracking-tight"
          style={{ fontFamily: "'Instrument Serif', serif" }}
        >
          Filoxenia
        </span>
      </Link>

      {/* Top Right Navigation */}
      <div className="absolute top-6 md:top-8 right-6 md:right-12 z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 backdrop-blur-xl border border-white/90 text-[#161616] font-medium text-sm shadow-md">
        <span className="font-bold text-[#3f7d4e]">Sign In</span>
        <span className="opacity-35 mx-1">|</span>
        <Link to="/register" className="opacity-75 hover:opacity-100 transition-opacity">
          Sign Up
        </Link>
      </div>

      {/* Main Content Grid */}
      <div className="relative z-20 w-full max-w-6xl mx-auto px-5 sm:px-8 md:px-12 py-20 md:py-12 grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
        {/* Left: Interactive 3D Frosted Perspective Card */}
        <div className="lg:col-span-6 flex justify-center lg:justify-start" style={{ perspective: '1200px' }}>
          <div
            ref={cardRef}
            className="relative w-full max-w-md rounded-[30px] p-7 sm:p-8 border border-white/85 backdrop-blur-2xl transition-transform duration-200 ease-out"
            style={{
              background:
                'linear-gradient(145deg, rgba(255,255,255,0.92), rgba(246,248,246,0.84))',
              transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
              transformStyle: 'preserve-3d',
              boxShadow:
                '0 32px 70px -20px rgba(10, 20, 18, 0.45), 0 10px 25px -10px rgba(15, 23, 42, 0.25), inset 0 2px 0 rgba(255,255,255,0.95)',
            }}
          >
            {/* Dynamic cursor-reactive 3D glass specular sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[30px]"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.55), transparent 58%)`,
              }}
            />

            {/* Floating 3D Elevated Content Layer */}
            <div style={{ transform: 'translateZ(20px)' }}>
              <div className="mb-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.14em] bg-[#3f7d4e]/15 text-[#3f7d4e] border border-[#3f7d4e]/20 mb-2.5">
                  <Sparkles className="w-3 h-3" /> Camp &amp; Parent Portal
                </span>
                <h1 className="text-xl sm:text-2xl text-gray-500 font-light">Hello there,</h1>
                <h2 className="text-3xl sm:text-4xl text-[#0f172a] font-bold tracking-tight mt-0.5">
                  welcome to Filoxenia
                </h2>
              </div>

              {error && (
                <div className="bg-red-50 text-red-600 p-3.5 rounded-2xl mb-5 text-sm font-medium border border-red-200/80 shadow-sm animate-fade-in-up">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold tracking-widest text-gray-700 uppercase">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-2xl bg-white/95 border border-gray-200 focus:border-[#3f7d4e] focus:ring-2 focus:ring-[#3f7d4e]/20 outline-none text-gray-800 placeholder:text-gray-400 shadow-[inset_0_2px_4px_rgba(15,23,42,0.05)] transition-all text-sm"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold tracking-widest text-gray-700 uppercase">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        toast('Contact contact@filoxenia.com or your camp administrator to reset your password.')
                      }
                      className="text-xs text-[#3f7d4e] font-semibold hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter your password"
                      className="w-full px-4 py-3 rounded-2xl bg-white/95 border border-gray-200 focus:border-[#3f7d4e] focus:ring-2 focus:ring-[#3f7d4e]/20 outline-none text-gray-800 placeholder:text-gray-400 shadow-[inset_0_2px_4px_rgba(15,23,42,0.05)] transition-all text-sm pr-11"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  {/* Tactile 3D Extruded Submit Button */}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full bg-gradient-to-b from-[#498f5a] to-[#366d44] hover:from-[#529d64] hover:to-[#3b774a] text-white font-bold tracking-widest px-8 py-3.5 rounded-2xl shadow-[0_6px_0_#244b2e,0_16px_30px_-8px_rgba(36,75,46,0.55)] active:translate-y-1 active:shadow-[0_2px_0_#244b2e,0_8px_16px_-6px_rgba(36,75,46,0.45)] transition-all disabled:opacity-70 flex items-center justify-center text-sm"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'SIGN IN →'}
                  </button>
                </div>
              </form>

              {/* Quick Demo Access (Tactile 3D Role Keys) */}
              <div className="mt-6 pt-5 border-t border-black/8">
                <p className="text-[10px] font-bold tracking-[0.16em] text-gray-400 uppercase text-center mb-3">
                  Quick Demo Access (1-Click)
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {DEMO_ROLES.map((item) => {
                    const Icon = item.icon;
                    const isSpinning = demoLoadingRole === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        disabled={busy}
                        onClick={() => handleDemoLogin(item.role)}
                        className="group rounded-2xl border border-gray-200/90 border-b-4 border-b-gray-300 bg-white hover:border-[#3f7d4e]/50 hover:border-b-[#3f7d4e] hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 shadow-sm transition-all py-2.5 px-2 flex flex-col items-center text-center gap-0.5 disabled:opacity-60 disabled:pointer-events-none"
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#3f7d4e]/10 group-hover:bg-[#3f7d4e] text-[#3f7d4e] group-hover:text-white flex items-center justify-center mb-0.5 transition-colors">
                          {isSpinning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                        </div>
                        <span className="text-xs font-bold text-[#0f172a] leading-tight">{item.label}</span>
                        <span className="text-[11px] text-gray-400 leading-tight">{item.person}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-center text-xs text-gray-500 mt-4">
                  New to Filoxenia?{' '}
                  <Link to="/register" className="font-bold text-[#3f7d4e] hover:underline">
                    Create account
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Floating 3D Depth Showcase Cards framing the 3D Sculpture cleanly */}
        <div className="hidden lg:flex lg:col-span-6 flex-col items-end justify-between pointer-events-none select-none min-h-[540px] py-2 relative">
          <div
            className="rounded-full px-4 py-2 bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_18px_36px_-14px_rgba(10,20,18,0.35)] transition-transform duration-200 ease-out flex items-center gap-2"
            style={{
              transform: `perspective(900px) rotateY(${(-6 + scenePointer.x * 5).toFixed(1)}deg) rotateX(${(4 - scenePointer.y * 4).toFixed(1)}deg) translate3d(${(scenePointer.x * 10).toFixed(1)}px, ${(scenePointer.y * 8).toFixed(1)}px, 0)`,
            }}
          >
            <span className="w-2 h-2 rounded-full bg-[#3f7d4e] animate-pulse" />
            <span className="text-xs font-semibold text-[#161616]">Season 2026 Live</span>
          </div>

          <div
            className="w-64 rounded-2xl p-4 bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_24px_48px_-16px_rgba(10,20,18,0.4)] transition-transform duration-200 ease-out translate-y-6"
            style={{
              transform: `perspective(900px) rotateY(${(-8 + scenePointer.x * 6).toFixed(1)}deg) rotateX(${(4 - scenePointer.y * 5).toFixed(1)}deg) translate3d(${(-scenePointer.x * 14).toFixed(1)}px, ${(24 - scenePointer.y * 10).toFixed(1)}px, 0)`,
            }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#3f7d4e] text-white flex items-center justify-center shadow-md">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#161616]">Aegean Gulf Gates</p>
                <p className="text-[11px] text-[#161616]/60">Scannable QR &amp; Live Feed</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
