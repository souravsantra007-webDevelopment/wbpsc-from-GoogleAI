// Admin page implementation
import React, { useState, useEffect } from 'react';
import { useAuth, UserProfile } from '../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { FileText, Settings, Users, Plus, Edit, Trash2, ArrowLeft, Save, HelpCircle, UserPlus, Phone, Lock, User, Mail, UploadCloud } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Exam {
  id: string;
  title: string;
  description: string;
  type: string;
  duration: number;
  total_marks: number;
  is_paid: boolean;
  created_by: string;
  created_at: any;
}

interface Question {
  id: string;
  exam_id: string;
  text: string;
  options: string[];
  correct_option_index: number;
  explanation: string;
}

export default function Admin() {
  const { user, profile, createAdmin, loading: authLoading } = useAuth();
  const isSuperAdmin = profile?.role === 'super-admin' || (user?.email?.toLowerCase() === 'sourav.santra007@gmail.com');
  const [activeTab, setActiveTab] = useState<'exams'|'users'|'add-admin'|'clear-data'>('exams');
  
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
  const [examFormError, setExamFormError] = useState<string>('');
  const [examSaving, setExamSaving] = useState<boolean>(false);

  // -- Exam Detail (Questions) States --
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [questionFormData, setQuestionFormData] = useState({
    text: '', options: ['', '', '', ''], correctOptionIndex: 0, explanation: ''
  });
  const [questionFormError, setQuestionFormError] = useState<string>('');
  const [questionSaving, setQuestionSaving] = useState<boolean>(false);

  // -- Create Admin Form States --
  const [newAdminForm, setNewAdminForm] = useState({ phone: '', password: '', displayName: '', email: '' });
  const [newAdminStatus, setNewAdminStatus] = useState({ loading: false, error: '', success: '' });

  // -- Clear Data States --
  const [clearingData, setClearingData] = useState(false);
  const [clearDataStatus, setClearDataStatus] = useState({ success: '', error: '' });

  const fetchData = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      if (activeTab === 'exams') {
        const { data, error } = await supabase.from('exams').select('*');
        if (error) throw error;
        setExams(data as Exam[]);
      } else if (activeTab === 'users' && profile && ['admin', 'super-admin'].includes(profile.role)) {
        const { data, error } = await supabase.from('users').select('*');
        if (error) throw error;
        setUsersList(data.map((u: any) => ({
          uid: u.id,
          email: u.email,
          phone_number: u.phone_number,
          displayName: u.display_name,
          photoURL: null,
          role: u.role,
          createdAt: u.created_at,
          registrationCompleted: true
        })));
      }
    } catch (error) {
      console.error(error);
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
      totalMarks: exam.total_marks,
      isPaid: exam.is_paid
    });
    setShowExamForm(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setExamFormError('');
    setExamSaving(true);
    try {
      const examData = {
        title: examFormData.title,
        description: examFormData.description,
        type: examFormData.type,
        duration: Number(examFormData.duration),
        total_marks: Number(examFormData.totalMarks),
        is_paid: examFormData.isPaid,
      };

      if (editingExamId) {
        const { error } = await supabase.from('exams').update(examData).eq('id', editingExamId);
        if (error) throw error;
      } else {
        const creatorId = user.id || user.uid || profile?.uid;
        const { error } = await supabase.from('exams').insert({
          ...examData,
          created_by: creatorId,
        });
        
        if (error) {
          // Check if this error is due to a foreign key violation (e.g. users row not found)
          if (error.message?.toLowerCase().includes('foreign key') || error.code === '23503') {
            console.warn("Foreign key error detected for creator profile. Retrying exam insert with creator = null for robust failover.");
            const { error: retryError } = await supabase.from('exams').insert({
              ...examData,
              created_by: null
            });
            if (retryError) throw retryError;
          } else {
            throw error;
          }
        }
      }
      setShowExamForm(false);
      setEditingExamId(null);
      resetExamForm();
      fetchData();
    } catch (error: any) {
      console.error("Error saving exam", error);
      let errMsg = error.message || String(error);
      if (errMsg.toLowerCase().includes('row-level security') || errMsg.toLowerCase().includes('violates row-level security')) {
        errMsg = "Database Permission Denied (Supabase Row-Level Security policy violation).\n\nTo allow writes, make sure your Supabase users table and matching RLS policies are set up correctly. Specifically, client actions will fail if your account has a 'student' role in your database 'users' table, since only 'admin' or 'super-admin' roles can manage exams.";
      }
      setExamFormError(errMsg);
    } finally {
      setExamSaving(false);
    }
  };

  const resetExamForm = () => {
    setExamFormData({ title: '', description: '', type: 'WBCS', duration: 120, totalMarks: 200, isPaid: false });
  };

  const handleDeleteExam = async (id: string) => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this exam?')) return;
    try { 
      const { error } = await supabase.from('exams').delete().eq('id', id);
      if (error) throw error;
      fetchData(); 
    }
    catch (error) { console.error("Error deleting exam", error); }
  };

  // --- Questions Methods ---
  const fetchQuestions = async (examId: string) => {
    if (!examId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.from('questions').select('*').eq('exam_id', examId);
      if (error) throw error;
      setQuestions(data as Question[]);
    } catch (error) {
      console.error("Error fetching questions", error);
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
    setQuestionFormError('');
    setQuestionSaving(true);
    try {
      const qData = {
        text: questionFormData.text,
        options: questionFormData.options,
        correct_option_index: questionFormData.correctOptionIndex,
        explanation: questionFormData.explanation,
        exam_id: selectedExam.id
      };

      if (editingQuestionId) {
        const { error } = await supabase.from('questions').update(qData).eq('id', editingQuestionId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('questions').insert(qData);
        if (error) throw error;
      }
      setShowQuestionForm(false);
      setEditingQuestionId(null);
      resetQuestionForm();
      fetchQuestions(selectedExam.id);
    } catch (error: any) {
      console.error("Error saving question", error);
      let errMsg = error.message || String(error);
      if (errMsg.toLowerCase().includes('row-level security') || errMsg.toLowerCase().includes('violates row-level security')) {
        errMsg = "Database Permission Denied (Supabase Row-Level Security policy violation).\n\nTo allow additions, make sure your Supabase user role in public.users is set to 'admin' or 'super-admin'.";
      }
      setQuestionFormError(errMsg);
    } finally {
      setQuestionSaving(false);
    }
  };

  const handleEditQuestionClick = (q: Question) => {
    setEditingQuestionId(q.id);
    setQuestionFormData({ text: q.text, options: q.options, correctOptionIndex: q.correct_option_index, explanation: q.explanation || '' });
    setShowQuestionForm(true);
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!qId) return;
    if (!confirm('Are you sure you want to delete this question?')) return;
    try { 
      const { error } = await supabase.from('questions').delete().eq('id', qId);
      if (error) throw error;
      fetchQuestions(selectedExam!.id); 
    }
    catch (error) { console.error("Error deleting question", error); }
  };

  // --- Users Methods ---
  const handleRoleChange = async (userId: string, newRole: string) => {
    if (!userId) return;
    if (!isSuperAdmin) {
      alert("Permission denied. Only a super-admin can modify user roles.");
      return;
    }
    if (!confirm(`Change role to ${newRole}?`)) return;
    try {
      const { error } = await supabase.from('users').update({ role: newRole }).eq('id', userId);
      if (error) throw error;
      fetchData();
    } catch(err) {
      console.error("Error updating role", err);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewAdminStatus({ loading: true, error: '', success: '' });
    
    if (!newAdminForm.phone || newAdminForm.phone.length < 10) {
      setNewAdminStatus({ loading: false, error: 'Valid phone number is required.', success: '' });
      return;
    }
    
    if (newAdminForm.password.length < 6) {
      setNewAdminStatus({ loading: false, error: 'Password must be at least 6 characters.', success: '' });
      return;
    }
    
    if (!newAdminForm.displayName) {
      setNewAdminStatus({ loading: false, error: 'Display name is required.', success: '' });
      return;
    }
    
    try {
      if (createAdmin) {
         await createAdmin(newAdminForm.phone, newAdminForm.password, newAdminForm.displayName, newAdminForm.email);
         setNewAdminStatus({ loading: false, error: '', success: 'Admin successfully created! They can now log in.' });
         setNewAdminForm({ phone: '', password: '', displayName: '', email: '' });
      }
    } catch (err: any) {
      console.error(err);
      let errorMsg = err.message || 'Error creating admin.';
      if (errorMsg.toLowerCase().includes('rate limit')) {
        errorMsg = 'Supabase RATE LIMIT! Please ensure "Confirm Phone" is DISABLED in your Supabase Auth Settings (Dashboard -> Auth -> Providers -> Phone).';
      }
      setNewAdminStatus({ loading: false, error: errorMsg, success: '' });
    }
  };

  const handleClearAllTestData = async () => {
    if (!window.confirm("WARNING: Are you sure you want to clear all student test attempts, scores, history, and leaderboard rankings? This action is permanent and cannot be undone.")) {
      return;
    }
    
    setClearingData(true);
    setClearDataStatus({ success: '', error: '' });
    try {
      // Deletes all rows in 'attempts' table. We use neq('id', '00000000-0000-0000-0000-000000000000') as a wildcard match for UUIDs.
      const { error } = await supabase
        .from('attempts')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');
      
      if (error) throw error;
      
      setClearDataStatus({
        success: "All mock test attempts, scores, and leaderboard entries have been successfully cleared from the database!",
        error: ""
      });
    } catch (err: any) {
      console.error("Error clearing test attempts:", err);
      setClearDataStatus({
        success: "",
        error: err.message || "Failed to clear test data. Please check connection or database permissions."
      });
    } finally {
      setClearingData(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-64 text-psc-blue-dark">
         <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-psc-blue-dark"></div>
         <span className="ml-3 font-semibold">Verifying Credentials...</span>
      </div>
    );
  }

  const isReallyAdmin = 
    (profile?.role && ['admin', 'super-admin'].includes(profile.role)) ||
    (user && (
      user.email?.toLowerCase() === 'sourav.santra007@gmail.com'
    ));

  if (!isReallyAdmin) {
    return (
      <div className="flex justify-center items-center h-64 text-slate-500 font-medium">
        Access Denied. Admins only.
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row gap-6 text-sm font-sans">
      <div className="w-full md:w-64 shrink-0 space-y-2">
        <button onClick={() => { setActiveTab('exams'); setSelectedExam(null); }} className={`w-full text-left px-4 py-3 font-semibold tracking-wider uppercase rounded flex items-center shadow-sm border transition-colors ${activeTab === 'exams' ? 'bg-psc-blue text-white border-psc-blue' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          <FileText className="w-5 h-5 mr-3" /> Manage Exams
        </button>
        <button onClick={() => { setActiveTab('users'); setSelectedExam(null); }} className={`w-full text-left px-4 py-3 font-semibold tracking-wider uppercase rounded flex items-center shadow-sm border transition-colors ${activeTab === 'users' ? 'bg-psc-blue text-white border-psc-blue' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          <Users className="w-5 h-5 mr-3" /> Manage Users
        </button>
        <button onClick={() => { setActiveTab('add-admin'); setSelectedExam(null); }} className={`w-full text-left px-4 py-3 font-semibold tracking-wider uppercase rounded flex items-center shadow-sm border transition-colors ${activeTab === 'add-admin' ? 'bg-psc-blue text-white border-psc-blue' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          <UserPlus className="w-5 h-5 mr-3" /> Create Admin
        </button>
        <button onClick={() => { setActiveTab('clear-data'); setSelectedExam(null); }} className={`w-full text-left px-4 py-3 font-semibold tracking-wider uppercase rounded flex items-center shadow-sm border transition-colors ${activeTab === 'clear-data' ? 'bg-psc-blue text-white border-psc-blue' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          <Settings className="w-5 h-5 mr-3" /> Clear Test Data
        </button>
        <Link to="/admin/upload" className="w-full text-left px-4 py-3 font-semibold tracking-wider uppercase rounded flex items-center shadow-sm border transition-colors bg-white border-slate-200 text-slate-700 hover:bg-slate-50">
          <UploadCloud className="w-5 h-5 mr-3" /> Bulk Import PYQs
        </Link>
      </div>

      <div className="flex-grow bg-white border border-psc-brown-light rounded shadow-sm p-6">
        
        {/* -- QUESTIONS MGR FOR AN EXAM -- */}
        {selectedExam ? (
          <div>
             <div className="flex items-center mb-6 text-psc-blue-dark">
                <button onClick={() => setSelectedExam(null)} className="mr-4 hover:bg-slate-100 p-2 rounded-full transition-colors"><ArrowLeft className="w-5 h-5" /></button>
                <div className="flex-grow">
                   <h2 className="text-xl font-bold">{selectedExam.title}</h2>
                   <p className="text-slate-500 text-xs mt-1 uppercase tracking-widest">{selectedExam.type} • {questions.length} questions • {selectedExam.total_marks} marks</p>
                </div>
                <button onClick={() => { setShowQuestionForm(!showQuestionForm); if (!showQuestionForm) resetQuestionForm(); setEditingQuestionId(null); }} className="bg-psc-brown hover:bg-psc-brown-dark text-white px-4 py-2 rounded shadow font-bold tracking-wider uppercase text-xs flex items-center transition-colors">
                  <Plus className="w-4 h-4 mr-1" /> {showQuestionForm ? 'Cancel' : 'Add Question'}
                </button>
             </div>

             {showQuestionForm && (
               <form onSubmit={handleSaveQuestion} className="bg-slate-50 p-6 rounded border border-psc-brown-light mb-8 shadow-inner">
                 <h3 className="font-extrabold text-psc-blue-dark uppercase tracking-wider mb-4">{editingQuestionId ? 'Edit' : 'New'} Question</h3>
                 
                 {questionFormError && (
                   <div className="mb-6 bg-red-50 border border-red-200 p-4 rounded text-red-700 text-xs">
                     <p className="font-bold uppercase tracking-wider mb-2">Save Action Blocked</p>
                     <p className="font-medium whitespace-pre-wrap">{questionFormError}</p>

                     {(questionFormError.toLowerCase().includes('infinite recursion') || questionFormError.toLowerCase().includes('recursion') || questionFormError.toLowerCase().includes('policy')) && (
                       <div className="mt-4 bg-slate-900 text-slate-100 p-4 rounded font-mono text-[10px] select-all overflow-x-auto shadow-inner leading-relaxed border border-yellow-500/30">
                         <div className="text-amber-400 font-bold border-b border-slate-700 pb-1 mb-2 uppercase tracking-wide">🔧 RUN THIS SQL IN YOUR SUPABASE SQL EDITOR TO FIX RECURSION IMMEDIATELY:</div>
                         <span className="text-zinc-500">-- 1. Drop existing selector policies causing regression:</span><br/>
                         DROP POLICY IF EXISTS "Users can view own profile" ON users;<br/>
                         DROP POLICY IF EXISTS "Admins can view all profiles" ON users;<br/>
                         DROP POLICY IF EXISTS "Admins can insert any profile" ON users;<br/>
                         DROP POLICY IF EXISTS "Admins can update any profile" ON users;<br/><br/>
                         <span className="text-zinc-500">-- 2. Re-create clean, flat, non-recursive policies:</span><br/>
                         CREATE POLICY "Anyone can view profiles" ON users FOR SELECT USING (true);<br/>
                         CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);<br/>
                         CREATE POLICY "Admins can insert any profile" ON users FOR INSERT WITH CHECK (public.is_admin(auth.uid()));<br/>
                         CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);<br/>
                         CREATE POLICY "Admins can update any profile" ON users FOR UPDATE USING (public.is_admin(auth.uid()));
                       </div>
                     )}
                   </div>
                 )}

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
                   <button type="submit" disabled={questionSaving} className="bg-psc-blue hover:bg-psc-blue-dark text-white font-bold px-6 py-2 rounded shadow uppercase tracking-wider text-xs flex items-center disabled:opacity-50">
                     {questionSaving ? (
                       <>
                         <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white mr-2"></div>
                         Saving Question...
                       </>
                     ) : (
                       <>
                         <Save className="w-4 h-4 mr-2" /> Save Question
                       </>
                     )}
                   </button>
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
                           <div key={i} className={`px-3 py-2 rounded border font-medium ${q.correct_option_index === i ? 'bg-green-50 border-green-200 text-green-800' : 'bg-slate-50 border-slate-100'}`}>
                              {String.fromCharCode(65 + i)}) {opt} {q.correct_option_index === i && "✓"}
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
                
                {examFormError && (
                  <div className="mb-6 bg-red-50 border border-red-200 p-4 rounded text-red-700 text-xs">
                    <p className="font-bold uppercase tracking-wider mb-2">Save Action Blocked</p>
                    <p className="font-medium whitespace-pre-wrap">{examFormError}</p>
                    
                    {examFormError.includes('Database Permission Denied') && (
                      <div className="mt-4 bg-slate-900 text-slate-100 p-3 rounded font-mono text-[10px] select-all overflow-x-auto shadow-inner leading-relaxed">
                        <div className="text-emerald-400 font-bold border-b border-slate-700 pb-1 mb-2">🔧 RUN THIS SQL IN YOUR SUPABASE SQL EDITOR TO PERMANENTLY WRITE ADMIN ACCESS:</div>
                        <span className="text-indigo-400">--- 1. Allow users to insert & update profiles via auth</span><br/>
                        CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);<br/>
                        CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);<br/><br/>
                        <span className="text-indigo-400">--- 2. Manually boost your own profile to super-admin in backend</span><br/>
                        UPDATE users SET role = 'super-admin' WHERE email = '{user?.email}';<br/>
                        INSERT INTO users (id, email, display_name, role) VALUES ('{user?.id}', '{user?.email}', 'Admin', 'super-admin') ON CONFLICT (id) DO UPDATE SET role = 'super-admin';
                      </div>
                    )}

                    {(examFormError.toLowerCase().includes('infinite recursion') || examFormError.toLowerCase().includes('recursion') || examFormError.toLowerCase().includes('policy')) && (
                      <div className="mt-4 bg-slate-900 text-slate-100 p-4 rounded font-mono text-[10px] select-all overflow-x-auto shadow-inner leading-relaxed border border-yellow-500/30">
                        <div className="text-amber-400 font-bold border-b border-slate-700 pb-1 mb-2 uppercase tracking-wide">🔧 RUN THIS SQL IN YOUR SUPABASE SQL EDITOR TO FIX RECURSION IMMEDIATELY:</div>
                        <span className="text-zinc-500">-- 1. Drop existing selector policies causing regression:</span><br/>
                        DROP POLICY IF EXISTS "Users can view own profile" ON users;<br/>
                        DROP POLICY IF EXISTS "Admins can view all profiles" ON users;<br/>
                        DROP POLICY IF EXISTS "Admins can insert any profile" ON users;<br/>
                        DROP POLICY IF EXISTS "Admins can update any profile" ON users;<br/><br/>
                        <span className="text-zinc-500">-- 2. Re-create clean, flat, non-recursive policies:</span><br/>
                        CREATE POLICY "Anyone can view profiles" ON users FOR SELECT USING (true);<br/>
                        CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);<br/>
                        CREATE POLICY "Admins can insert any profile" ON users FOR INSERT WITH CHECK (public.is_admin(auth.uid()));<br/>
                        CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);<br/>
                        CREATE POLICY "Admins can update any profile" ON users FOR UPDATE USING (public.is_admin(auth.uid()));
                      </div>
                    )}
                  </div>
                )}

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
                  <button type="submit" disabled={examSaving} className="bg-psc-blue hover:bg-psc-blue-dark text-white font-bold px-6 py-2 rounded shadow tracking-wider uppercase text-xs flex items-center disabled:opacity-50">
                    {examSaving ? (
                      <>
                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white mr-2"></div>
                        Saving Exam...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" /> Save Exam
                      </>
                    )}
                  </button>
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
                          <div className="bg-slate-100 px-2 py-0.5 rounded">{exam.duration}m / {exam.total_marks}pt</div>
                          <div>{exam.is_paid ? <span className="bg-amber-100 text-amber-800 px-2 rounded font-bold border border-amber-200">PRO</span> : <span className="bg-green-50 text-green-700 px-2 border border-green-200 rounded font-bold">FREE</span>}</div>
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
        ) : activeTab === 'add-admin' ? (
          <div>
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-extrabold text-psc-blue-dark uppercase tracking-wider">Create New Admin</h2>
               <span className="bg-blue-50 text-blue-800 px-3 py-1 rounded text-xs font-bold border border-blue-200">Admin Only</span>
            </div>
            
            <form onSubmit={handleCreateAdmin} className="max-w-md mx-auto mt-8 bg-slate-50 p-6 rounded-lg border border-psc-brown-light shadow-sm">
                {newAdminStatus.error && <div className="bg-red-50 text-red-600 p-3 rounded mb-6 text-sm font-semibold border-l-4 border-red-500">{newAdminStatus.error}</div>}
                {newAdminStatus.success && <div className="bg-green-50 text-green-600 p-3 rounded mb-6 text-sm font-semibold border-l-4 border-green-500">{newAdminStatus.success}</div>}

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mobile Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="tel" required pattern="[0-9]{10}"
                        value={newAdminForm.phone} onChange={e => setNewAdminForm({...newAdminForm, phone: e.target.value})}
                        className="w-full border border-slate-300 rounded pl-10 pr-4 py-2 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                        placeholder="10-digit mobile number"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="password" required minLength={6}
                        value={newAdminForm.password} onChange={e => setNewAdminForm({...newAdminForm, password: e.target.value})}
                        className="w-full border border-slate-300 rounded pl-10 pr-4 py-2 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                        placeholder="Assign a secure password"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" required
                        value={newAdminForm.displayName} onChange={e => setNewAdminForm({...newAdminForm, displayName: e.target.value})}
                        className="w-full border border-slate-300 rounded pl-10 pr-4 py-2 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                        placeholder="Admin's full name"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email (Optional)</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="email"
                        value={newAdminForm.email} onChange={e => setNewAdminForm({...newAdminForm, email: e.target.value})}
                        className="w-full border border-slate-300 rounded pl-10 pr-4 py-2 focus:border-psc-blue focus:ring-1 focus:ring-psc-blue outline-none transition-all"
                        placeholder="admin.email@example.com"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" disabled={newAdminStatus.loading}
                    className="w-full mt-4 bg-psc-brown hover:bg-psc-brown-dark text-white font-bold py-3 rounded uppercase tracking-widest transition-all disabled:opacity-50 shadow-md flex items-center justify-center space-x-2"
                  >
                    {newAdminStatus.loading ? 'Creating...' : <><UserPlus className="w-5 h-5"/> <span>Create Admin</span></>}
                  </button>
                </div>
            </form>
          </div>
        ) : activeTab === 'clear-data' ? (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-extrabold text-psc-blue-dark uppercase tracking-wider">Reset Portal Test Data</h2>
              <span className="bg-red-50 text-red-800 px-3 py-1 rounded text-xs font-bold border border-red-200">Danger Zone</span>
            </div>
            
            <div className="max-w-xl mx-auto mt-8 bg-red-50/30 p-6 rounded-lg border border-red-200 shadow-sm text-center">
              <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-red-100 text-red-600 mb-4 border border-red-200">
                <Trash2 className="h-6 w-6" />
              </div>
              
              <h3 className="text-lg font-bold text-slate-900 mb-2">Clear Candidate Test Attempts & Scores</h3>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                Clicking the button below will permanently delete all mock exam attempts, scores, selected answers, and leaderboard entries across all users in the portal.
                <br />
                <span className="font-semibold text-red-700">Warning: This action is irreversible. Exams and questions will remain unaffected.</span>
              </p>

              {clearDataStatus.error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded text-red-700 text-sm text-left mb-6 font-semibold">
                  {clearDataStatus.error}
                </div>
              )}
              {clearDataStatus.success && (
                <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded text-green-700 text-sm text-left mb-6 font-semibold">
                  {clearDataStatus.success}
                </div>
              )}

              <button
                onClick={handleClearAllTestData}
                disabled={clearingData}
                className="w-full sm:w-auto px-6 py-3 rounded bg-red-600 hover:bg-red-700 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-md hover:shadow-lg disabled:opacity-50 active:translate-y-0.5 inline-flex items-center justify-center space-x-2"
              >
                {clearingData ? 'Clearing Data...' : <><Trash2 className="w-4 h-4" /> <span>Clear All Test Data Now</span></>}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-extrabold text-psc-blue-dark uppercase tracking-wider">User Roles</h2>
               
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
                      <tr key={u.uid || u.id} className="bg-white hover:bg-slate-50">
                         <td className="px-4 py-3 font-semibold text-slate-900 flex items-center">
                            {u.photoURL ? <img src={u.photoURL} className="w-6 h-6 rounded-full mr-2" alt=""/> : <div className="w-6 h-6 bg-slate-200 rounded-full mr-2"/>}
                            {u.displayName || 'Unknown'}
                         </td>
                         <td className="px-4 py-3 text-xs">{u.email ? u.email : u.phone_number}</td>
                         <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-bold border uppercase tracking-wider ${u.role === 'super-admin' ? 'bg-purple-100 text-purple-800 border-purple-200' : u.role === 'admin' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                               {u.role}
                            </span>
                         </td>
                         <td className="px-4 py-3 text-right">
                             {isSuperAdmin ? (
                               <select 
                                 value={u.role} 
                                 onChange={(e) => handleRoleChange(u.uid || u.id, e.target.value)}
                                 disabled={u.uid === user?.uid || u.id === user?.uid}
                                 className="bg-white border border-slate-300 rounded text-xs font-medium px-2 py-1 uppercase tracking-wider cursor-pointer focus:border-psc-blue outline-none"
                               >
                                 <option value="student">Student</option>
                                 <option value="admin">Admin</option>
                                 <option value="super-admin">Super Admin</option>
                               </select>
                             ) : (
                               <div className="text-xs text-slate-500 font-semibold italic flex items-center justify-end select-none">
                                 <Lock className="w-3.5 h-3.5 mr-1 text-slate-400" /> Save Same (Locked)
                               </div>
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
