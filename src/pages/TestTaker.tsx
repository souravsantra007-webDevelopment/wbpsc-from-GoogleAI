import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc, collection, getDocs, updateDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-error-handler';
import { Clock, AlertCircle } from 'lucide-react';

interface Question {
  id: string;
  text: string;
  options: string[];
  correctOptionIndex: number; // NOTE: For security this should ideally be stripped on the backend or in rules before sending to client, but keeping it simple.
  explanation: string;
}

export default function TestTaker() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState<any>(null);
  const [attempt, setAttempt] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!attemptId || !user) return;
      try {
        const attemptRef = doc(db, 'attempts', attemptId);
        const attemptSnap = await getDoc(attemptRef);
        if (!attemptSnap.exists() || attemptSnap.data().userId !== user.uid) {
           navigate('/exams');
           return;
        }
        const attemptData = attemptSnap.data();
        setAttempt(attemptData);
        setAnswers(attemptData.answers || {});

        const examRef = doc(db, 'exams', attemptData.examId);
        const examSnap = await getDoc(examRef);
        if (!examSnap.exists()) {
           navigate('/exams');
           return;
        }
        const examData = examSnap.data();
        setExam(examData);

        // Calculate time remaining based on duration and startedAt
        const startedTime = attemptData.startedAt?.toMillis() || Date.now();
        const durationMs = examData.duration * 60 * 1000;
        const endTime = startedTime + durationMs;
        const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        setTimeLeft(remaining);

        // Fetch questions
        const qRef = collection(db, 'exams', examSnap.id, 'questions');
        const qSnap = await getDocs(query(qRef, where('examId', '==', examSnap.id)));
        const qData = qSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Question[];
        setQuestions(qData);

        if (attemptData.status === 'completed') {
           navigate(`/result/${attemptId}`);
        }

      } catch (error) {
         handleFirestoreError(error, OperationType.GET, 'attempts/exams/questions');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [attemptId, user, navigate]);

  useEffect(() => {
    if (loading || !exam || timeLeft <= 0) return;
    const timer = setInterval(() => {
       setTimeLeft(prev => {
         if (prev <= 1) {
            submitExam(true);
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

  const submitExam = async (autoSubmit: boolean = false) => {
    if (!autoSubmit && !confirm('Are you sure you want to submit the exam? You cannot change your answers later.')) {
      return;
    }
    setSubmitting(true);
    try {
      // Calculate score. 
      // NOTE: In a real architecture, score calculation MUST happen securely (either via cloud function or using a separate hidden correct answers collection). Since no cloud functions are allowed by default, we calculate here and save.
      
      let score = 0;
      const pointsPerQuestion = exam.totalMarks / (questions.length || 1);
      
      questions.forEach(q => {
         if (answers[q.id] === q.correctOptionIndex) {
            score += pointsPerQuestion;
         }
      });

      const attemptRef = doc(db, 'attempts', attemptId!);
      await updateDoc(attemptRef, {
        answers,
        score,
        status: 'completed',
        submittedAt: serverTimestamp()
      });
      navigate(`/result/${attemptId}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `attempts/${attemptId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const saveDraft = async () => {
     try {
       const attemptRef = doc(db, 'attempts', attemptId!);
       await updateDoc(attemptRef, {
         answers
       });
       console.log('Answers auto-saved');
     } catch (error) {
       console.error("Failed to auto-save");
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

  if (loading) return <div className="text-center py-20 text-slate-500">Loading Exam Content...</div>;
  if (!exam || questions.length === 0) return <div className="text-center py-20 text-slate-500">No questions found for this exam.</div>;

  const q = questions[currentQuestionIndex];

  return (
    <div className="flex flex-col md:flex-row gap-6 max-h-[calc(100vh-140px)]">
      
      {/* Main Test Area */}
      <div className="flex-grow flex flex-col bg-white rounded border border-blue-200 shadow-sm overflow-hidden">
        {/* Test Header */}
        <div className="bg-blue-50 border-b border-blue-200 px-6 py-4 flex justify-between items-center shadow-inner">
           <h2 className="font-bold text-[#004e8a] truncate pr-4">{exam.title}</h2>
           <div className={`flex items-center font-mono font-bold text-lg ${timeLeft < 300 ? 'text-red-600 animate-pulse' : 'text-slate-700'}`}>
             <Clock className="w-5 h-5 mr-2" />
             {formatTime(timeLeft)}
           </div>
        </div>

        {/* Question Area */}
        <div className="flex-grow p-8 overflow-y-auto">
           <div className="mb-8">
             <span className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Question {currentQuestionIndex + 1} of {questions.length}</span>
             <h3 className="text-xl font-medium text-slate-800 mt-2 leading-relaxed">{q.text}</h3>
           </div>

           <div className="space-y-3">
             {q.options.map((option, index) => (
                <label 
                  key={index} 
                  className={`block border rounded-lg p-4 cursor-pointer transition-colors ${answers[q.id] === index ? 'border-[#004e8a] bg-blue-50 shadow-sm ring-1 ring-[#004e8a]' : 'border-slate-200 hover:bg-slate-50 hover:border-blue-200'}`}
                >
                  <div className="flex items-center">
                    <input 
                      type="radio" 
                      name={`question-${q.id}`} 
                      value={index} 
                      checked={answers[q.id] === index}
                      onChange={() => handleSelectOption(q.id, index)}
                      className="w-4 h-4 text-[#004e8a] border-slate-300 focus:ring-[#004e8a]"
                    />
                    <span className="ml-3 text-slate-700">{option}</span>
                  </div>
                </label>
             ))}
           </div>
        </div>

        {/* Test Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-between">
           <button 
             onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
             disabled={currentQuestionIndex === 0}
             className="px-6 py-2 rounded bg-white border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 disabled:opacity-50 transition-colors"
           >
             Previous
           </button>
           
           {currentQuestionIndex === questions.length - 1 ? (
             <button 
               onClick={() => submitExam(false)}
               disabled={submitting}
               className="px-8 py-2 rounded bg-green-600 border border-green-600 text-white font-bold hover:bg-green-700 disabled:opacity-50 shadow transition-transform transform hover:scale-105"
             >
               {submitting ? 'Submitting...' : 'Submit Exam'}
             </button>
           ) : (
             <button 
               onClick={() => setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1))}
               className="px-6 py-2 rounded bg-white border border-[#004e8a] text-[#004e8a] font-medium hover:bg-blue-50 transition-colors"
             >
               Next Question
             </button>
           )}
        </div>
      </div>

      {/* Right Sidebar - Questions Palette */}
      <div className="w-full md:w-72 shrink-0 bg-white rounded border border-blue-200 shadow-sm flex flex-col">
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-3 font-semibold text-[#004e8a] flex items-center shadow-inner">
           Question Palette
        </div>
        <div className="p-4 grid grid-cols-5 gap-2 overflow-y-auto content-start">
           {questions.map((qItem, idx) => {
              const isAnswered = answers[qItem.id] !== undefined;
              const isCurrent = currentQuestionIndex === idx;
              return (
                 <button
                   key={qItem.id}
                   onClick={() => setCurrentQuestionIndex(idx)}
                   className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold border transition-colors 
                     ${isCurrent ? 'ring-2 ring-blue-400 ring-offset-2 ' : ''}
                     ${isAnswered ? 'bg-[#004e8a] text-white border-[#004e8a]' : 'bg-white text-slate-500 border-slate-300 hover:border-slate-400'}
                   `}
                 >
                   {idx + 1}
                 </button>
              );
           })}
        </div>
        <div className="p-4 border-t border-slate-200 bg-slate-50 mt-auto space-y-2 text-xs font-medium text-slate-600 flex flex-col justify-center">
           <div className="flex items-center"><div className="w-4 h-4 rounded-full bg-[#004e8a] mr-2"></div> Answered: {Object.keys(answers).length}</div>
           <div className="flex items-center"><div className="w-4 h-4 rounded-full bg-white border border-slate-300 mr-2"></div> Unanswered: {questions.length - Object.keys(answers).length}</div>
        </div>
      </div>

    </div>
  );
}
