import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, LogOut, User as UserIcon, Menu, X } from 'lucide-react';

import logo from '../assets/images/regenerated_image_1779111869605.png';

export default function Layout() {
  const { user, profile, signInWithGoogle, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative font-sans text-slate-800">
      {/* Background Watermark/Pattern styling (CSS based map/emblem feel) */}
      <div className="fixed inset-0 pointer-events-none z-0 flex overflow-hidden justify-center items-center">
        <img 
          src={logo} 
          alt="Satyameva Jayate Emblem" 
          className="absolute opacity-5 grayscale w-[600px] top-1/4 left-0 md:left-[-100px] mix-blend-multiply"
        />
        <img 
          src="https://upload.wikimedia.org/wikipedia/commons/1/13/India_West_Bengal_locator_map.svg" 
          alt="West Bengal Map" 
          className="absolute opacity-5 grayscale w-[900px] bottom-0 right-0 md:right-[-200px] mix-blend-multiply"
        />
      </div>
      
      {/* Header aligned with Screenshot style */}
      <header className="bg-white text-psc-blue-dark shadow-md z-10 border-b-4 border-psc-brown relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-2 sm:py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3 sm:space-x-6">
              {/* Emblem Logo */}
              <div className="w-10 h-12 sm:w-16 sm:h-20 flex items-center justify-center shrink-0">
                 <img src={logo} alt="Emblem" className="w-full h-auto drop-shadow-sm" />
              </div>
              <div className="flex flex-col justify-center">
                <h1 className="text-sm sm:text-xl lg:text-[33px] font-bold tracking-wider text-[#0a365e] uppercase leading-tight sm:leading-normal" style={{ fontFamily: 'Verdana' }}>WBPSC Mock Test Portal</h1>
                <h2 className="text-xs sm:text-lg lg:text-[30px] font-extrabold tracking-tight text-psc-blue-dark sm:mt-1 leading-tight sm:leading-normal">Preparation Passion Proffession</h2>
              </div>
            </div>
            {/* Hamburger button for mobile */}
            <div className="md:hidden ml-4">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-psc-blue-dark focus:outline-none flex flex-col justify-center items-center p-2">
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav className={`bg-psc-blue text-white sticky top-0 z-20 shadow-lg border-b border-psc-blue-dark ${isMenuOpen ? 'block' : 'hidden'} md:block`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ul className="flex flex-col md:flex-row flex-wrap text-sm font-semibold tracking-wider">
            <li><Link to="/" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown transition-colors uppercase border-b border-psc-blue-dark md:border-none">Home</Link></li>
            <li><Link to="/exams" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown transition-colors uppercase border-b border-psc-blue-dark md:border-none">Mock Exams</Link></li>
            <li><Link to="/leaderboard" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown transition-colors uppercase border-b border-psc-blue-dark md:border-none">Leaderboard</Link></li>
            {profile?.role && ['admin', 'super-admin'].includes(profile.role) && (
               <li><Link to="/admin" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown transition-colors uppercase text-amber-200 border-b border-psc-blue-dark md:border-none">Admin Panel</Link></li>
            )}
            {user && (
               <li><Link to="/dashboard" onClick={() => setIsMenuOpen(false)} className="block px-5 py-3 hover:bg-psc-brown transition-colors uppercase border-b border-psc-blue-dark md:border-none">Dashboard</Link></li>
            )}
            <li className="flex-grow hidden md:block"></li>
            <li className="flex items-center px-4 py-3 md:py-1">
              {user ? (
                <div className="flex items-center space-x-4 w-full md:w-auto justify-between md:justify-start">
                  <span className="flex items-center space-x-2 text-sm bg-psc-blue-dark px-3 py-1.5 rounded border border-psc-blue shadow-inner flex-grow md:flex-grow-0 overflow-hidden">
                    <img src={user.photoURL || ''} alt="avatar" className="w-5 h-5 rounded-full shrink-0" />
                    <span className="truncate">{profile?.displayName || user.email}</span>
                  </span>
                  <button onClick={() => { logout(); setIsMenuOpen(false); }} className="flex items-center space-x-1 hover:text-amber-200 transition-colors uppercase text-xs shrink-0 bg-psc-blue-dark/50 md:bg-transparent px-3 py-1.5 md:p-0 rounded">
                    <LogOut className="w-4 h-4" /> <span>Logout</span>
                  </button>
                </div>
              ) : (
                <button onClick={() => { signInWithGoogle(); setIsMenuOpen(false); }} className="w-full md:w-auto flex items-center justify-center space-x-2 bg-psc-brown hover:bg-psc-brown-dark text-white px-4 py-2 md:py-1.5 rounded border-b-2 border-psc-brown-dark active:border-b-0 active:translate-y-px transition-all uppercase text-xs shadow mt-2 md:mt-0">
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
      <footer className="bg-psc-blue-dark text-slate-300 py-8 text-sm text-center z-10 mt-auto border-t-4 border-psc-brown">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center">
           <img src={logo} alt="Emblem" className="w-20 opacity-90 mb-4" />
           <p className="mb-2"><strong>A Trusted Platform for WB PSC Govt. Exam Preparation</strong></p>
           <p className="text-slate-400">© 2026 WBPSC Mock Test Portal. Developed for educational practice.</p>
        </div>
      </footer>
    </div>
  );
}
