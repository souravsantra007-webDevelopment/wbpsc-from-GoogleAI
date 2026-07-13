import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { X, Lock, Mail, Eye, EyeOff } from 'lucide-react';

export default function AdminAuthModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!email || !password) {
        setError('Both email and password are required.');
        setLoading(false);
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        setLoading(false);
        return;
      }

      await login(email, password);
      onClose();
      // Redirect to the Admin page directly since they logged in as Admin!
      window.location.href = '/admin';
    } catch (err: any) {
      console.error('Admin login error:', err);
      if (err.message === 'Invalid login credentials') {
        setError('Invalid admin credentials. Please verify your email and password.');
      } else {
        setError(err.message || 'Authentication failed. Please verify connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden relative border-t-4 border-psc-brown max-h-[90vh] overflow-y-auto">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors z-10"
          id="admin-auth-close"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-psc-blue-dark/10 text-psc-blue-dark mb-3 border border-psc-blue-dark/20">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-extrabold text-psc-blue-dark uppercase tracking-wider">
              Admin Portal Access
            </h2>
            <p className="text-slate-500 text-xs mt-1 font-medium uppercase tracking-widest">
              Authorized Personnel Only
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded text-red-700 text-xs font-semibold mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Admin Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-slate-300 rounded pl-10 pr-4 py-2.5 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all text-sm font-medium"
                  placeholder="admin.email@example.com"
                  id="admin-login-email"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-slate-300 rounded pl-10 pr-10 py-2.5 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all text-sm font-medium"
                  placeholder="Enter your security password"
                  id="admin-login-password"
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

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-psc-blue-dark hover:bg-psc-blue text-white font-bold py-3.5 rounded uppercase tracking-widest transition-all disabled:opacity-50 shadow-md active:translate-y-0.5 mt-6 text-xs"
              id="admin-login-submit"
            >
              {loading ? 'Authenticating...' : 'Secure Admin Login'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">
              Secure SSL Encrypted Connection
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
