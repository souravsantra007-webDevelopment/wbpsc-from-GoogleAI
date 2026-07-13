import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Award, Clock, Activity, FileText, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AttemptData {
  id: string;
  exam_id: string;
  user_id: string;
  score: number;
  status: string;
  started_at?: any;
  examTitle: string;
  totalMarks: number;
  examTypeCategory?: string;
  examIsPaid?: boolean;
}

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [attempts, setAttempts] = useState<AttemptData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttempts = async () => {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      if (!user) return;
      try {
        const { data: attemptsData, error } = await supabase
          .from('attempts')
          .select('*')
          .eq('user_id', user.uid || user.id || 'none');
        
        if (error) throw error;
        
        // Fetch exam details for each attempt
        if (attemptsData) {
          const detailedAttempts = await Promise.all(
            attemptsData.map(async (data: any) => {
               let examTitle = 'Unknown Exam';
               let totalMarks = 100;
               let examTypeCategory = 'miscellaneous';
               let examIsPaid = false;
               try {
                  if (data.exam_id) {
                    const { data: examData, error: examError } = await supabase
                      .from('exams')
                      .select('title, total_marks, type, is_paid')
                      .eq('id', data.exam_id)
                      .single();
                    
                    if (examData && !examError) {
                       examTitle = examData.title;
                       totalMarks = examData.total_marks;
                       examTypeCategory = examData.type || 'miscellaneous';
                       examIsPaid = !!examData.is_paid;
                    }
                  }
               } catch(e) {}
               return {
                  ...data,
                  examTitle,
                  totalMarks,
                  examTypeCategory,
                  examIsPaid,
               } as AttemptData;
            })
          );
          
          // Sort by started_at descending
          detailedAttempts.sort((a, b) => {
             const timeA = new Date(a.started_at).getTime();
             const timeB = new Date(b.started_at).getTime();
             return timeB - timeA;
          });

          setAttempts(detailedAttempts);
        }
      } catch (error) {
        console.error("Error fetching attempts", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAttempts();
  }, [user]);

  if (!user) return <div className="text-center py-20 text-slate-500">Please login to view dashboard.</div>;
  if (loading) return <div className="text-center py-20 text-slate-500">Loading Dashboard...</div>;

  const completedAttempts = attempts.filter(a => a.status === 'completed');
  
  // Prepare chart data (last 5 attempts)
  const chartData = completedAttempts.slice(0, 5).reverse().map(a => ({
     name: a.examTitle.substring(0, 10) + '...',
     score: a.score || 0,
     total: a.totalMarks,
     percentage: Math.round(((a.score || 0) / a.totalMarks) * 100)
  }));

  const avgPercentage = completedAttempts.length > 0 
     ? Math.round(completedAttempts.reduce((acc, a) => acc + ((a.score || 0) / a.totalMarks) * 100, 0) / completedAttempts.length) 
     : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded border border-blue-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
         <div className="flex items-center">
            <img src={profile?.photoURL || user.photoURL || undefined} alt="avatar" className="w-16 h-16 rounded-full border-2 border-[#004e8a] mr-4 text-xs object-cover" />
            <div>
               <h2 className="text-2xl font-bold text-slate-800">Welcome, {profile?.displayName || user.email || 'Student'}</h2>
               <p className="text-slate-500 font-medium">
                 {profile?.role === 'super-admin' || profile?.role === 'admin' ? (
                   <span className="inline-flex items-center text-purple-700 font-bold bg-purple-50 border border-purple-200 px-2 py-0.5 rounded text-xs uppercase tracking-wider">
                     Administrator Profile
                   </span>
                 ) : (
                   <span className="inline-flex items-center text-slate-600 font-bold bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-xs uppercase tracking-wider">
                     Student Profile
                   </span>
                 )}
               </p>
            </div>
         </div>
      </div>

      {attempts.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-blue-200 rounded text-slate-500 shadow-sm flex flex-col items-center">
           <Activity className="w-12 h-12 text-slate-300 mb-4" />
           <p className="mb-4">You haven't taken any mock tests yet.</p>
           <Link to="/exams" className="bg-[#004e8a] text-white px-6 py-2 rounded shadow hover:bg-blue-800 transition-colors">Browse Exams</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Stats Cards */}
          <div className="lg:col-span-1 space-y-4">
             <div className="bg-white p-6 rounded border border-blue-200 shadow-sm flex items-center">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mr-4 shrink-0">
                   <FileText className="w-6 h-6" />
                </div>
                <div>
                   <div className="text-2xl font-bold text-slate-800">{attempts.length}</div>
                   <div className="text-sm text-slate-500 uppercase tracking-wide font-semibold">Total Attempts</div>
                </div>
             </div>
             
             <div className="bg-white p-6 rounded border border-blue-200 shadow-sm flex items-center">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 mr-4 shrink-0">
                   <Award className="w-6 h-6" />
                </div>
                <div>
                   <div className="text-2xl font-bold text-slate-800">{avgPercentage}%</div>
                   <div className="text-sm text-slate-500 uppercase tracking-wide font-semibold">Avg. Accuracy</div>
                </div>
             </div>
             
             <div className="bg-white p-6 rounded border border-blue-200 shadow-sm flex items-center">
                <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 mr-4 shrink-0">
                   <Clock className="w-6 h-6" />
                </div>
                <div>
                   <div className="text-2xl font-bold text-slate-800">{completedAttempts.length}</div>
                   <div className="text-sm text-slate-500 uppercase tracking-wide font-semibold">Tests Completed</div>
                </div>
             </div>
          </div>

          {/* Chart Area */}
          <div className="lg:col-span-2 bg-white rounded border border-blue-200 shadow-sm p-6 flex flex-col">
             <h3 className="font-bold text-slate-800 mb-6">Recent Performance (Percentage)</h3>
             {completedAttempts.length >= 2 ? (
                <div className="flex-grow min-h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{fontSize: 12, fill: '#64748b'}} axisLine={false} tickLine={false} />
                      <YAxis tick={{fontSize: 12, fill: '#64748b'}} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                      <Tooltip 
                        cursor={{fill: '#f1f5f9'}}
                        contentStyle={{borderRadius: '8px', border: '1px solid #cbd5e1', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                      />
                      <Bar dataKey="percentage" fill="#004e8a" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             ) : (
                <div className="flex-grow flex items-center justify-center text-slate-400 bg-slate-50 rounded border border-dashed border-slate-200">
                   Take at least 2 completed tests to view performance graph
                </div>
             )}
          </div>
          
          {/* History Table */}
          <div className="lg:col-span-3 bg-white rounded border border-blue-200 shadow-sm overflow-hidden">
            <div className="bg-slate-50 border-b border-blue-200 px-6 py-4 font-bold text-slate-700">
               Test History
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-600">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200 shadow-inner">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Exam</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-center">Score</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map(attempt => (
                    <tr key={attempt.id} className="bg-white border-b hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        {attempt.started_at ? new Date(attempt.started_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{attempt.examTitle}</td>
                      <td className="px-6 py-4 text-center">
                        {attempt.status === 'completed' ? (
                          <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded">COMPLETED</span>
                        ) : (
                          <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded">IN PROGRESS</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center font-bold">
                        {attempt.status === 'completed' ? `${attempt.score || 0} / ${attempt.totalMarks}` : '-'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {attempt.status === 'completed' ? (
                          <Link to={`/result/${attempt.id}`} className="text-blue-600 hover:text-blue-800 hover:underline font-medium">View Result</Link>
                        ) : (
                          <Link to={`/wbpscportal/mocktest/${(attempt.examTypeCategory || 'miscellaneous').toLowerCase()}/${attempt.examIsPaid ? 'premiumTest' : 'freeTest'}/${attempt.exam_id}?attempt=${attempt.id}`} className="text-amber-600 hover:text-amber-800 hover:underline font-medium flex items-center justify-end"><PlayCircle className="w-4 h-4 mr-1" /> Resume</Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
        </div>
      )}
    </div>
  );
}
