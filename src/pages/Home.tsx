import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { FileText, Award, Clock, User as UserIcon, LogIn, ChevronDown, ChevronRight } from 'lucide-react';

import logo from '../assets/images/regenerated_image_1779111869605.png';

export default function Home() {
  const { user, setShowAuthModal } = useAuth();
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);
  
  return (
    <div className="space-y-6">
      {/* Latest News Banner */}
      <div className="flex border border-psc-brown rounded overflow-hidden shadow-sm bg-white">
        <div className="bg-psc-brown text-white px-2 sm:px-6 py-2 sm:py-3 font-semibold whitespace-nowrap tracking-wider uppercase text-xs sm:text-sm">
          Latest News
        </div>
        <div className="flex-grow px-2 sm:px-4 py-2 sm:py-3 flex items-center overflow-hidden">
          <marquee className="text-xs sm:text-sm font-medium text-psc-blue-dark">
            Welcome to the new WBPSC Mock Test Portal! Upcoming WBCS Prelims Mock Test scheduled for next Sunday. Register now!
          </marquee>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* What's New Sidebar - Left on Desktop, Collapsible on Mobile */}
        <div className="md:col-span-3 lg:col-span-3 order-2 md:order-1">
          <div className="border border-psc-blue-dark rounded bg-white overflow-hidden shadow-sm h-full flex flex-col">
            <button 
              onClick={() => setIsWhatsNewOpen(!isWhatsNewOpen)}
              className="w-full bg-psc-blue border-b border-psc-blue-dark px-4 py-3 font-semibold text-white flex items-center justify-between shadow-inner tracking-wider uppercase text-sm md:cursor-default"
            >
              <div className="flex items-center">
                 <FileText className="w-4 h-4 mr-2" /> What's New
              </div>
              <div className="md:hidden">
                 {isWhatsNewOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
              </div>
            </button>
            <div className={`${isWhatsNewOpen ? 'block' : 'hidden'} md:block flex-grow`}>
              <ul className="p-4 space-y-4 text-sm text-slate-700 divide-y divide-slate-100">
                <li className="pt-2 uppercase text-xs font-semibold leading-relaxed">
                  <Link to="/pyq-miscellaneous-2023" className="text-psc-brown-dark hover:text-psc-blue cursor-pointer transition-colors flex items-center">
                    <span>Solved Paper of MISCELLANEOUS SERVICES PRELIMINARY, 2023</span>
                    <span className="bg-red-600 text-white px-1.5 py-0.5 text-[10px] rounded shrink-0 animate-pulse font-bold ml-2">NEW</span>
                  </Link>
                </li>
                <li className="pt-4 uppercase text-xs font-semibold leading-relaxed">
                  <span className="text-psc-blue">Upcoming Exam Schedule</span>
                </li>
                <li className="pt-4">
                  <a href="#" className="uppercase text-xs font-semibold leading-relaxed text-psc-brown-dark hover:text-psc-blue cursor-pointer transition-colors">
                    Solved Paper of WBCS PRELIMINARY, 2023
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Hero Section / Slider Placeholder - Center on Desktop, Top on Mobile */}
        <div className="md:col-span-6 lg:col-span-6 flex flex-col order-1 md:order-2">
          <div className="bg-psc-blue-dark rounded flex-grow min-h-[300px] relative overflow-hidden shadow-md flex items-center justify-center text-center p-6 sm:p-8 border border-psc-blue-dark">
            <div className="absolute inset-0 bg-gradient-to-tr from-psc-blue-dark via-psc-blue to-psc-brown opacity-80 z-0"></div>
            <div className="absolute inset-0 opacity-10 bg-center bg-no-repeat bg-contain" style={{ backgroundImage: `url(${logo})` }}></div>
            <div className="z-10 text-white space-y-4 sm:space-y-5">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold uppercase tracking-widest drop-shadow-lg text-amber-50">Check your preparation Now</h2>
              <p className="text-blue-50 max-w-lg mx-auto font-medium text-sm sm:text-lg drop-shadow">Practice with thousands of high-quality mock questions designed for WBCS, Clerkship, and Miscellaneous etc. exams.</p>
              
              <div className="pt-4 sm:pt-6">
              {!user ? (
                   <button onClick={() => setShowAuthModal(true)} className="bg-psc-brown hover:bg-psc-brown-dark text-white font-bold px-6 sm:px-10 py-3 sm:py-4 rounded shadow-xl border-b-4 border-psc-brown-dark active:border-b-0 active:translate-y-px transition-all uppercase tracking-widest text-[15px] sm:text-xl animate-bounce hover:animate-none ring-4 ring-amber-300 ring-opacity-50">
                     Start test for Free !
                   </button>
              ) : (
                   <Link to="/exams" className="inline-block bg-psc-brown hover:bg-psc-brown-dark text-white font-bold px-6 sm:px-10 py-3 sm:py-4 rounded shadow-xl border-b-4 border-psc-brown-dark active:border-b-0 active:translate-y-px transition-all uppercase tracking-widest text-[15px] sm:text-xl ring-4 ring-amber-300 ring-opacity-50">
                     Take Mock Test Now !
                   </Link>
              )}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-4">
             <div className="bg-white p-2 sm:p-4 text-center rounded border border-psc-blue shadow-sm hover:shadow-md transition-shadow">
                <FileText className="w-5 h-5 sm:w-6 sm:h-6 mx-auto text-psc-blue mb-1 sm:mb-2" />
                <div className="font-extrabold text-lg sm:text-xl text-psc-blue-dark">100+</div>
                <div className="text-[10px] sm:text-xs font-bold text-psc-brown uppercase tracking-wider mt-1">Mock Tests</div>
             </div>
             <div className="bg-white p-2 sm:p-4 text-center rounded border border-psc-blue shadow-sm hover:shadow-md transition-shadow">
                <Clock className="w-5 h-5 sm:w-6 sm:h-6 mx-auto text-psc-blue mb-1 sm:mb-2" />
                <div className="font-extrabold text-lg sm:text-xl text-psc-blue-dark">Real-time</div>
                <div className="text-[10px] sm:text-xs font-bold text-psc-brown uppercase tracking-wider mt-1">Exam Timer</div>
             </div>
             <div className="bg-white p-2 sm:p-4 text-center rounded border border-psc-blue shadow-sm hover:shadow-md transition-shadow">
                <Award className="w-5 h-5 sm:w-6 sm:h-6 mx-auto text-psc-blue mb-1 sm:mb-2" />
                <div className="font-extrabold text-lg sm:text-xl text-psc-blue-dark">Detailed</div>
                <div className="text-[10px] sm:text-xs font-bold text-psc-brown uppercase tracking-wider mt-1">Analytics</div>
             </div>
          </div>
        </div>

        {/* Candidate's Corner - Right on Desktop, Bottom on Mobile */}
        <div className="md:col-span-3 lg:col-span-3 order-3">
          <div className="border border-psc-blue-dark rounded bg-white overflow-hidden shadow-sm h-full">
            <div className="bg-psc-blue border-b border-psc-blue-dark px-4 py-3 font-semibold text-white flex items-center shadow-inner tracking-wider uppercase text-sm">
               <UserIcon className="w-4 h-4 mr-2" /> Candidate's Corner
            </div>
            <div className="p-0 divide-y divide-slate-100">
               {user ? (
                 <>
                   <Link to="/exams" className="block px-4 py-3.5 text-xs font-bold hover:bg-slate-50 hover:text-psc-blue uppercase tracking-wider transition-colors text-slate-700">Start Mock Test</Link>
                   <Link to="/dashboard" className="block px-4 py-3.5 text-xs font-bold hover:bg-slate-50 hover:text-psc-blue uppercase tracking-wider transition-colors text-slate-700">My Analytics</Link>
                   <Link to="/dashboard" className="block px-4 py-3.5 text-xs font-bold hover:bg-slate-50 hover:text-psc-blue uppercase tracking-wider transition-colors text-slate-700">Previous Attempts</Link>
                 </>
               ) : (
                 <>
                   <div className="block px-4 py-3 text-xs font-semibold text-psc-brown-dark bg-amber-50">Please Login against your Account</div>
                   <button onClick={() => setShowAuthModal(true)} className="w-full text-left px-4 py-3.5 text-xs font-bold hover:bg-slate-50 hover:text-psc-blue uppercase tracking-wider transition-colors flex items-center justify-between text-slate-700">
                     <span>Login / Register</span>
                     <LogIn className="w-4 h-4 text-slate-400" />
                   </button>
                 </>
               )}
               <Link to="/exams" className="block px-4 py-3.5 text-xs font-bold hover:bg-slate-50 hover:text-psc-blue uppercase tracking-wider transition-colors text-slate-700">Free Sample Tests</Link>
               <a href="#" className="block px-4 py-3.5 text-xs font-bold hover:bg-slate-50 hover:text-psc-blue uppercase tracking-wider transition-colors text-slate-700">Syllabus</a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
