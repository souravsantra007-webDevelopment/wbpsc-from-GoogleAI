import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, LogOut, User as UserIcon, Menu, X, Sun, Moon } from 'lucide-react';
import AuthModal from './AuthModal';
import { isSupabaseConfigured } from '../lib/supabase';

import logo from '../assets/images/regenerated_image_1779111869605.png';

import AdminAuthModal from './AdminAuthModal';

export default function Layout() {
  const { user, profile, logout, showAuthModal, setShowAuthModal, darkMode, toggleDarkMode } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);

  const isAdmin = 
    (profile?.role && ['admin', 'super-admin'].includes(profile.role)) ||
    (user && (
      user.email?.toLowerCase() === 'sourav.santra007@gmail.com'
    ));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col relative font-sans text-slate-800 dark:text-slate-100 transition-colors duration-300">
      {!isSupabaseConfigured && (
        <div className="bg-red-600 text-white text-center p-3 z-50 font-bold relative">
          ⚠️ Setup Required: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are missing. Please provide them in your secrets to resolve the "Failed to fetch" errors.
        </div>
      )}
      {/* Background Watermark/Pattern styling (CSS based map/emblem feel) */}
      <div className="fixed inset-0 pointer-events-none z-0 flex overflow-hidden justify-center items-center">
        <img 
          src={logo} 
          alt="Satyameva Jayate Emblem" 
          className="absolute opacity-5 dark:opacity-[0.02] grayscale w-[600px] top-1/4 left-0 md:left-[-100px] mix-blend-multiply dark:mix-blend-screen"
        />
        <img 
          src="https://upload.wikimedia.org/wikipedia/commons/1/13/India_West_Bengal_locator_map.svg" 
          alt="West Bengal Map" 
          className="absolute opacity-5 dark:opacity-[0.02] grayscale w-[900px] bottom-0 right-0 md:right-[-200px] mix-blend-multiply dark:mix-blend-screen"
        />
      </div>
      
      {/* Header aligned with Screenshot style */}
      <header className="bg-white dark:bg-slate-900 text-psc-blue-dark dark:text-slate-100 shadow-md z-10 border-b-4 border-psc-brown relative transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-2 sm:py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3 sm:space-x-6">
              {/* Emblem Logo */}
              <div className="w-10 h-12 sm:w-16 sm:h-20 flex items-center justify-center shrink-0">
                 <img src={logo} alt="Emblem" className="w-full h-auto drop-shadow-sm" />
              </div>
              <div className="flex flex-col justify-center">
                <h1 className="text-sm sm:text-xl lg:text-[33px] font-bold tracking-wider text-[#0a365e] dark:text-orange-200 uppercase leading-tight sm:leading-normal" style={{ fontFamily: 'Verdana' }}>WBPSC Mock Test Portal</h1>
                <h2 className="text-xs sm:text-lg lg:text-[30px] font-extrabold tracking-tight text-psc-blue-dark dark:text-slate-300 sm:mt-1 leading-tight sm:leading-normal">Preparation Passion Profession</h2>
              </div>
            </div>
            {/* Hamburger button for mobile */}
            <div className="md:hidden ml-4">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-psc-blue-dark dark:text-slate-200 focus:outline-none flex flex-col justify-center items-center p-2">
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav className={`bg-psc-blue dark:bg-slate-800 text-white sticky top-0 z-20 shadow-lg border-b border-psc-blue-dark dark:border-slate-900 ${isMenuOpen ? 'block' : 'hidden'} md:block transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ul className="flex flex-col md:flex-row flex-wrap text-sm font-semibold tracking-wider">
            <li><Link to="/" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none">Home</Link></li>
            <li><Link to="/exams" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none">Mock Exams</Link></li>
            <li><Link to="/leaderboard" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none">Leaderboard</Link></li>
            {isAdmin && (
               <li><Link to="/admin" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown dark:hover:bg-slate-700 transition-colors uppercase text-amber-200 border-b border-psc-blue-dark dark:border-slate-900 md:border-none">Admin Panel</Link></li>
            )}
            {user && (
               <li><Link to="/dashboard" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none">Dashboard</Link></li>
            )}
            <li className="flex-grow hidden md:block"></li>
            <li className="flex items-center px-5 py-2 border-b border-psc-blue-dark dark:border-slate-900 md:border-none justify-between md:justify-center">
              <span className="md:hidden text-xs font-semibold tracking-wider uppercase text-slate-300">Theme</span>
              <button 
                onClick={toggleDarkMode}
                className="p-2 rounded-full text-white hover:bg-psc-brown dark:hover:bg-slate-700 transition-all flex items-center justify-center focus:outline-none"
                title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                id="dark-mode-toggle"
              >
                {darkMode ? (
                  <Sun className="w-5 h-5 text-amber-300 animate-pulse" />
                ) : (
                  <Moon className="w-5 h-5 text-slate-200" />
                )}
                <span className="md:hidden ml-2 uppercase text-xs font-semibold tracking-wider">
                  {darkMode ? "Light Mode" : "Dark Mode"}
                </span>
              </button>
            </li>
            <li className="flex items-center px-4 py-3 md:py-1">
              {user ? (
                <div className="flex items-center space-x-4 w-full md:w-auto justify-between md:justify-start">
                  <span className="flex items-center space-x-2 text-sm bg-psc-blue-dark px-3 py-1.5 rounded border border-psc-blue shadow-inner flex-grow md:flex-grow-0 overflow-hidden">
                    {profile?.photoURL ? (
                      <img src={profile.photoURL} alt="avatar" className="w-5 h-5 rounded-full shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-psc-brown shrink-0 flex items-center justify-center font-bold text-[10px] text-white">{(profile?.displayName || 'U')[0].toUpperCase()}</div>
                    )}
                    <span className="truncate">{profile?.displayName || profile?.phone_number || user.email}</span>
                  </span>
                  <button onClick={() => { logout(); setIsMenuOpen(false); }} className="flex items-center space-x-1 hover:text-amber-200 transition-colors uppercase text-xs shrink-0 bg-psc-blue-dark/50 md:bg-transparent px-3 py-1.5 md:p-0 rounded">
                    <LogOut className="w-4 h-4" /> <span>Logout</span>
                  </button>
                </div>
              ) : (
                <button onClick={() => { setShowAuthModal(true); setIsMenuOpen(false); }} className="w-full md:w-auto flex items-center justify-center space-x-2 bg-psc-brown hover:bg-psc-brown-dark text-white px-4 py-2 md:py-1.5 rounded border-b-2 border-psc-brown-dark active:border-b-0 active:translate-y-px transition-all uppercase text-xs shadow mt-2 md:mt-0">
                  <LogIn className="w-4 h-4" /> <span>Candidate Login</span>
                </button>
              )}
            </li>
          </ul>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 z-10 flex flex-col">
         <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-psc-blue-dark dark:bg-slate-950 text-slate-300 dark:text-slate-400 py-8 text-sm text-center z-10 mt-auto border-t-4 border-psc-brown transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center">
           <img src={logo} alt="Emblem" className="w-20 opacity-90 mb-4" />
           <p className="mb-2"><strong>A Trusted Platform for WB PSC Govt. Exam Preparation</strong></p>
           <p className="text-slate-400">© 2026 WBPSC Mock Test Portal. Developed for educational practice.</p>
           
           {/* Admin portal entry link, cleanly styled below */}
           <div className="mt-4 pt-4 border-t border-slate-700/50 w-full max-w-md mx-auto text-xs text-slate-400 flex justify-center items-center space-x-1.5">
             <span>Are you a team member?</span>
             <button 
               onClick={() => setShowAdminAuthModal(true)} 
               className="text-amber-200 hover:text-white font-bold transition-all underline cursor-pointer hover:no-underline"
               id="admin-access-trigger"
             >
               Admin Portal Login
             </button>
           </div>
        </div>
      </footer>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      <AdminAuthModal isOpen={showAdminAuthModal} onClose={() => setShowAdminAuthModal(false)} />
    </div>
  );
}
