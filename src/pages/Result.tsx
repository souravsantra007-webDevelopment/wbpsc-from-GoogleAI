import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-error-handler';
import { CheckCircle, XCircle, ArrowLeft, Award, HelpCircle } from 'lucide-react';

export default function Result() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState<any>(null);
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!attemptId || !user) return;
      try {
        const attemptRef = doc(db, 'attempts', attemptId);
        const attemptSnap = await getDoc(attemptRef);
        if (!attemptSnap.exists() || attemptSnap.data().userId !== user.uid) {
           navigate('/dashboard');
           return;
        }
        const attemptData = attemptSnap.data();
        if (attemptData.status !== 'completed') {
           navigate(`/test/${attemptId}`);
           return;
        }
        setAttempt(attemptData);

        const examRef = doc(db, 'exams', attemptData.examId);
        const examSnap = await getDoc(examRef);
        if (examSnap.exists()) {
           setExam(examSnap.data());
           
           const qRef = collection(db, 'exams', examSnap.id, 'questions');
           const qSnap = await getDocs(query(qRef, where('examId', '==', examSnap.id)));
           const qData = qSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
           setQuestions(qData);
        }

      } catch (error) {
         handleFirestoreError(error, OperationType.GET, 'attempts/result');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [attemptId, user, navigate]);

  if (loading) return <div className="text-center py-20 text-slate-500">Loading Result...</div>;
  if (!attempt || !exam) return <div className="text-center py-20 text-slate-500">Result not found.</div>;

  const pointsPerQuestion = exam.totalMarks / (questions.length || 1);
  const correctCount = Math.round(attempt.score / pointsPerQuestion);
  const totalQuestions = questions.length;
  const attemptedCount = Object.keys(attempt.answers || {}).length;
  const incorrectCount = attemptedCount - correctCount;
  const unattemptedCount = totalQuestions - attemptedCount;
  
  const percentage = Math.round((attempt.score / exam.totalMarks) * 100);

  return (
    <div className="space-y-6 max-w-4xl mx-auto w-full">
      <Link to="/dashboard" className="inline-flex items-center text-sm font-medium text-[#004e8a] hover:underline mb-4">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
      </Link>

      <div className="bg-white rounded border border-blue-200 shadow-sm overflow-hidden">
         <div className="bg-[#004e8a] p-8 text-center text-white relative">
            <div className="absolute top-4 right-4 opacity-20">
               <Award className="w-24 h-24" />
            </div>
            <h2 className="text-3xl font-bold mb-2">Result Analysis</h2>
            <p className="text-blue-100 text-lg">{exam.title}</p>
            
            <div className="mt-8 inline-block bg-white text-[#004e8a] p-6 rounded-full shadow-lg border-4 border-blue-300 transform transition-transform hover:scale-105">
               <div className="text-5xl font-black">{percentage}%</div>
               <div className="text-sm font-bold uppercase tracking-widest mt-1">Score</div>
            </div>
         </div>
         
         <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-100 border-b border-slate-100 text-center bg-slate-50">
            <div className="p-4">
               <div className="text-2xl font-bold text-slate-800">{attempt.score} <span className="text-sm font-normal text-slate-500">/ {exam.totalMarks}</span></div>
               <div className="text-xs font-semibold text-slate-500 uppercase mt-1">Marks Obtained</div>
            </div>
            <div className="p-4">
               <div className="text-2xl font-bold text-green-600">{correctCount}</div>
               <div className="text-xs font-semibold text-slate-500 uppercase mt-1">Correct</div>
            </div>
            <div className="p-4">
               <div className="text-2xl font-bold text-red-500">{incorrectCount}</div>
               <div className="text-xs font-semibold text-slate-500 uppercase mt-1">Incorrect</div>
            </div>
            <div className="p-4">
               <div className="text-2xl font-bold text-slate-400">{unattemptedCount}</div>
               <div className="text-xs font-semibold text-slate-500 uppercase mt-1">Unattempted</div>
            </div>
         </div>
      </div>

      <div className="bg-white rounded border border-blue-200 shadow-sm">
         <div className="bg-blue-50 border-b border-blue-200 px-6 py-4 font-bold text-[#004e8a] flex items-center shadow-inner">
            <HelpCircle className="w-5 h-5 mr-2" /> Question-wise Analysis
         </div>
         <div className="divide-y divide-slate-100">
            {questions.map((q, idx) => {
               const userAnswer = attempt.answers?.[q.id];
               const isCorrect = userAnswer === q.correctOptionIndex;
               const isUnattempted = userAnswer === undefined;
               
               return (
                  <div key={q.id} className="p-6 transition-colors hover:bg-slate-50">
                     <div className="flex items-start">
                        <div className="mr-4 mt-1 shrink-0">
                           {isCorrect ? (
                              <CheckCircle className="w-6 h-6 text-green-500" />
                           ) : isUnattempted ? (
                              <div className="w-6 h-6 rounded-full border-2 border-slate-300 flex items-center justify-center text-xs font-bold text-slate-400">-</div>
                           ) : (
                              <XCircle className="w-6 h-6 text-red-500" />
                           )}
                        </div>
                        <div className="flex-grow">
                           <div className="flex justify-between items-start mb-2">
                              <span className="text-sm font-bold text-slate-500">Q{idx + 1}.</span>
                              <span className="text-xs font-medium px-2 py-1 bg-slate-100 text-slate-600 rounded">
                                 {isCorrect ? `+${pointsPerQuestion}` : isUnattempted ? '0' : '0'} marks
                              </span>
                           </div>
                           <h4 className="text-slate-800 font-medium mb-4">{q.text}</h4>
                           
                           <div className="space-y-2 mb-4">
                              {q.options.map((opt: string, optIdx: number) => {
                                 let bgClass = "bg-white border-slate-200";
                                 let textClass = "text-slate-600";
                                 
                                 if (optIdx === q.correctOptionIndex) {
                                    bgClass = "bg-green-50 border-green-300 shadow-sm";
                                    textClass = "text-green-800 font-medium";
                                 } else if (optIdx === userAnswer) {
                                    bgClass = "bg-red-50 border-red-300 shadow-sm text-red-800 line-through decoration-red-300";
                                    textClass = "text-red-800";
                                 }

                                 return (
                                    <div key={optIdx} className={`p-3 border rounded text-sm ${bgClass} ${textClass}`}>
                                       {optIdx + 1}. {opt}
                                       {optIdx === q.correctOptionIndex && <span className="float-right text-xs bg-green-200 text-green-800 px-2 rounded-full">Correct</span>}
                                       {optIdx === userAnswer && optIdx !== q.correctOptionIndex && <span className="float-right text-xs bg-red-200 text-red-800 px-2 rounded-full">Your Answer</span>}
                                    </div>
                                 );
                              })}
                           </div>

                           {q.explanation && (
                              <div className="bg-amber-50 border border-amber-200 rounded p-4 text-sm">
                                 <span className="font-bold text-amber-800 block mb-1">Explanation:</span>
                                 <span className="text-slate-700">{q.explanation}</span>
                              </div>
                           )}
                        </div>
                     </div>
                  </div>
               );
            })}
         </div>
      </div>
    </div>
  );
}
