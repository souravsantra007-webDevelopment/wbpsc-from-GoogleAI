// Admin page implementation
import React, { useState, useEffect } from 'react';
import { useAuth, UserProfile } from '../contexts/AuthContext';
import { doc, collection, addDoc, getDocs, updateDoc, deleteDoc, serverTimestamp, query, where, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-error-handler';
import { FileText, Settings, Users, Plus, Edit, Trash2, ArrowLeft, Save, HelpCircle } from 'lucide-react';

interface Exam {
  id: string;
  title: string;
  description: string;
  type: string;
  duration: number;
  totalMarks: number;
  isPaid: boolean;
  createdBy: string;
  createdAt: any;
}

interface Question {
  id: string;
  examId: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export default function Admin() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'exams'|'users'>('exams');
  
  // -- Data States --
  const [exams, setExams] = useState<Exam[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // -- Exam Editor States --
  const [showExamForm, setShowExamForm] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examFormData, setExamFormData] = useState({
    title: '', description: '', type: 'WBCS', duration: 120, totalMarks: 200, isPaid: false
  });

  // -- Exam Detail (Questions) States --
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [questionFormData, setQuestionFormData] = useState({
    text: '', options: ['', '', '', ''], correctOptionIndex: 0, explanation: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'exams') {
        const querySnapshot = await getDocs(collection(db, 'exams'));
        const examsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Exam[];
        setExams(examsData);
      } else if (activeTab === 'users' && profile && ['admin', 'super-admin'].includes(profile.role)) {
        const querySnapshot = await getDocs(collection(db, 'users'));
        const usersData = querySnapshot.docs.map(doc => doc.data() as UserProfile);
        setUsersList(usersData);
      }
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, activeTab === 'exams' ? 'exams' : 'users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile && ['admin', 'super-admin'].includes(profile.role)) {
      if (!selectedExam) {
        fetchData();
      } else {
        fetchQuestions(selectedExam.id);
      }
    }
  }, [profile, activeTab, selectedExam]);

  // --- Exam Form Methods ---
  const handleEditExamClick = (exam: Exam) => {
    setEditingExamId(exam.id);
    setExamFormData({
      title: exam.title,
      description: exam.description || '',
      type: exam.type,
      duration: exam.duration,
      totalMarks: exam.totalMarks,
      isPaid: exam.isPaid
    });
    setShowExamForm(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      if (editingExamId) {
        await updateDoc(doc(db, 'exams', editingExamId), {
          title: examFormData.title, description: examFormData.description, type: examFormData.type,
          duration: Number(examFormData.duration), totalMarks: Number(examFormData.totalMarks), isPaid: examFormData.isPaid
        });
      } else {
        await addDoc(collection(db, 'exams'), {
          ...examFormData, duration: Number(examFormData.duration), totalMarks: Number(examFormData.totalMarks),
          createdBy: user.uid, createdAt: serverTimestamp()
        });
      }
      setShowExamForm(false);
      setEditingExamId(null);
      resetExamForm();
      fetchData();
    } catch (error) {
      handleFirestoreError(error, editingExamId ? OperationType.UPDATE : OperationType.CREATE, 'exams');
    }
  };

  const resetExamForm = () => {
    setExamFormData({ title: '', description: '', type: 'WBCS', duration: 120, totalMarks: 200, isPaid: false });
  };

  const handleDeleteExam = async (id: string) => {
    if (!confirm('Are you sure you want to delete this exam?')) return;
    try { await deleteDoc(doc(db, 'exams', id)); fetchData(); }
    catch (error) { handleFirestoreError(error, OperationType.DELETE, `exams/${id}`); }
  };

  // --- Questions Methods ---
  const fetchQuestions = async (examId: string) => {
    setLoading(true);
    try {
      const qs = await getDocs(query(collection(db, `exams/${examId}/questions`), where("examId", "==", examId)));
      const qData = qs.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Question[];
      setQuestions(qData);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `exams/${examId}/questions`);
    } finally {
      setLoading(false);
    }
  };

  const resetQuestionForm = () => {
    setQuestionFormData({ text: '', options: ['', '', '', ''], correctOptionIndex: 0, explanation: '' });
  };

  const handleOptionChange = (index: number, val: string) => {
    const fresh = [...questionFormData.options];
    fresh[index] = val;
    setQuestionFormData({ ...questionFormData, options: fresh });
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;
    if (questionFormData.options.some(opt => opt.trim() === '')) {
      alert("All options must be filled.");
      return;
    }
    try {
      if (editingQuestionId) {
        await updateDoc(doc(db, `exams/${selectedExam.id}/questions`, editingQuestionId), { ...questionFormData, examId: selectedExam.id });
      } else {
        await addDoc(collection(db, `exams/${selectedExam.id}/questions`), { ...questionFormData, examId: selectedExam.id });
      }
      setShowQuestionForm(false);
      setEditingQuestionId(null);
      resetQuestionForm();
      fetchQuestions(selectedExam.id);
    } catch (error) {
      handleFirestoreError(error, editingQuestionId ? OperationType.UPDATE : OperationType.CREATE, `exams/${selectedExam.id}/questions`);
    }
  };

  const handleEditQuestionClick = (q: Question) => {
    setEditingQuestionId(q.id);
    setQuestionFormData({ text: q.text, options: q.options, correctOptionIndex: q.correctOptionIndex, explanation: q.explanation || '' });
    setShowQuestionForm(true);
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;
    try { await deleteDoc(doc(db, `exams/${selectedExam!.id}/questions`, qId)); fetchQuestions(selectedExam!.id); }
    catch (error) { handleFirestoreError(error, OperationType.DELETE, `exams/${selectedExam!.id}/questions/${qId}`); }
  };

  // --- Users Methods ---
  const handleRoleChange = async (userId: string, newRole: string) => {
    if (!confirm(`Change role to ${newRole}?`)) return;
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
      fetchData();
    } catch(err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  if (!profile || !['admin', 'super-admin'].includes(profile.role)) {
    return (
      <div className="flex justify-center items-center h-64 text-slate-500 font-medium">
        Access Denied. Admins only.
      </div>
    );
  }

  const isSuperAdmin = profile.role === 'super-admin';

  return (
    <div className="flex flex-col md:flex-row gap-6 text-sm font-sans">
      <div className="w-full md:w-64 shrink-0 space-y-2">
        <button onClick={() => { setActiveTab('exams'); setSelectedExam(null); }} className={`w-full text-left px-4 py-3 font-semibold tracking-wider uppercase rounded flex items-center shadow-sm border transition-colors ${activeTab === 'exams' ? 'bg-psc-blue text-white border-psc-blue' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          <FileText className="w-5 h-5 mr-3" /> Manage Exams
        </button>
        <button onClick={() => { setActiveTab('users'); setSelectedExam(null); }} className={`w-full text-left px-4 py-3 font-semibold tracking-wider uppercase rounded flex items-center shadow-sm border transition-colors ${activeTab === 'users' ? 'bg-psc-blue text-white border-psc-blue' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          <Users className="w-5 h-5 mr-3" /> Manage Users
        </button>
      </div>

      <div className="flex-grow bg-white border border-psc-brown-light rounded shadow-sm p-6">
        
        {/* -- QUESTIONS MGR FOR AN EXAM -- */}
        {selectedExam ? (
          <div>
             <div className="flex items-center mb-6 text-psc-blue-dark">
                <button onClick={() => setSelectedExam(null)} className="mr-4 hover:bg-slate-100 p-2 rounded-full transition-colors"><ArrowLeft className="w-5 h-5" /></button>
                <div className="flex-grow">
                   <h2 className="text-xl font-bold">{selectedExam.title}</h2>
                   <p className="text-slate-500 text-xs mt-1 uppercase tracking-widest">{selectedExam.type} • {questions.length} questions • {selectedExam.totalMarks} marks</p>
                </div>
                <button onClick={() => { setShowQuestionForm(!showQuestionForm); if (!showQuestionForm) resetQuestionForm(); setEditingQuestionId(null); }} className="bg-psc-brown hover:bg-psc-brown-dark text-white px-4 py-2 rounded shadow font-bold tracking-wider uppercase text-xs flex items-center transition-colors">
                  <Plus className="w-4 h-4 mr-1" /> {showQuestionForm ? 'Cancel' : 'Add Question'}
                </button>
             </div>

             {showQuestionForm && (
               <form onSubmit={handleSaveQuestion} className="bg-slate-50 p-6 rounded border border-psc-brown-light mb-8 shadow-inner">
                 <h3 className="font-extrabold text-psc-blue-dark uppercase tracking-wider mb-4">{editingQuestionId ? 'Edit' : 'New'} Question</h3>
                 <div className="space-y-4">
                   <div>
                     <label className="block font-bold text-slate-700 text-xs uppercase tracking-wider mb-1">Question Text</label>
                     <textarea required rows={3} value={questionFormData.text} onChange={e => setQuestionFormData({...questionFormData, text: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white" placeholder="What is..." />
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {questionFormData.options.map((opt, i) => (
                       <div key={i} className="flex items-center space-x-2">
                         <input type="radio" required name="correctOption" checked={questionFormData.correctOptionIndex === i} onChange={() => setQuestionFormData({...questionFormData, correctOptionIndex: i})} className="w-4 h-4 text-psc-blue focus:ring-psc-blue" />
                         <input required type="text" value={opt} onChange={e => handleOptionChange(i, e.target.value)} className="flex-grow border border-slate-300 rounded px-3 py-2 bg-white" placeholder={`Option ${i+1}`} />
                       </div>
                     ))}
                   </div>
                   <div>
                     <label className="block font-bold text-slate-700 text-xs uppercase tracking-wider mb-1">Explanation (Optional)</label>
                     <textarea rows={2} value={questionFormData.explanation} onChange={e => setQuestionFormData({...questionFormData, explanation: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white" placeholder="Provide context for the correct answer..." />
                   </div>
                 </div>
                 <div className="mt-6 flex justify-end">
                   <button type="submit" className="bg-psc-blue hover:bg-psc-blue-dark text-white font-bold px-6 py-2 rounded shadow uppercase tracking-wider text-xs flex items-center"><Save className="w-4 h-4 mr-2" /> Save Question</button>
                 </div>
               </form>
             )}

             {loading ? <div className="text-center py-8 text-slate-500 font-medium">Loading questions...</div> : questions.length === 0 ? (
               <div className="text-center py-12 bg-slate-50 border border-dashed border-psc-brown-light rounded text-slate-500 font-medium tracking-wide">No questions yet.</div>
             ) : (
               <div className="space-y-4">
                  {questions.map((q, idx) => (
                    <div key={q.id} className="bg-white border text-sm border-slate-200 rounded p-4 relative group hover:border-psc-blue transition-colors shadow-sm">
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-2">
                         <button onClick={() => handleEditQuestionClick(q)} className="text-slate-400 hover:text-psc-blue"><Edit className="w-4 h-4" /></button>
                         <button onClick={() => handleDeleteQuestion(q.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                      <div className="mb-3 font-semibold text-psc-blue-dark"> <span className="text-psc-brown mr-1">Q{idx+1}.</span> {q.text}</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-700">
                        {q.options.map((opt, i) => (
                           <div key={i} className={`px-3 py-2 rounded border font-medium ${q.correctOptionIndex === i ? 'bg-green-50 border-green-200 text-green-800' : 'bg-slate-50 border-slate-100'}`}>
                              {String.fromCharCode(65 + i)}) {opt} {q.correctOptionIndex === i && "✓"}
                           </div>
                        ))}
                      </div>
                      {q.explanation && (
                         <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded text-slate-600 flex items-start text-xs font-medium">
                           <HelpCircle className="w-4 h-4 mr-2 text-psc-blue shrink-0 mt-0.5" /> <div>{q.explanation}</div>
                         </div>
                      )}
                    </div>
                  ))}
               </div>
             )}
          </div>
        ) : activeTab === 'exams' ? (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-extrabold text-psc-blue-dark uppercase tracking-wider">Exam Catalog</h2>
              <button onClick={() => { setShowExamForm(!showExamForm); if(!showExamForm) resetExamForm(); setEditingExamId(null); }} className="bg-psc-brown hover:bg-psc-brown-dark text-white font-bold px-4 py-2 rounded shadow flex items-center transition-colors uppercase tracking-wider text-xs">
                <Plus className="w-4 h-4 mr-1" /> {showExamForm ? 'Cancel' : 'Create Exam'}
              </button>
            </div>

            {showExamForm && (
              <form onSubmit={handleSaveExam} className="bg-slate-50 p-6 rounded border border-psc-brown-light mb-8 shadow-inner">
                <h3 className="font-extrabold text-psc-blue-dark uppercase tracking-wider mb-4">{editingExamId ? 'Edit' : 'New'} Exam Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-800">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Exam Title</label>
                    <input required type="text" value={examFormData.title} onChange={e => setExamFormData({...examFormData, title: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white font-medium" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Description</label>
                    <textarea value={examFormData.description} onChange={e => setExamFormData({...examFormData, description: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white font-medium" rows={2} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Exam Type</label>
                    <select value={examFormData.type} onChange={e => setExamFormData({...examFormData, type: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white font-medium">
                      <option value="WBCS">WBCS</option><option value="Clerkship">Clerkship</option><option value="Miscellaneous">Miscellaneous</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Duration (Mins)</label>
                    <input required type="number" min="1" value={examFormData.duration} onChange={e => setExamFormData({...examFormData, duration: Number(e.target.value)})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white font-medium" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Total Marks</label>
                    <input required type="number" min="1" value={examFormData.totalMarks} onChange={e => setExamFormData({...examFormData, totalMarks: Number(e.target.value)})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white font-medium" />
                  </div>
                  <div className="flex items-center pt-6">
                    <input id="isPaid" type="checkbox" checked={examFormData.isPaid} onChange={e => setExamFormData({...examFormData, isPaid: e.target.checked})} className="w-4 h-4 text-psc-blue-dark border-slate-300 rounded focus:ring-psc-blue-dark" />
                    <label htmlFor="isPaid" className="ml-2 block text-sm font-bold text-slate-700 cursor-pointer">Premium (Paid)</label>
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <button type="submit" className="bg-psc-blue hover:bg-psc-blue-dark text-white font-bold px-6 py-2 rounded shadow tracking-wider uppercase text-xs flex items-center"><Save className="w-4 h-4 mr-2" /> Save Exam</button>
                </div>
              </form>
            )}

            {loading ? <div className="text-center py-8 text-slate-500 font-medium">Loading exams...</div> : exams.length === 0 ? (
               <div className="text-center py-12 bg-slate-50 border border-dashed border-psc-brown-light rounded text-slate-500 font-medium tracking-wide">No exams found. Click "Create Exam" to begin.</div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded">
                <table className="w-full text-left text-slate-600">
                  <thead className="text-xs font-bold text-psc-blue-dark uppercase bg-slate-100 border-b border-slate-200 tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3 text-center">Settings</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exams.map(exam => (
                      <tr key={exam.id} className="bg-white hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-semibold text-slate-900 cursor-pointer hover:text-psc-blue" onClick={() => setSelectedExam(exam)}>
                          {exam.title} <div className="font-normal text-xs text-slate-500 truncate max-w-[200px]">{exam.description}</div>
                        </td>
                        <td className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-psc-brown">{exam.type}</td>
                        <td className="px-4 py-3 text-center text-xs font-medium space-y-1">
                          <div className="bg-slate-100 px-2 py-0.5 rounded">{exam.duration}m / {exam.totalMarks}pt</div>
                          <div>{exam.isPaid ? <span className="bg-amber-100 text-amber-800 px-2 rounded font-bold border border-amber-200">PRO</span> : <span className="bg-green-50 text-green-700 px-2 border border-green-200 rounded font-bold">FREE</span>}</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => setSelectedExam(exam)} className="text-white bg-psc-brown hover:bg-psc-brown-dark rounded px-3 py-1 font-bold text-xs uppercase tracking-wider shadow-sm mr-2 inline-flex items-center">
                            Manage Qs
                          </button>
                          <button onClick={() => handleEditExamClick(exam)} className="text-slate-400 hover:text-psc-blue mx-1 p-1" title="Edit"><Edit className="w-4 h-4 inline" /></button>
                          <button onClick={() => handleDeleteExam(exam.id)} className="text-slate-400 hover:text-red-500 mx-1 p-1" title="Delete"><Trash2 className="w-4 h-4 inline" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-extrabold text-psc-blue-dark uppercase tracking-wider">User Roles</h2>
               {!isSuperAdmin && <span className="bg-amber-50 text-amber-800 px-3 py-1 rounded text-xs font-bold border border-amber-200">Read Only</span>}
            </div>
            {loading ? <div className="text-center py-8 text-slate-500 font-medium">Loading users...</div> : (
              <div className="overflow-x-auto border border-slate-200 rounded">
                <table className="w-full text-left text-slate-600">
                  <thead className="text-xs font-bold text-psc-blue-dark uppercase bg-slate-100 border-b border-slate-200 tracking-wider">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Current Role</th>
                      <th className="px-4 py-3 text-right">Change Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList.map((u) => (
                      <tr key={u.uid} className="bg-white hover:bg-slate-50">
                         <td className="px-4 py-3 font-semibold text-slate-900 flex items-center">
                            {u.photoURL ? <img src={u.photoURL} className="w-6 h-6 rounded-full mr-2" alt=""/> : <div className="w-6 h-6 bg-slate-200 rounded-full mr-2"/>}
                            {u.displayName || 'Unknown'}
                         </td>
                         <td className="px-4 py-3 text-xs">{u.email}</td>
                         <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-bold border uppercase tracking-wider ${u.role === 'super-admin' ? 'bg-purple-100 text-purple-800 border-purple-200' : u.role === 'admin' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                               {u.role}
                            </span>
                         </td>
                         <td className="px-4 py-3 text-right">
                            {isSuperAdmin ? (
                              <select 
                                value={u.role} 
                                onChange={(e) => handleRoleChange(u.uid, e.target.value)}
                                disabled={u.uid === user?.uid}
                                className="bg-white border border-slate-300 rounded text-xs font-medium px-2 py-1 uppercase tracking-wider"
                              >
                                <option value="student">Student</option>
                                <option value="admin">Admin</option>
                                <option value="super-admin">Super Admin</option>
                              </select>
                            ) : (
                               <div className="text-xs text-slate-400 font-medium">Requires super-admin</div>
                            )}
                         </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
