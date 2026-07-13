import React, { useState, useEffect } from 'react';
import { parseCSV, parseJSON } from '../lib/importParser';
import { checkDuplicates } from '../lib/importValidator';
import { importQuestionsBatch, importMockQuestionsBatch } from '../lib/questionsApi';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ParsedRow, PYQQuestion } from '../types/pyq';
import UploadDropzone from '../components/UploadDropzone';
import UploadPreviewTable from '../components/UploadPreviewTable';
import ValidationSummary from '../components/ValidationSummary';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminUploadPage() {
  const [data, setData] = useState<ParsedRow[] | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{success: boolean, count: number, error?: string} | null>(null);
  const [targetType, setTargetType] = useState<'pyq' | 'mock'>('pyq');
  const [exams, setExams] = useState<{id: string, title: string}[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>('');

  useEffect(() => {
    const fetchExams = async () => {
      if (!isSupabaseConfigured) return;
      try {
        const { data, error } = await supabase.from('exams').select('id, title');
        if (error) throw error;
        setExams(data || []);
      } catch (error) {
        console.error("Error fetching exams", error);
      }
    };
    fetchExams();
  }, []);

  const handleFileSelect = async (file: File) => {
    setIsParsing(true);
    setImportResult(null);
    try {
      let parsedData: ParsedRow[] = [];
      if (file.name.endsWith('.csv') || file.type === 'text/csv') {
        parsedData = await parseCSV(file, targetType);
      } else {
        parsedData = await parseJSON(file, targetType);
      }
      
      checkDuplicates(parsedData);
      setData(parsedData);
    } catch (error) {
      console.error(error);
      alert("Failed to parse file. Please check the format.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleImport = async () => {
    if (!data) return;
    
    const validRows = data.filter(r => r._isValid);
    
    // Clean up internal fields
    const toImport = validRows.map((row) => {
      const { _rowNumber, _isValid, _errors, ...rest } = row;
      return rest as PYQQuestion;
    });

    setIsImporting(true);

    let result;
    if (targetType === 'pyq') {
      result = await importQuestionsBatch(toImport);
    } else {
      if (!selectedExamId) {
        alert("Please select a mock exam to upload to.");
        setIsImporting(false);
        return;
      }
      result = await importMockQuestionsBatch(selectedExamId, toImport);
    }

    setIsImporting(false);
    
    if (result.success) {
      setImportResult(result);
    } else {
      alert(`Import failed: ${result.error}`);
    }
  };

  const handleReset = () => {
    setData(null);
    setImportResult(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center">
            <Link to="/admin" className="p-2 mr-3 bg-white rounded-lg shadow-sm text-slate-500 hover:text-[#0B4E84] transition-colors border border-slate-200">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-[#0B4E84]">Bulk Question Import</h1>
              <p className="text-slate-500 text-sm">Upload CSV or JSON files to add multiple questions at once</p>
            </div>
          </div>
          
          {!data && !importResult && (
            <div className="flex items-center space-x-4">
              <select 
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as 'pyq' | 'mock')}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4E84]"
              >
                <option value="pyq">PYQ Database</option>
                <option value="mock">Mock Exams</option>
              </select>
              
              {targetType === 'mock' && (
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="px-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4E84] max-w-[200px] truncate"
                >
                  <option value="">Select Exam</option>
                  {exams.map(ex => (
                    <option key={ex.id} value={ex.id}>{ex.title}</option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {importResult ? (
          <div className="bg-white p-10 rounded-xl shadow-sm border border-slate-200 text-center max-w-2xl mx-auto mt-10">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Import Successful</h2>
            <p className="text-slate-600 mb-8">Successfully imported {importResult.count} questions into the database.</p>
            <button 
              onClick={handleReset}
              className="px-6 py-2.5 bg-[#0B4E84] text-white rounded font-bold shadow hover:bg-[#0A4F8A] transition-colors"
            >
              Upload Another File
            </button>
          </div>
        ) : !data ? (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            {isParsing ? (
              <div className="flex flex-col items-center justify-center h-64">
                <div className="w-10 h-10 border-4 border-[#0B4E84]/20 border-t-[#0B4E84] rounded-full animate-spin mb-4"></div>
                <p className="text-slate-600 font-medium">Parsing file...</p>
              </div>
            ) : (
              <UploadDropzone onFileSelect={handleFileSelect} />
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <ValidationSummary 
              data={data} 
              onImport={handleImport} 
              onCancel={handleReset} 
              isImporting={isImporting}
            />
            <UploadPreviewTable data={data} />
          </div>
        )}
      </div>
    </div>
  );
}
