import React, { useCallback, useRef } from 'react';
import { UploadCloud, FileJson, FileText } from 'lucide-react';

interface UploadDropzoneProps {
  onFileSelect: (file: File) => void;
}

export default function UploadDropzone({ onFileSelect }: UploadDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      validateAndSelect(file);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSelect(e.target.files[0]);
    }
  };

  const validateAndSelect = (file: File) => {
    if (file.name.endsWith('.csv') || file.name.endsWith('.json') || file.type === 'application/json' || file.type === 'text/csv') {
      onFileSelect(file);
    } else {
      alert("Please upload a valid CSV or JSON file.");
    }
  };

  const triggerSelect = () => {
    fileInputRef.current?.click();
  };

  const handleDownloadCSV = (e: React.MouseEvent) => {
    e.stopPropagation();
    const csvContent = `exam,year,paper,topic,difficulty,question,optionA,optionB,optionC,optionD,answerIndex,explanation,keyConcept
WBPSC Miscellaneous,2023,Pre,Polity,Easy,"Which part of the Indian Constitution deals with Fundamental Rights?","Part III","Part IV","Part IVA","Part V",0,"Part III of the Indian Constitution (Articles 12 to 35) deals with Fundamental Rights.","Constitution of India"`;
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'pyq_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadJSON = (e: React.MouseEvent) => {
    e.stopPropagation();
    const jsonContent = JSON.stringify({
      questions: [
        {
          exam: "WBPSC Miscellaneous",
          year: 2023,
          paper: "Pre",
          topic: "Polity",
          difficulty: "Easy",
          question: "Which part of the Indian Constitution deals with Fundamental Rights?",
          options: ["Part III", "Part IV", "Part IVA", "Part V"],
          answerIndex: 0,
          explanation: "Part III of the Indian Constitution (Articles 12 to 35) deals with Fundamental Rights.",
          keyConcept: "Constitution of India"
        }
      ]
    }, null, 2);
    
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'pyq_template.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={triggerSelect}
      className="border-2 border-dashed border-slate-300 hover:border-[#0B4E84] hover:bg-blue-50 rounded-xl p-10 text-center cursor-pointer transition-colors bg-white shadow-sm flex flex-col items-center justify-center min-h-[300px]"
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".csv,.json,text/csv,application/json" 
        className="hidden" 
      />
      <div className="bg-blue-100 p-4 rounded-full mb-4 text-[#0B4E84]">
        <UploadCloud className="w-10 h-10" />
      </div>
      <h3 className="text-lg font-bold text-slate-700 mb-2">Drag and drop your file here</h3>
      <p className="text-slate-500 mb-6 text-sm">Supports .CSV and .JSON formats</p>
      
      <div className="flex space-x-4">
        <button 
          onClick={handleDownloadCSV}
          className="flex items-center text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors px-3 py-1.5 rounded"
        >
          <FileText className="w-4 h-4 mr-1.5 text-blue-500" /> CSV Template
        </button>
        <button 
          onClick={handleDownloadJSON}
          className="flex items-center text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors px-3 py-1.5 rounded"
        >
          <FileJson className="w-4 h-4 mr-1.5 text-orange-500" /> JSON Template
        </button>
      </div>
      
      <button className="mt-8 px-6 py-2.5 bg-[#0B4E84] text-white rounded font-bold shadow hover:bg-[#0A4F8A] transition-colors">
        Browse Files
      </button>
    </div>
  );
}
