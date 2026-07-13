import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Clock, AlertCircle, Bookmark, Menu, X, Sun, Moon } from 'lucide-react';
import logo from '../assets/images/regenerated_image_1779111869605.png';

interface Question {
  id: string;
  text: string;
  options: string[];
  correct_option_index: number; // NOTE: For security this should ideally be stripped on the backend or in rules before sending to client, but keeping it simple.
  explanation: string;
}

export default function TestTaker() {
  const { examId } = useParams<{ examId: string }>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const attemptId = searchParams.get('attempt');
  
  const { user, darkMode, toggleDarkMode } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState<any>(null);
  const [attempt, setAttempt] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  // Warn on tab close/reload
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'You are leaving the exam, data will not get saved.';
      return 'You are leaving the exam, data will not get saved.';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const toggleBookmark = (questionId: string) => {
    setBookmarks(prev => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  // Save bookmarks to localStorage on change
  useEffect(() => {
    if (!attemptId) return;
    try {
      localStorage.setItem(`exam_bookmarks_${attemptId}`, JSON.stringify(bookmarks));
    } catch (e) {
      console.error("Failed to save bookmarks to localStorage", e);
    }
  }, [bookmarks, attemptId]);

  useEffect(() => {
    const fetchData = async () => {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      if (!examId || !attemptId || !user) {
         navigate('/exams');
         return;
      }
      try {
        const { data: attemptData, error: attemptError } = await supabase
          .from('attempts')
          .select('*')
          .eq('id', attemptId)
          .single();

        if (attemptError || !attemptData) {
           navigate('/exams');
           return;
        }

        if (attemptData.user_id !== (user.uid || user.id)) {
           navigate('/exams');
           return;
        }
        
        setAttempt(attemptData);
        setAnswers(attemptData.answers || {});

        // Restore bookmarks from localStorage
        try {
          const savedBookmarks = localStorage.getItem(`exam_bookmarks_${attemptId}`);
          if (savedBookmarks) {
            setBookmarks(JSON.parse(savedBookmarks));
          }
        } catch (e) {
          console.error("Failed to load saved bookmarks", e);
        }

        const { data: examData, error: examError } = await supabase
          .from('exams')
          .select('*')
          .eq('id', examId)
          .single();

        if (examError || !examData) {
           navigate('/exams');
           return;
        }
        setExam(examData);

        // Normalize URL if needed to match /wbpscportal/mocktest/:category/:examType/:examId
        const currentPathname = window.location.pathname;
        if (currentPathname.startsWith('/test/')) {
          const category = (examData.type || 'miscellaneous').toLowerCase();
          const examType = examData.is_paid ? 'premiumTest' : 'freeTest';
          navigate(`/wbpscportal/mocktest/${category}/${examType}/${examId}${window.location.search}`, { replace: true });
        }

        // Calculate time remaining based on duration and startedAt
        const startedTime = new Date(attemptData.started_at).getTime() || Date.now();
        const durationMs = examData.duration * 60 * 1000;
        const endTime = startedTime + durationMs;
        const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        setTimeLeft(remaining);

        // Fetch questions
        if (examData.id) {
          const { data: qData, error: qError } = await supabase
            .from('questions')
            .select('*')
            .eq('exam_id', examData.id);

          if (!qError && qData) {
             setQuestions(qData as Question[]);
          }
        }

        if (attemptData.status === 'completed') {
           navigate(`/result/${attemptId}`);
        }

      } catch (error) {
         console.error("Error fetching test data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [examId, attemptId, user, navigate]);

  useEffect(() => {
    if (loading || !exam || timeLeft <= 0) return;
    const timer = setInterval(() => {
       setTimeLeft(prev => {
         if (prev <= 1) {
            submitExam();
            return 0;
         }
         return prev - 1;
       })
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, exam, timeLeft]);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
     setAnswers(prev => ({
       ...prev,
       [questionId]: optionIndex
     }));
  };

  const submitExam = async () => {
    if (!attemptId) return;
    setSubmitting(true);
    try {
      // Calculate score. 
      // NOTE: In a real architecture, score calculation MUST happen securely (either via cloud function or using a separate hidden correct answers collection). Since no cloud functions are allowed by default, we calculate here and save.
      
      let score = 0;
      const pointsPerQuestion = exam.total_marks / (questions.length || 1);
      
      questions.forEach(q => {
         if (answers[q.id] === q.correct_option_index) {
            score += pointsPerQuestion;
         }
      });

      const { error } = await supabase
        .from('attempts')
        .update({
          answers,
          score,
          status: 'completed',
          submitted_at: new Date().toISOString()
        })
        .eq('id', attemptId);

      if (error) throw error;
      
      navigate(`/result/${attemptId}`);
    } catch (error) {
      console.error("Failed to submit exam", error);
      alert("Failed to submit exam");
    } finally {
      setSubmitting(false);
      setShowConfirmModal(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => {
           console.log("Could not exit fullscreen: " + err);
        });
      }
    }
  };

  const saveDraft = async () => {
     if (!isSupabaseConfigured || !attemptId) return;
     try {
       await supabase.from('attempts').update({ answers }).eq('id', attemptId);
       console.log('Answers auto-saved');
     } catch (error) {
       console.error("Failed to auto-save", error);
     }
  };

  // Auto-save every 2 minutes
  useEffect(() => {
     if (loading || submitting) return;
     const interval = setInterval(() => {
        saveDraft();
     }, 120000);
     return () => clearInterval(interval);
  }, [answers, loading, submitting]);


  const formatTime = (seconds: number) => {
     const h = Math.floor(seconds / 3600);
     const m = Math.floor((seconds % 3600) / 60);
     const s = seconds % 60;
     if (h > 0) return `${h}h ${m}m ${s}s`;
     return `${m}m ${s}s`;
  };

  if (loading) {
    return (
      <div className="h-[100dvh] w-screen flex flex-col items-center justify-center bg-slate-50 relative">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#004e8a]"></div>
        <div className="text-center mt-4 font-bold text-slate-500">Loading Exam Content...</div>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="h-[100dvh] w-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="text-center p-8 bg-white border border-slate-200 rounded-xl shadow-sm max-w-md">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">No Questions Found</h2>
          <p className="text-slate-600 mb-6 text-sm">There are no questions available for this exam yet.</p>
          <button onClick={() => navigate('/exams')} className="px-6 py-2 bg-[#004e8a] text-white rounded font-bold hover:bg-opacity-90 transition-all text-sm">
            Back to Exams
          </button>
        </div>
      </div>
    );
  }

  const q = questions[currentQuestionIndex];

  return (
    <div className="h-[100dvh] w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 relative select-none transition-colors duration-300">
      {/* Background Watermark/Pattern styling (CSS based map/emblem feel) */}
      <div className="fixed inset-0 pointer-events-none z-0 flex overflow-hidden justify-center items-center">
        <img 
          src={logo} 
          alt="Satyameva Jayate Emblem" 
          className="absolute opacity-[0.03] dark:opacity-[0.01] grayscale w-[500px] top-1/4 left-0 md:left-[-100px] mix-blend-multiply dark:mix-blend-screen"
        />
        <img 
          src="https://upload.wikimedia.org/wikipedia/commons/1/13/India_West_Bengal_locator_map.svg" 
          alt="West Bengal Map" 
          className="absolute opacity-[0.03] dark:opacity-[0.01] grayscale w-[800px] bottom-0 right-0 md:right-[-200px] mix-blend-multiply dark:mix-blend-screen"
        />
      </div>

      {/* Sticky Header with Logo, Brand, and Sticky Navigation */}
      <div className="sticky top-0 z-30 flex flex-col bg-white dark:bg-slate-900 shrink-0 shadow-md transition-colors duration-300">
        <header className="border-b-4 border-psc-brown px-4 sm:px-6 py-2.5 relative">
          <div className="max-w-7xl mx-auto flex flex-col space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5 cursor-pointer" onClick={() => setPendingNavigation('/')}>
                {/* Emblem Logo */}
                <div className="w-8 h-10 sm:w-10 sm:h-12 flex items-center justify-center shrink-0">
                   <img src={logo} alt="Emblem" className="w-full h-auto drop-shadow-sm" />
                </div>
                <div className="flex flex-col justify-center">
                  <h1 className="text-xs sm:text-sm md:text-base font-extrabold tracking-wider text-[#0a365e] dark:text-orange-200 uppercase leading-tight" style={{ fontFamily: 'Verdana' }}>
                    WBPSC Mock Test Portal
                  </h1>
                  <h2 className="text-[8px] sm:text-[9px] font-bold tracking-tight text-[#8B5A2B] dark:text-slate-300 uppercase leading-none mt-0.5">
                    Preparation Passion Profession
                  </h2>
                </div>
              </div>

              {/* Right section: Exam Title & Clock Timer */}
              <div className="flex items-center space-x-4">
                <div className="hidden lg:flex flex-col text-right max-w-xs">
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Active Exam</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate" title={exam.title}>{exam.title}</span>
                </div>
                
                <div className="flex items-center gap-2 md:border-l md:border-slate-200 dark:border-slate-800 md:pl-4">
                  <div className={`flex items-center font-mono font-bold text-xs sm:text-sm px-2.5 py-1 rounded-lg border ${
                    timeLeft < 300 
                      ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 animate-pulse' 
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}>
                    <Clock className="w-3.5 h-3.5 mr-1 shrink-0" />
                    <span>{formatTime(timeLeft)}</span>
                  </div>
                </div>

                {/* Submit button on mobile/tablet */}
                <button
                  onClick={() => setShowConfirmModal(true)}
                  className="lg:hidden bg-[#8B5A2B] hover:bg-[#6f4520] active:scale-95 text-white text-[11px] font-bold px-3 py-1.5 rounded shadow transition-all uppercase tracking-wider cursor-pointer"
                >
                  Submit
                </button>

                {/* Hamburger button for mobile menu */}
                <div className="md:hidden">
                  <button 
                    onClick={() => setIsMenuOpen(!isMenuOpen)} 
                    className="text-psc-blue-dark dark:text-slate-300 focus:outline-none flex flex-col justify-center items-center p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                  >
                    {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Visual Progress Bar inside header */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#0a365e] dark:text-orange-200 uppercase tracking-wider text-[10px]">Test Progress:</span>
                <span className="font-bold font-mono text-slate-700 dark:text-slate-300 text-[11px]">
                  {questions.filter(qItem => answers[qItem.id] !== undefined).length} of {questions.length} Questions Attempted ({questions.length > 0 ? Math.round((questions.filter(qItem => answers[qItem.id] !== undefined).length / questions.length) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full sm:max-w-md flex items-center gap-3">
                <div className="flex-grow bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-200/80 dark:border-slate-700 shadow-inner">
                  <div 
                    className="bg-gradient-to-r from-psc-blue to-[#004e8a] dark:from-psc-brown dark:to-orange-500 h-full rounded-full transition-all duration-300" 
                    style={{ width: `${questions.length > 0 ? Math.round((questions.filter(qItem => answers[qItem.id] !== undefined).length / questions.length) * 100) : 0}%` }}
                  />
                </div>
              </div>
            </div>

          </div>
        </header>

        {/* Navigation Bar inside TestTaker */}
        <nav className={`bg-psc-blue dark:bg-slate-800 text-white shadow-md border-b border-psc-blue-dark dark:border-slate-900 ${isMenuOpen ? 'block' : 'hidden'} md:block transition-colors duration-300`}>
          <div className="max-w-7xl mx-auto px-4">
            <ul className="flex flex-col md:flex-row text-xs font-bold tracking-wider">
              <li>
                <button 
                  onClick={() => { setIsMenuOpen(false); setPendingNavigation('/'); }} 
                  className="w-full text-left md:w-auto block px-4 py-2 hover:bg-[#8B5A2B] dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none font-bold"
                >
                  Home
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setIsMenuOpen(false); setPendingNavigation('/exams'); }} 
                  className="w-full text-left md:w-auto block px-4 py-2 hover:bg-[#8B5A2B] dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none font-bold"
                >
                  Mock Exams
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setIsMenuOpen(false); setPendingNavigation('/leaderboard'); }} 
                  className="w-full text-left md:w-auto block px-4 py-2 hover:bg-[#8B5A2B] dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none font-bold"
                >
                  Leaderboard
                </button>
              </li>
              {user && (
                <li>
                  <button 
                    onClick={() => { setIsMenuOpen(false); setPendingNavigation('/dashboard'); }} 
                    className="w-full text-left md:w-auto block px-4 py-2 hover:bg-[#8B5A2B] dark:hover:bg-slate-700 transition-colors uppercase border-b border-psc-blue-dark dark:border-slate-900 md:border-none font-bold"
                  >
                    Dashboard
                  </button>
                </li>
              )}
              <li className="flex-grow hidden md:block"></li>
              <li className="flex items-center px-4 py-1.5 justify-between md:justify-center border-b border-psc-blue-dark dark:border-slate-900 md:border-none">
                <span className="md:hidden text-[10px] font-bold tracking-wider uppercase text-slate-300">Theme</span>
                <button 
                  onClick={toggleDarkMode}
                  className="p-1.5 rounded-full text-white hover:bg-psc-brown dark:hover:bg-slate-700 transition-all flex items-center justify-center focus:outline-none"
                  title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                  id="test-dark-mode-toggle"
                >
                  {darkMode ? (
                    <Sun className="w-4 h-4 text-amber-300 animate-pulse" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-200" />
                  )}
                  <span className="md:hidden ml-1.5 uppercase text-[10px] font-bold tracking-wider">
                    {darkMode ? "Light Mode" : "Dark Mode"}
                  </span>
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </div>

      {/* Main Workspace (Takes exactly the remaining viewport height) */}
      <div className="flex-grow flex flex-col lg:flex-row p-3 md:p-4 gap-4 overflow-hidden z-10 relative">
        
        {/* Left Side: Question and Options Card (Main Test Area) */}
        <div className="flex-grow flex flex-col min-w-0 h-full overflow-hidden">
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-full overflow-hidden transition-colors duration-300">
            
            {/* Card Header */}
            <div className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 px-4 py-2 flex justify-between items-center shrink-0">
              <div className="flex items-center space-x-2">
                <span className="bg-[#004e8a]/10 dark:bg-orange-500/20 text-[#004e8a] dark:text-orange-300 px-2.5 py-0.5 rounded text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                  Question {currentQuestionIndex + 1} of {questions.length}
                </span>
                {answers[q.id] !== undefined && (
                  <span className="bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-300 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border border-green-200 dark:border-green-900/50">
                    Saved
                  </span>
                )}
              </div>
              
              <button
                id={`bookmark-btn-${q.id}`}
                onClick={() => toggleBookmark(q.id)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                  bookmarks[q.id]
                    ? 'bg-amber-500 border-amber-500 text-white shadow-sm hover:bg-amber-600'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
                title={bookmarks[q.id] ? "Remove Bookmark" : "Bookmark Question"}
              >
                <Bookmark className={`w-3 h-3 ${bookmarks[q.id] ? 'fill-current' : ''}`} />
                <span>{bookmarks[q.id] ? 'Bookmarked' : 'Bookmark'}</span>
              </button>
            </div>

            {/* Scrollable Question & Options body */}
            <div className="flex-grow p-3 sm:p-4 overflow-y-auto space-y-4">
              
              {/* Question container with lower/compact text size */}
              <div className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-3 sm:p-3.5 shadow-inner transition-colors duration-300">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-normal">
                  {q.text}
                </h3>
              </div>

              {/* Options list styled cleanly aligned with PYQ list */}
              <div className="space-y-2">
                {q.options.map((option, index) => {
                  const isSelected = answers[q.id] === index;
                  
                  // Clean, high-density colors in theme of Blue/Brown
                  const optionClass = isSelected 
                    ? 'border-[#004e8a] dark:border-orange-500 bg-blue-50/20 dark:bg-orange-500/10 shadow-sm ring-1 ring-[#004e8a] dark:ring-orange-500' 
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700';
                  
                  const indicatorClass = isSelected 
                    ? 'border-[#004e8a] dark:border-orange-500 bg-[#004e8a] dark:bg-orange-500 text-white' 
                    : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900';
                  
                  const letterColor = isSelected 
                    ? 'text-white' 
                    : 'text-slate-600 dark:text-slate-300';

                  return (
                    <div 
                      key={index} 
                      onClick={() => handleSelectOption(q.id, index)}
                      className={`flex items-center p-2 rounded-lg border-2 cursor-pointer transition-all ${optionClass}`}
                    >
                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mr-3 transition-colors font-bold text-xs ${indicatorClass} ${letterColor}`}>
                        {String.fromCharCode(65 + index)}
                      </div>
                      <span className="text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium flex-grow">{option}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Card Footer with Previous and Save & Next buttons */}
            <div className="bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 p-3 flex justify-between shrink-0 transition-colors duration-300">
              <button 
                onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
                className="px-4 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                Previous
              </button>
              
              {currentQuestionIndex === questions.length - 1 ? (
                <button 
                  onClick={() => setShowConfirmModal(true)}
                  disabled={submitting}
                  className="px-5 py-1.5 rounded bg-green-600 border border-green-600 text-white font-bold text-xs hover:bg-green-700 disabled:opacity-50 shadow transition-all transform hover:scale-[1.01]"
                >
                  Submit Exam
                </button>
              ) : (
                <button 
                  onClick={() => setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  className="px-5 py-1.5 rounded bg-[#004e8a] dark:bg-orange-600 hover:bg-[#003c6b] dark:hover:bg-orange-700 text-white font-bold text-xs transition-all shadow hover:shadow-md cursor-pointer"
                >
                  Save and Next
                </button>
              )}
            </div>

          </div>
        </div>

        {/* Right Side: Shrunk compact Question Palette */}
        <div className="hidden lg:flex lg:w-52 shrink-0 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm flex-col h-full overflow-hidden transition-colors duration-300">
          
          <div className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 px-3 py-2 font-bold text-[10px] text-[#0a365e] dark:text-orange-200 uppercase tracking-wider shrink-0 flex items-center justify-between">
            <span>Questions Map</span>
            <span className="bg-[#004e8a]/10 dark:bg-orange-500/20 text-[#004e8a] dark:text-orange-300 px-2 py-0.5 rounded text-[10px] font-semibold font-mono">
              {Object.keys(answers).length}/{questions.length}
            </span>
          </div>

          {/* Shrunk compact list grid */}
          <div className="p-2 grid grid-cols-5 gap-1 overflow-y-auto content-start flex-grow">
            {questions.map((qItem, idx) => {
              const isAnswered = answers[qItem.id] !== undefined;
              const isCurrent = currentQuestionIndex === idx;
              
              return (
                <div key={qItem.id} className="relative">
                  <button
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border transition-all cursor-pointer 
                      ${isCurrent ? 'ring-2 ring-[#004e8a] dark:ring-orange-500 ring-offset-1 dark:ring-offset-slate-900 font-black scale-105' : ''}
                      ${isAnswered ? 'bg-[#004e8a] dark:bg-orange-600 text-white border-[#004e8a] dark:border-orange-600 shadow-sm' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}
                    `}
                  >
                    {idx + 1}
                  </button>
                  {bookmarks[qItem.id] && (
                    <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white rounded-full p-0.5 border border-white dark:border-slate-900 shadow-sm flex items-center justify-center z-10">
                      <Bookmark className="w-2 h-2 fill-current text-white" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Compact bottom stats with Submit button */}
          <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 shrink-0 space-y-2">
            <div className="grid grid-cols-2 gap-1 text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <div className="flex items-center">
                <div className="w-2 h-2 rounded-full bg-[#004e8a] dark:bg-orange-500 mr-1 shadow-sm"></div>
                <span>Done: {Object.keys(answers).length}</span>
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 rounded-full bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 mr-1"></div>
                <span>Left: {questions.length - Object.keys(answers).length}</span>
              </div>
              <div className="flex items-center col-span-2">
                <div className="w-2 h-2 rounded-full bg-amber-500 mr-1 shadow-sm"></div>
                <span>Bookmarked: {Object.values(bookmarks).filter(Boolean).length}</span>
              </div>
            </div>

            <button 
              onClick={() => setShowConfirmModal(true)}
              disabled={submitting}
              type="button"
              className="w-full py-1.5 px-3 rounded bg-[#8B5A2B] hover:bg-[#6f4520] active:translate-y-px text-white font-bold transition-all flex items-center justify-center gap-1.5 shadow hover:shadow-md cursor-pointer disabled:opacity-50 text-[10px] uppercase tracking-wider"
            >
              Submit Exam
            </button>
          </div>

        </div>

      </div>

      {/* Warning/Confirmation modal for leaving the exam page */}
      {pendingNavigation && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all">
            <div className="p-5">
              <div className="flex items-center gap-2.5 text-[#f97316] mb-3">
                <AlertCircle className="w-7 h-7 shrink-0 animate-bounce" />
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">You are leaving the exam!</h3>
              </div>
              
              <p className="text-xs sm:text-sm text-slate-600 mb-5 leading-relaxed">
                Your progress for this exam might be saved as a draft, but you are leaving the active exam session. Are you sure you want to exit?
              </p>

              <div className="flex gap-3 justify-end text-xs sm:text-sm">
                <button
                  onClick={() => setPendingNavigation(null)}
                  className="px-4 py-2 rounded border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Stay & Continue
                </button>
                <button
                  onClick={() => {
                    const dest = pendingNavigation;
                    setPendingNavigation(null);
                    navigate(dest);
                  }}
                  className="px-4 py-2 rounded bg-[#8B5A2B] hover:bg-[#6f4520] text-white font-bold transition-colors cursor-pointer"
                >
                  Yes, Leave Exam
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all">
            <div className="p-6">
              <div className="flex items-center gap-3 text-amber-600 mb-4">
                <AlertCircle className="w-8 h-8 shrink-0" />
                <h3 className="text-xl font-bold text-slate-900">Submit Exam?</h3>
              </div>
              
              <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                Are you sure you want to end and submit your exam? You won't be able to change or review your answers once submitted.
              </p>

              <div className="bg-slate-50 rounded-lg p-4 mb-6 space-y-2.5 border border-slate-100 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Total Questions:</span>
                  <span className="text-slate-800 font-bold">{questions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Answered Questions:</span>
                  <span className="text-[#004e8a] font-bold">{Object.keys(answers).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Unanswered Questions:</span>
                  <span className="text-rose-500 font-bold">{questions.length - Object.keys(answers).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Bookmarked Questions:</span>
                  <span className="text-amber-500 font-bold">{Object.values(bookmarks).filter(Boolean).length}</span>
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  disabled={submitting}
                  className="px-4 py-2 text-sm rounded border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={submitExam}
                  disabled={submitting}
                  className="px-5 py-2 text-sm rounded bg-[#004e8a] hover:bg-[#003c6b] text-white font-semibold transition-colors disabled:opacity-50 shadow-sm"
                >
                  {submitting ? 'Submitting...' : 'Confirm Submit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
