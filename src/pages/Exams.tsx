// Exams page implementation
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, getDocs, query, where, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-error-handler';
import { Clock, Award, PlayCircle, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Exam {
  id: string;
  title: string;
  type: string;
  duration: number;
  totalMarks: number;
  isPaid: boolean;
}

export default function Exams() {
  const { user, profile } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchExams = async () => {
      try {
        const q = query(collection(db, 'exams'));
        const querySnapshot = await getDocs(q);
        const examsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Exam[];
        setExams(examsData);
      } catch (error) {
         handleFirestoreError(error, OperationType.GET, 'exams');
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, [user]);

  const handleStartExam = async (exam: Exam) => {
    if (!user) {
      alert("Please login to start the mock test.");
      return;
    }
    
    // Check if the user is allowed to take paid tests. We might have a subscription check here.
    if (exam.isPaid && profile?.role !== 'admin') {
      alert("This is a premium test. Please subscribe to access it.");
      // Redirect to pricing/subscription page
      return;
    }

    try {
      // Create a new Attempt
      const docRef = await addDoc(collection(db, 'attempts'), {
        userId: user.uid,
        userName: profile?.displayName || user.email || 'Anonymous',
        userPhotoURL: profile?.photoURL || user.photoURL || '',
        examId: exam.id,
        examTitle: exam.title,
        score: 0,
        answers: {},
        status: 'in-progress',
        startedAt: serverTimestamp()
      });
      // Redirect to test taking page 
      navigate(`/test/${docRef.id}`);
    } catch (error) {
       handleFirestoreError(error, OperationType.CREATE, 'attempts');
       alert("Could not start the exam. Please try again.");
    }
  };

  const filteredExams = filter === 'All' ? exams : exams.filter(e => e.type === filter);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded border border-psc-brown-light p-6 flex flex-col md:flex-row justify-between items-center shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-psc-blue-dark mb-2 tracking-wide">Available Mock Tests</h2>
          <p className="text-slate-600">Practice with full length test series based on latest syllabus.</p>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-2">
          {['All', 'WBCS', 'Clerkship', 'Miscellaneous'].map(type => (
             <button 
               key={type}
               onClick={() => setFilter(type)}
               className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors shadow-sm ${filter === type ? 'bg-psc-blue text-white shadow-inner' : 'bg-slate-100 text-slate-700 hover:bg-psc-brown hover:text-white'}`}
             >
               {type}
             </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500 font-medium">Loading exams...</div>
      ) : filteredExams.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-psc-brown-light rounded text-slate-500 shadow-sm font-medium tracking-wide">
           No exams available for this category right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExams.map(exam => (
            <div key={exam.id} className="bg-white rounded border border-psc-brown-light shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
              <div className="bg-slate-50 px-4 py-3 border-b border-psc-brown-light flex justify-between items-center">
                <span className="text-xs font-extrabold uppercase tracking-widest text-psc-blue">{exam.type}</span>
                {exam.isPaid ? (
                  <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-1 rounded-full flex items-center shadow-sm border border-amber-200"><Lock className="w-3 h-3 mr-1" /> PREMIUM</span>
                ) : (
                  <span className="bg-green-50 text-green-800 text-[10px] font-bold px-2 py-1 rounded-full shadow-sm border border-green-200">FREE</span>
                )}
              </div>
              <div className="p-5 flex-grow border-b border-dashed border-slate-200">
                <h3 className="text-lg font-bold text-psc-blue-dark mb-4 line-clamp-2">{exam.title}</h3>
                
                <div className="grid grid-cols-2 gap-4 text-sm text-slate-600 mb-2 font-medium">
                  <div className="flex items-center text-psc-brown-dark">
                     <Clock className="w-4 h-4 mr-2" />
                     {exam.duration} mins
                  </div>
                  <div className="flex items-center text-psc-brown-dark">
                     <Award className="w-4 h-4 mr-2" />
                     {exam.totalMarks} marks
                  </div>
                </div>
                
              </div>
              <div className="p-4 bg-slate-50 mt-auto">
                <button 
                  onClick={() => handleStartExam(exam)}
                  className="w-full flex items-center justify-center bg-white text-psc-blue-dark border-2 border-psc-blue-dark hover:bg-psc-blue hover:border-psc-blue hover:text-white font-bold px-4 py-2.5 rounded transition-colors uppercase tracking-wider text-xs shadow-sm"
                >
                  <PlayCircle className="w-4 h-4 mr-2" /> Start Mock Test
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
