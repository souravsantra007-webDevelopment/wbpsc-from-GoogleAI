import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Trophy, Medal, Search, AlertCircle } from 'lucide-react';
import logo from '../assets/images/regenerated_image_1779111869605.png';

interface LeaderboardEntry {
  id: string;
  user_id: string;
  user_name: string;
  user_photo_url: string;
  exam_id: string;
  exam_title: string;
  score: number;
}

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [indexError, setIndexError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setIndexError(null);
      try {
        const { data, error } = await supabase
          .from('attempts')
          .select('*')
          .eq('status', 'completed')
          .order('score', { ascending: false })
          .limit(50);
          
        if (error) throw error;
        setEntries(data as LeaderboardEntry[]);
      } catch (error: any) {
        console.error("Error fetching leaderboard", error);
        setIndexError(error.message || "Failed to load leaderboard");
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-psc-blue-dark via-psc-blue to-psc-brown p-8 rounded shadow-lg text-center text-white relative overflow-hidden flex flex-col items-center">
         <div className="absolute inset-0 opacity-10 bg-center bg-no-repeat bg-contain" style={{ backgroundImage: `url(${logo})` }}></div>
         <Trophy className="w-16 h-16 mb-4 text-amber-300 drop-shadow-md z-10" />
         <h1 className="text-3xl font-extrabold uppercase tracking-widest z-10">Hall of Fame</h1>
         <p className="mt-2 text-blue-50 font-medium tracking-wide z-10">Top performing candidates across all mock tests</p>
      </div>

      {indexError ? (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded text-red-700 text-sm flex items-start">
           <AlertCircle className="w-5 h-5 mr-3 shrink-0" />
           <div>
             <h3 className="font-bold mb-1">Could not load leaderboard</h3>
             <p>{indexError}</p>
           </div>
        </div>
      ) : loading ? (
        <div className="text-center py-12 text-slate-500 font-medium">Loading Leaderboard...</div>
      ) : entries.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-psc-brown-light rounded text-slate-500 shadow-sm font-medium tracking-wide">
           No completed exams yet to display on the leaderboard.
        </div>
      ) : (
        <div className="bg-white border text-sm border-slate-200 rounded shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold text-psc-blue-dark uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4 w-20 text-center">Rank</th>
                <th className="px-6 py-4">Candidate</th>
                <th className="px-6 py-4">Exam</th>
                <th className="px-6 py-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry, index) => (
                <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-extrabold text-center text-slate-500">
                    {index === 0 && <Medal className="w-6 h-6 text-amber-400 mx-auto" />}
                    {index === 1 && <Medal className="w-6 h-6 text-slate-400 mx-auto" />}
                    {index === 2 && <Medal className="w-6 h-6 text-amber-700 mx-auto" />}
                    {index > 2 && <span className="text-lg">#{index + 1}</span>}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      {entry.user_photo_url ? 
                         <img src={entry.user_photo_url} alt="" className="w-8 h-8 rounded-full mr-3 border border-slate-200 shadow-sm" /> : 
                         <div className="w-8 h-8 bg-psc-brown text-white rounded-full mr-3 flex items-center justify-center font-bold text-xs">{(entry.user_name || 'U').charAt(0).toUpperCase()}</div>
                      }
                      <span className="font-bold text-slate-800">{entry.user_name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-slate-100 text-psc-blue-dark px-3 py-1 rounded-full text-xs font-semibold">{entry.exam_title}</span>
                  </td>
                  <td className="px-6 py-4 text-right font-extrabold text-psc-blue-dark text-lg">
                    {entry.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
