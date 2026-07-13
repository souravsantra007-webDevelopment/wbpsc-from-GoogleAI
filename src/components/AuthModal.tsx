import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { X, Lock, Phone, User, Mail, Eye, EyeOff } from 'lucide-react';

export default function AuthModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { login, register } = useAuth();
  
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginType, setLoginType] = useState<'phone' | 'email'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        setLoading(false);
        return;
      }

      if (mode === 'login') {
        const identifier = loginType === 'phone' ? phoneNumber : email;
        if (!identifier) {
          setError(loginType === 'phone' ? 'Phone number is required.' : 'Email is required.');
          setLoading(false);
          return;
        }
        await login(identifier, password);
        onClose();
        window.location.href = '/';
      } else {
        if (!displayName) {
          setError('Display name is required.');
          setLoading(false);
          return;
        }
        
        const isEmailReg = loginType === 'email';
        if (isEmailReg && !email) {
          setError('Email address is required for Email-based signup.');
          setLoading(false);
          return;
        }
        if (!isEmailReg && !phoneNumber) {
          setError('Phone number is required for Phone-based signup.');
          setLoading(false);
          return;
        }
        
        await register(phoneNumber, password, displayName, email, isEmailReg);
        // Show success message and switch to login mode
        setMode('login');
        setPassword('');
        setSuccessMessage('The candidate will be registered successfully. Please log in now!');
      }
    } catch (err: any) {
      console.error(err);
      if (err.message === 'Invalid login credentials') {
        setError('Invalid credentials. If you just registered, you may need to verify your email, or disable "Confirm Email" / "Confirm Phone" in Supabase Auth settings.');
      } else if (err.message?.toLowerCase().includes('phone logins are disabled') || err.message?.toLowerCase().includes('provider disabled')) {
        setError('Supabase Phone Provider is disabled. Please verify settings in Dashboard -> Auth -> Providers.');
      } else if (err.message?.toLowerCase().includes('rate limit')) {
        setError('Supabase RATE LIMIT! This happens if "Confirm Phone" is ENABLED. Please go to Supabase Dashboard -> Auth -> Providers -> Phone and DISABLE "Confirm Phone".');
      } else if (err.message === 'Failed to fetch' || err.message?.includes('fetch')) {
        setError('Network error: Failed to connect to the authentication server. Please check your Supabase configuration and internet connection.');
      } else if (err.message?.includes('already registered') || err.code === 'UserAlreadyExists') {
        setError(`This ${loginType === 'email' ? 'email' : 'phone number'} is already registered. Please login.`);
      } else {
        setError(err.message || 'An error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden relative border-t-4 border-psc-brown max-h-[90vh] overflow-y-auto">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors z-10"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-extrabold text-psc-blue-dark uppercase tracking-wide">
              {mode === 'login' ? 'Candidate Login' : 'Student Registration'}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              {mode === 'login' ? 'Access your practice portal' : 'Create your practice account'}
            </p>
          </div>

          {successMessage && <div className="bg-green-50 text-green-700 p-3 rounded mb-6 text-sm font-semibold border-l-4 border-green-500">{successMessage}</div>}
          {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-6 text-sm font-semibold border-l-4 border-red-500">{error}</div>}

          <div className="grid grid-cols-2 gap-2 mb-6 bg-slate-100 p-1 rounded border border-slate-200">
            <button
              type="button"
              onClick={() => { setLoginType('phone'); setError(''); }}
              className={`py-2 text-xs font-bold uppercase tracking-wider rounded transition-all ${loginType === 'phone' ? 'bg-psc-blue text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {mode === 'login' ? 'Student (Phone)' : 'Register via Phone'}
            </button>
            <button
              type="button"
              onClick={() => { setLoginType('email'); setError(''); }}
              className={`py-2 text-xs font-bold uppercase tracking-wider rounded transition-all ${loginType === 'email' ? 'bg-psc-blue text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {mode === 'login' ? 'Student (Email)' : 'Register via Email'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Show Phone Field if current type is phone-based */}
            {loginType === 'phone' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mobile Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full border border-slate-300 rounded pl-10 pr-4 py-2.5 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                    placeholder="10-digit mobile number"
                  />
                </div>
              </div>
            )}

            {/* Show Email Field if current type is email-based */}
            {loginType === 'email' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-slate-300 rounded pl-10 pr-4 py-2.5 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                    placeholder="admin.email@example.com"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-slate-300 rounded pl-10 pr-10 py-2.5 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full border border-slate-300 rounded pl-10 pr-4 py-2.5 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                      placeholder="Your full name"
                    />
                  </div>
                </div>

                {/* Show Optional Email only during phone signups */}
                {loginType === 'phone' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email (Optional)</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full border border-slate-300 rounded pl-10 pr-4 py-2.5 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                        placeholder="your.email@example.com"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-psc-brown hover:bg-psc-brown-dark text-white font-bold py-3.5 rounded uppercase tracking-widest transition-all disabled:opacity-50 shadow-md active:translate-y-0.5"
            >
              {loading ? 'Processing...' : mode === 'login' ? 'Secure Login' : 'Register Now'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              {mode === 'login' ? "Don't have an account?" : "Already have an account?"}
              <button 
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="ml-2 font-bold text-psc-blue-dark hover:underline"
              >
                {mode === 'login' ? 'Create Student Account' : 'Back to Login'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
