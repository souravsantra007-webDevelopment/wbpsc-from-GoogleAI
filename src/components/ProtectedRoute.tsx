import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fcfbfa]">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[#5c4033] font-medium">Checking credentials...</p>
        </div>
      </div>
    );
  }

  // If not logged in, redirect to home or open login
  if (!user || !profile) {
    return <Navigate to="/" state={{ from: location, requireLogin: true }} replace />;
  }

  // Only allow admin or super-admin
  const hasAccess = profile.role === 'admin' || profile.role === 'super-admin';

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-4 relative overflow-hidden">
        {/* Subtle Watermark in background */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center select-none">
          <img 
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Emblem_of_India.svg/200px-Emblem_of_India.svg.png" 
            alt="Emblem of India Watermark" 
            className="w-96 h-96 object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        
        <div className="relative max-w-md w-full bg-white border border-[#5c4033]/20 rounded-2xl p-8 shadow-md text-center">
          <div className="mx-auto w-16 h-16 bg-amber-50 text-[#8b5a2b] rounded-full flex items-center justify-center mb-6 border border-[#8b5a2b]/20">
            <ShieldAlert size={36} />
          </div>
          <h2 className="text-2xl font-bold text-[#1e3a8a] mb-2">Access Restricted</h2>
          <p className="text-gray-700 mb-6">
            This section is protected. Only users with an <strong>Administrator</strong> or <strong>Super Admin</strong> role are allowed access.
          </p>
          <div className="flex flex-col space-y-3">
            <a
              href="/"
              className="px-5 py-2.5 bg-[#1e3a8a] hover:bg-[#1e40af] text-white rounded-lg font-medium transition-colors duration-150 inline-block shadow-sm"
              id="protected_back_home_btn"
            >
              Return to Homepage
            </a>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
