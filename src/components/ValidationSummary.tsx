import React from 'react';
import { ParsedRow } from '../types/pyq';
import { CheckCircle, AlertTriangle } from 'lucide-react';

interface ValidationSummaryProps {
  data: ParsedRow[];
  onImport: () => void;
  onCancel: () => void;
  isImporting: boolean;
}

export default function ValidationSummary({ data, onImport, onCancel, isImporting }: ValidationSummaryProps) {
  const total = data.length;
  const valid = data.filter(r => r._isValid).length;
  const invalid = total - valid;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <h3 className="text-lg font-bold text-[#0B4E84] mb-4">Validation Summary</h3>
      
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
          <div className="text-2xl font-bold text-slate-700">{total}</div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Rows</div>
        </div>
        <div className="bg-green-50 p-4 rounded-lg border border-green-100 text-center">
          <div className="text-2xl font-bold text-green-600">{valid}</div>
          <div className="text-xs font-semibold text-green-700 uppercase tracking-wider">Valid</div>
        </div>
        <div className="bg-red-50 p-4 rounded-lg border border-red-100 text-center">
          <div className="text-2xl font-bold text-red-600">{invalid}</div>
          <div className="text-xs font-semibold text-red-700 uppercase tracking-wider">Errors</div>
        </div>
      </div>

      {invalid > 0 && (
        <div className="mb-6 p-4 bg-orange-50 border-l-4 border-orange-500 rounded text-orange-800 text-sm flex items-start">
          <AlertTriangle className="w-5 h-5 mr-3 shrink-0 text-orange-500" />
          <div>
            <p className="font-bold mb-1">Attention Required</p>
            <p>Only the {valid} valid rows will be imported. Please review the errors in the table below, or cancel to fix your file and try again.</p>
          </div>
        </div>
      )}

      {invalid === 0 && total > 0 && (
        <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded text-green-800 text-sm flex items-start">
          <CheckCircle className="w-5 h-5 mr-3 shrink-0 text-green-500" />
          <div>
            <p className="font-bold mb-1">Ready to Import</p>
            <p>All {total} rows are valid and ready to be added to the database.</p>
          </div>
        </div>
      )}

      <div className="flex justify-end space-x-3">
        <button 
          onClick={onCancel}
          disabled={isImporting}
          className="px-5 py-2.5 rounded font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button 
          onClick={onImport}
          disabled={valid === 0 || isImporting}
          className="px-6 py-2.5 rounded font-bold text-white bg-[#0B4E84] hover:bg-[#0A4F8A] transition-colors shadow-sm disabled:opacity-50 disabled:bg-slate-400 flex items-center"
        >
          {isImporting ? (
            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div> Importing...</>
          ) : (
            `Import ${valid} Valid Rows`
          )}
        </button>
      </div>
    </div>
  );
}
