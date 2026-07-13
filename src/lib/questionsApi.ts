import { supabase, isSupabaseConfigured } from './supabase';
import { PYQQuestion } from '../types/pyq';

// Assumes table is named 'pyq_questions'
// The user will need to create this table in Supabase.

export const importQuestionsBatch = async (questions: PYQQuestion[]): Promise<{success: boolean, error?: string, count: number}> => {
  if (!isSupabaseConfigured) {
    return { success: false, error: "Supabase is not configured", count: 0 };
  }
  if (questions.length === 0) return { success: true, count: 0 };
  
  try {
    // Check if any of the questions have a valid ID
    const hasIds = questions.some(q => q.id !== undefined && q.id !== null && String(q.id).trim() !== '');

    let query;
    if (hasIds) {
      // Clean up the id key from individual objects if they are undefined or null or empty string
      const cleanedQuestions = questions.map(q => {
        const copy = { ...q } as any;
        if (copy.id === undefined || copy.id === null || String(copy.id).trim() === '') {
          delete copy.id;
        }
        return copy;
      });
      query = supabase
        .from('pyq_questions')
        .upsert(cleanedQuestions, { onConflict: 'id', ignoreDuplicates: false });
    } else {
      // Omit 'id' completely from each question to allow DB auto-generation
      const cleanedQuestions = questions.map(q => {
        const { id, ...rest } = q;
        return rest;
      });
      query = supabase
        .from('pyq_questions')
        .insert(cleanedQuestions);
    }

    const { data, error } = await query.select();

    if (error) throw error;
    
    return { success: true, count: data?.length || questions.length };
  } catch (error: any) {
    console.warn("Error importing questions:", error);
    return { success: false, error: error.message, count: 0 };
  }
};

export const importMockQuestionsBatch = async (
  examId: string,
  questions: PYQQuestion[]
): Promise<{ success: boolean; error?: string; count: number }> => {
  if (!isSupabaseConfigured) {
    return { success: false, error: "Supabase is not configured", count: 0 };
  }
  if (questions.length === 0) return { success: true, count: 0 };

  try {
    const toInsert = questions.map(q => ({
      exam_id: examId,
      text: q.question,
      options: q.options,
      correct_option_index: q.answerIndex,
      explanation: q.explanation
    }));

    const { data, error } = await supabase
      .from('questions')
      .insert(toInsert)
      .select();

    if (error) throw error;

    return { success: true, count: data?.length || questions.length };
  } catch (error: any) {
    console.warn("Error importing mock questions:", error);
    return { success: false, error: error.message, count: 0 };
  }
};

export const fetchQuestions = async (exam?: string, year?: number, paper?: string): Promise<PYQQuestion[]> => {
  if (!isSupabaseConfigured) {
    // Gracefully return empty array so local fallback data is used
    return [];
  }
  try {
    let query = supabase.from('pyq_questions').select('*');
    
    if (exam) query = query.eq('exam', exam);
    if (year) query = query.eq('year', year);
    if (paper) query = query.eq('paper', paper);
    
    query = query.order('id', { ascending: true });
    
    const { data, error } = await query;
    if (error) {
      console.warn("Supabase query warning (table pyq_questions may not exist yet):", error.message);
      return [];
    }
    
    return (data || []) as PYQQuestion[];
  } catch (error: any) {
    console.warn("Error fetching questions:", error?.message || error);
    return [];
  }
};
