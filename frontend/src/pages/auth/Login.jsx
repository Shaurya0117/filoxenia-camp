import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Tent, Loader2, User, ShieldCheck, CheckSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import mainBg from '../../assets/main-bg.jpg';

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

  const busy = loading || demoLoadingRole !== null;

  return (
    <div className="relative min-h-screen w-full flex items-center overflow-hidden font-sans bg-[#e5dbe4]">
      {/* Background illustration */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `url(${mainBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'right center',
        }}
      />

      {/* The organic white blob on the left */}
      <div
        className="absolute top-[-10%] left-[-20%] w-[120%] h-[120%] md:w-[75%] md:h-[120%] bg-white shadow-2xl transition-all duration-700"
        style={{ borderRadius: '35% 65% 55% 45% / 40% 50% 60% 50%' }}
      />

      {/* Top Right Navigation */}
      <div className="absolute top-6 md:top-8 right-6 md:right-12 z-20 flex items-center gap-2 text-gray-800 font-medium text-base md:text-lg tracking-wide drop-shadow-md">
        <span className="font-bold cursor-pointer">Sign In</span>
        <span className="opacity-50 mx-2">|</span>
        <Link to="/register" className="opacity-70 hover:opacity-100 transition-opacity">Sign Up</Link>
      </div>

      {/* Top Left Logo */}
      <Link to="/" className="absolute top-6 md:top-8 left-6 md:left-12 z-20 flex items-center gap-2 hover:opacity-80 transition-opacity">
        <Tent className="w-8 h-8 text-amber-500" />
        <span className="font-serif font-bold text-xl text-gray-800 tracking-wide">filoxenia</span>
      </Link>

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 md:px-12 flex justify-start py-16 md:py-10">
        <div className="w-full max-w-md mt-6 md:mt-8">
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl text-gray-600 font-light mb-1">Hello there,</h1>
            <h2 className="text-3xl md:text-4xl text-[#0f172a] font-bold tracking-tight">welcome to Filoxenia</h2>
          </div>

          {error && (
            <div className="bg-red-50 text-red-500 p-3.5 rounded-xl mb-5 text-sm font-medium border border-red-100 shadow-sm animate-fade-in-up">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5 relative group">
              <label className="text-xs font-bold tracking-widest text-gray-800 uppercase">Email</label>
              <input
                type="email"
                required
                placeholder="Enter your email address"
                className="w-full py-2.5 bg-transparent border-b-2 border-gray-200 focus:border-[#1e293b] outline-none text-gray-700 placeholder:text-gray-300 transition-colors"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 relative group">
              <label className="text-xs font-bold tracking-widest text-gray-800 uppercase">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Set a strong password"
                  className="w-full py-2.5 bg-transparent border-b-2 border-gray-200 focus:border-[#1e293b] outline-none text-gray-700 placeholder:text-gray-300 transition-colors pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-[#1e293b] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => toast('Contact contact@filoxenia.com or your camp administrator to reset your password.')}
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={busy}
                className="w-full bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-white font-bold tracking-widest px-8 py-3 rounded-full shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-70 flex items-center justify-center"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'SIGN IN →'}
              </button>
            </div>
          </form>

          {/* Quick Demo Access (1-Click) */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-[11px] font-bold tracking-[0.14em] text-gray-400 uppercase text-center mb-3">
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
                    className="group rounded-2xl border border-gray-200 bg-white/95 hover:border-amber-400 hover:bg-amber-50/50 hover:-translate-y-0.5 shadow-sm transition-all py-2.5 px-2 flex flex-col items-center text-center gap-0.5 disabled:opacity-60 disabled:pointer-events-none"
                  >
                    <div className="w-7 h-7 rounded-lg bg-gray-100 group-hover:bg-amber-100 text-gray-700 group-hover:text-amber-700 flex items-center justify-center mb-0.5 transition-colors">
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
              <Link to="/register" className="font-bold text-[#0f172a] hover:text-amber-600 transition-colors">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
