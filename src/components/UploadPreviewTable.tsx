import React from 'react';
import { ParsedRow } from '../types/pyq';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface UploadPreviewTableProps {
  data: ParsedRow[];
}

export default function UploadPreviewTable({ data }: UploadPreviewTableProps) {
  if (!data || data.length === 0) return <div className="p-4 text-center text-slate-500">No data to preview</div>;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 shadow-sm bg-white">
      <table className="w-full text-left border-collapse text-sm">
        <thead className="bg-[#0B4E84] text-white">
          <tr>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider w-16 text-center">Row</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider w-24 text-center">Status</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider w-32">Topic</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider w-32">Difficulty</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Question Preview</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider w-24">Options</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.slice(0, 100).map((row, i) => (
            <tr key={i} className={row._isValid ? "hover:bg-slate-50" : "bg-red-50 hover:bg-red-100"}>
              <td className="px-4 py-3 text-center text-slate-500 font-mono text-xs">{row._rowNumber}</td>
              <td className="px-4 py-3 text-center">
                {row._isValid ? (
                  <span className="inline-flex items-center text-green-600 bg-green-100 px-2 py-0.5 rounded text-xs font-bold">
                    <CheckCircle className="w-3 h-3 mr-1" /> Valid
                  </span>
                ) : (
                  <span className="inline-flex items-center text-red-600 bg-red-100 px-2 py-0.5 rounded text-xs font-bold group relative cursor-help">
                    <XCircle className="w-3 h-3 mr-1" /> Error
                    <div className="absolute hidden group-hover:block bottom-full mb-2 bg-slate-800 text-white p-2 rounded shadow-lg text-[10px] w-48 text-left z-10 left-1/2 -translate-x-1/2">
                      <ul className="list-disc pl-3">
                        {row._errors?.map((err, errIdx) => <li key={errIdx}>{err}</li>)}
                      </ul>
                    </div>
                  </span>
                )}
              </td>
              <td className="px-4 py-3 font-medium text-slate-700">{row.topic || <span className="text-red-400">Missing</span>}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded text-xs font-bold ${row.difficulty === 'Easy' ? 'bg-green-100 text-green-700' : row.difficulty === 'Medium' ? 'bg-blue-100 text-blue-700' : row.difficulty === 'Hard' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}`}>
                  {row.difficulty || 'Invalid'}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="line-clamp-2 text-slate-600 max-w-md">
                  {row.question || <span className="text-red-400 font-semibold">Missing Question Text</span>}
                </div>
              </td>
              <td className="px-4 py-3 text-slate-500 text-xs">
                {row.options?.filter(o => !!o).length || 0}/4
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {data.length > 100 && (
        <div className="p-3 text-center bg-slate-50 text-slate-500 text-xs font-semibold border-t border-slate-200">
          Showing first 100 rows. {data.length - 100} more rows not shown.
        </div>
      )}
    </div>
  );
}
