import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Clock, Menu, X, CheckCircle, XCircle, ChevronDown, ChevronUp, Flag, LogIn, LogOut } from 'lucide-react';
import AuthModal from '../components/AuthModal';

import { fetchQuestions } from '../lib/questionsApi';
import { PYQQuestion } from '../types/pyq';

// Types
interface Question {
  id: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  text: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  keyConcept?: string;
}

// Sample Data removed. Actual data fetched from Supabase.

type ExamMode = 'Practice' | 'Study';

export default function PYQExam() {
  const { user, profile, logout, showAuthModal, setShowAuthModal } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<ExamMode>('Study');
  const [timeLeft, setTimeLeft] = useState(60 * 60); // 60 minutes
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showInitialPrompt, setShowInitialPrompt] = useState(true);
  const [intentToSolve, setIntentToSolve] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      // First try fetching the exact exam name they likely uploaded via the template
      let data = await fetchQuestions('WBPSC Miscellaneous', 2023);
      
      // If none found, fallback to fetching without exact name filtering just in case
      if (!data || data.length === 0) {
        data = await fetchQuestions();
      }

      if (data && data.length > 0) {
        setQuestions(data.map(q => ({
          id: String(q.id),
          topic: q.topic,
          difficulty: q.difficulty as any,
          text: q.question,
          options: q.options,
          correctOptionIndex: q.answerIndex,
          explanation: q.explanation,
          keyConcept: q.keyConcept
        })));
      } else {
        setQuestions([]); // Set empty so UI shows empty state
      }
      setLoading(false);
    }
    loadData();
  }, []);

  // State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, boolean>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string, boolean>>({});

  // Handle solve intent after login
  useEffect(() => {
    if (user && intentToSolve) {
      setMode('Practice');
      setShowInitialPrompt(false);
      setIntentToSolve(false);
    }
  }, [user, intentToSolve]);

  const handleSolveClick = () => {
    if (!user) {
      setIntentToSolve(true);
      setShowAuthModal(true);
    } else {
      setMode('Practice');
      setShowInitialPrompt(false);
    }
  };

  const handleBackClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (mode === 'Practice' && Object.keys(selectedAnswers).length > 0) {
      if (window.confirm("Are you sure you want to leave without completing?")) {
        navigate('/');
      }
    } else {
      navigate('/');
    }
  };

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (qId: string, optIndex: number) => {
    if (mode === 'Practice' && submittedAnswers[qId]) return;
    setSelectedAnswers(prev => ({ ...prev, [qId]: optIndex }));
  };

  const handleSubmit = (qId: string) => {
    if (selectedAnswers[qId] !== undefined) {
      setSubmittedAnswers(prev => ({ ...prev, [qId]: true }));
    }
  };

  const handleToggleReview = (qId: string) => {
    setMarkedForReview(prev => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleToggleExplanation = (qId: string) => {
    setExpandedExplanations(prev => ({ ...prev, [qId]: !prev[qId] }));
  };

  const attemptedCount = Object.keys(submittedAnswers).length;
  const reviewedCount = Object.values(markedForReview).filter(Boolean).length;
  const progressPercent = questions.length > 0 ? (attemptedCount / questions.length) * 100 : 0;

  const isAdmin = 
    (profile?.role && ['admin', 'super-admin'].includes(profile.role)) ||
    (user && (
      user.email?.toLowerCase() === 'sourav.santra007@gmail.com'
    ));

  return (
    <div className="min-h-screen bg-[#F4F6F8] font-sans text-[#1F2937]">
      {showInitialPrompt && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 text-center border-t-4 border-[#0B4E84]">
             <h3 className="text-xl font-bold text-[#0B4E84] mb-4">WBPSC Miscellaneous 2023</h3>
             <p className="text-slate-600 mb-6 font-medium text-sm">Would you like to view the completely solved paper or attempt to solve it yourself?</p>
             <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 justify-center">
                <button onClick={() => { setMode('Study'); setShowInitialPrompt(false); }} className="px-6 py-2.5 rounded font-bold bg-[#F28C28] text-white hover:bg-orange-600 transition-colors text-sm uppercase tracking-wider shadow-sm">View Solved Paper</button>
                <button onClick={handleSolveClick} className="px-6 py-2.5 rounded font-bold bg-[#0B4E84] text-white hover:bg-[#0A4F8A] transition-colors text-sm uppercase tracking-wider shadow-sm">Solve It Myself</button>
             </div>
          </div>
        </div>
      )}

      {/* Sticky Header */}
      <header className="sticky top-0 z-50 bg-[#0B4E84] text-white shadow-md border-b-2 border-[#F28C28]">
        {/* Top Nav Row */}
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="flex items-center justify-between py-2 border-b border-white/20">
            {/* Back Button & Logo/Brand (Minimal) */}
            <div className="flex items-center space-x-4">
              <button onClick={handleBackClick} className="flex items-center text-white/80 hover:text-white transition-colors text-sm font-semibold uppercase tracking-wider">
                 &larr; Back
              </button>
              <div className="font-bold tracking-wider hidden md:block">
                <span className="block text-sm sm:text-base">WBPSC Mock Test Portal</span>
                <span className="text-white/80 block text-[10px] sm:text-xs">WBPSC Miscellaneous Services Recruitment (Pre) Exam 2023</span>
              </div>
            </div>
            
            {/* Nav Links Desktop */}
            <nav className="hidden md:flex items-center space-x-6 text-sm font-semibold tracking-wider uppercase">
              <Link to="/" className="hover:text-[#F28C28] transition-colors">Home</Link>
              <Link to="/exams" className="hover:text-[#F28C28] transition-colors">Mock Exams</Link>
              <Link to="/leaderboard" className="hover:text-[#F28C28] transition-colors">Leaderboard</Link>
              {isAdmin && <Link to="/admin" className="hover:text-[#F28C28] transition-colors text-amber-200">Admin</Link>}
              {user && <Link to="/dashboard" className="hover:text-[#F28C28] transition-colors">Dashboard</Link>}
            </nav>

            {/* Auth / Menu Toggle */}
            <div className="flex items-center space-x-4">
              {user ? (
                <button onClick={() => logout()} className="hidden md:flex items-center space-x-1 hover:text-[#F28C28] transition-colors text-sm uppercase font-semibold">
                  <LogOut className="w-4 h-4" /> <span>Logout</span>
                </button>
              ) : (
                <button onClick={() => setShowAuthModal(true)} className="hidden md:flex items-center space-x-1 hover:text-[#F28C28] transition-colors text-sm uppercase font-semibold">
                  <LogIn className="w-4 h-4" /> <span>Login</span>
                </button>
              )}
              <button className="md:hidden p-1" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
          
          {/* Mobile Nav Menu */}
          {isMenuOpen && (
            <div className="md:hidden py-2 space-y-2 border-b border-white/20 text-sm font-semibold uppercase tracking-wider">
              <Link to="/" className="block px-2 py-1 hover:text-[#F28C28]">Home</Link>
              <Link to="/exams" className="block px-2 py-1 hover:text-[#F28C28]">Mock Exams</Link>
              <Link to="/leaderboard" className="block px-2 py-1 hover:text-[#F28C28]">Leaderboard</Link>
              {isAdmin && <Link to="/admin" className="block px-2 py-1 text-amber-200">Admin</Link>}
              {user && <Link to="/dashboard" className="block px-2 py-1 hover:text-[#F28C28]">Dashboard</Link>}
              {user ? (
                 <button onClick={() => { logout(); setIsMenuOpen(false); }} className="block px-2 py-1 hover:text-[#F28C28] text-left w-full">Logout</button>
              ) : (
                 <button onClick={() => { setShowAuthModal(true); setIsMenuOpen(false); }} className="block px-2 py-1 hover:text-[#F28C28] text-left w-full">Login</button>
              )}
            </div>
          )}

          {/* Exam Stats Row */}
          <div className="flex flex-wrap items-center justify-between py-2 sm:py-3 text-sm gap-y-2">
            <div className="flex items-center space-x-4">
              <div className="flex bg-[#F0F4F8] rounded-full p-1 shadow-inner border border-slate-200">
                <button
                  onClick={() => setMode('Practice')}
                  className={`px-4 py-1.5 sm:px-6 rounded-full text-xs font-extrabold uppercase transition-all duration-300 ${mode === 'Practice' ? 'bg-[#1D4ED8] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Practice Mode
                </button>
                <button
                  onClick={() => setMode('Study')}
                  className={`px-4 py-1.5 sm:px-6 rounded-full text-xs font-extrabold uppercase transition-all duration-300 ${mode === 'Study' ? 'bg-[#F97316] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Study Mode
                </button>
              </div>
              <div className="hidden sm:flex items-center space-x-4 font-medium text-blue-100">
                <span>Attempted: {attemptedCount}/{questions.length}</span>
                {mode === 'Practice' && <span>Reviewed: {reviewedCount}</span>}
              </div>
            </div>
            
            <div className="flex items-center space-x-3 sm:space-x-4 font-mono font-bold text-lg">
              <Clock className="w-5 h-5 text-[#F28C28]" />
              <span className={timeLeft < 300 ? 'text-red-400 animate-pulse' : ''}>{formatTime(timeLeft)}</span>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="h-1 bg-[#0A4F8A] w-full absolute bottom-0 left-0">
            <div className="h-full bg-[#10B981] transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 flex flex-col md:flex-row gap-6 relative">
        {loading ? (
          <div className="flex justify-center py-20 text-[#0B4E84] w-full">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0B4E84]"></div>
          </div>
        ) : questions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-[#0B4E84] w-full bg-white rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-xl font-bold mb-2">No Questions Found</h2>
            <p className="text-slate-600 mb-6">There are no previous year questions available for this exam yet.</p>
            {isAdmin && (
              <Link to="/admin/upload" className="px-6 py-2 bg-[#0B4E84] text-white rounded-lg font-bold hover:bg-[#0A4F8A] transition-colors">
                Upload Questions
              </Link>
            )}
          </div>
        ) : (
          <>
        <div className="w-full md:w-3/4 space-y-6 pb-24 md:pb-0">
          {questions.map((q, index) => {
            const isSubmitted = mode === 'Study' || submittedAnswers[q.id];
            const isMarked = markedForReview[q.id];
            const isExpanded = expandedExplanations[q.id] || (mode === 'Study' && expandedExplanations[q.id] !== false);
            
            return (
              <div id={`q-${q.id}`} key={q.id} className="bg-[#FFFFFF] rounded-xl shadow-sm border border-[#E5E7EB] overflow-hidden scroll-mt-36">
                <div className="p-5 sm:p-6">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-bold text-[#1F2937] text-base leading-snug">{index + 1}. {q.text}</h3>
                    {mode === 'Practice' && isMarked && (
                       <span className="bg-orange-100 text-[#F28C28] text-xs font-bold px-2 py-1 rounded flex items-center shrink-0 ml-4">
                         <Flag className="w-3 h-3 mr-1" /> Marked
                       </span>
                    )}
                  </div>
                  
                  <div className="flex space-x-2 mb-6">
                    <span className="text-[#3B82F6] px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border border-[#3B82F6]">{q.topic}</span>
                    <span className="text-slate-600 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border border-slate-400">{q.difficulty}</span>
                    <span className="bg-slate-50 text-slate-500 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border border-slate-200">PYQ</span>
                  </div>

                  <div className="space-y-3 mb-6">
                    {q.options.map((opt, optIndex) => {
                      const isSelected = selectedAnswers[q.id] === optIndex;
                      const isCorrect = q.correctOptionIndex === optIndex;
                      
                      let optionClass = "border-slate-200 hover:bg-slate-50 bg-white";
                      let indicatorClass = "border-slate-300 text-slate-500 bg-white";
                      let letterColor = "text-slate-600";
                      let rightText = "";
                      
                      if (isSelected && !isSubmitted) {
                        optionClass = "border-[#1D4ED8] bg-blue-50/30";
                        indicatorClass = "border-[#1D4ED8] bg-[#1D4ED8] text-white";
                        letterColor = "text-white";
                      } else if (isSubmitted) {
                        if (isCorrect) {
                          optionClass = "border-[#10B981] bg-[#10B981]/10";
                          indicatorClass = "border-[#10B981] bg-[#10B981] text-white";
                          letterColor = "text-white";
                          rightText = "Correct";
                        } else if (isSelected) {
                          optionClass = "border-[#EF4444] bg-[#EF4444]/10";
                          indicatorClass = "border-[#EF4444] bg-[#EF4444] text-white";
                          letterColor = "text-white";
                          rightText = "Incorrect";
                        }
                      }

                      return (
                        <div 
                          key={optIndex}
                          onClick={() => handleSelectOption(q.id, optIndex)}
                          className={`flex items-center p-3 sm:p-4 rounded-xl border-2 cursor-pointer transition-colors ${optionClass} ${isSubmitted ? 'cursor-default' : ''}`}
                        >
                          <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 mr-4 transition-colors ${indicatorClass} font-bold text-xs ${letterColor}`}>
                            {String.fromCharCode(65 + optIndex)}
                          </div>
                          <span className="text-[#1F2937] text-sm font-medium flex-1">{opt}</span>
                          {rightText && <span className={`text-xs font-bold ml-2 ${isCorrect ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>{rightText}</span>}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 mt-5">
                    {mode === 'Practice' && !isSubmitted && (
                      <button 
                        onClick={() => handleToggleReview(q.id)}
                        className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-colors border-2 ${isMarked ? 'bg-orange-50 border-[#F97316] text-[#F97316]' : 'bg-white border-slate-200 text-[#0B4E84] hover:bg-slate-50'}`}
                      >
                        {isMarked ? 'Unmark Review' : 'Mark for Review'}
                      </button>
                    )}
                    
                    {mode === 'Practice' && (
                      <button 
                        onClick={() => handleSubmit(q.id)}
                        disabled={selectedAnswers[q.id] === undefined || isSubmitted}
                        className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm ${
                          isSubmitted 
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                            : selectedAnswers[q.id] !== undefined
                              ? 'bg-[#1D4ED8] hover:bg-blue-800 text-white'
                              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isSubmitted ? 'Submitted ✓' : 'Submit'}
                      </button>
                    )}

                    {(isSubmitted || mode === 'Study') && (
                      <button 
                        onClick={() => handleToggleExplanation(q.id)}
                        className="flex items-center px-5 py-2.5 rounded-lg text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors shadow-sm"
                      >
                        {isExpanded ? (
                          <><ChevronUp className="w-4 h-4 mr-1" /> Collapse Explanation</>
                        ) : (
                          <><ChevronDown className="w-4 h-4 mr-1" /> Show Explanation</>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (isSubmitted || mode === 'Study') && (
                  <div className="bg-slate-50 border-t border-[#E5E7EB] p-5 sm:p-6">
                    <div className="mb-3 flex items-center">
                      <span className="text-xs font-bold text-green-700 uppercase tracking-wider bg-green-100 px-2 py-1 rounded">Correct Answer: {String.fromCharCode(65 + q.correctOptionIndex)}</span>
                    </div>
                    <div className="text-[#1F2937] leading-relaxed text-sm sm:text-base">
                      {q.explanation}
                    </div>
                    {q.keyConcept && (
                      <div className="mt-4 pt-4 border-t border-slate-200">
                        <strong className="text-xs uppercase tracking-wider text-slate-500">Key Concept:</strong>
                        <p className="mt-1 text-sm text-[#0B4E84] font-medium">{q.keyConcept}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        {/* Desktop Floating Navigator & Mobile Bottom Sheet */}
        <div className="w-full md:w-1/4">
          <div className="sticky top-36 bg-white p-4 rounded-xl shadow-sm border border-slate-200 hidden md:block">
            <h3 className="font-bold text-[#0B4E84] mb-3 text-sm uppercase tracking-wider">Navigator</h3>
            <div className="grid grid-cols-5 gap-2 max-h-[60vh] overflow-y-auto pr-2">
              {questions.map((q, idx) => {
                const isAttempted = submittedAnswers[q.id];
                const isMarked = markedForReview[q.id];
                
                let bg = "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200";
                if (isMarked) bg = "bg-orange-100 text-orange-700 border-orange-300";
                else if (isAttempted) bg = "bg-blue-100 text-blue-700 border-blue-300";
                
                return (
                  <a 
                    key={q.id}
                    href={`#q-${q.id}`}
                    className={`w-full aspect-square rounded flex items-center justify-center text-xs font-bold border transition-colors ${bg}`}
                  >
                    {idx + 1}
                  </a>
                );
              })}
            </div>
          </div>
          
          {/* Mobile Bottom Navigation Bar */}
          <div className="fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 p-3 flex md:hidden items-center justify-between shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-40">
             <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
               {attemptedCount} / {questions.length} Done
             </div>
             <div className="flex space-x-2">
               <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-bold">Top</button>
             </div>
          </div>
        </div>
        </>
        )}
      </div>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
  );
}
