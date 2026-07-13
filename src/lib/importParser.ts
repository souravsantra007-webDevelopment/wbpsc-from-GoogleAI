import Papa from 'papaparse';
import { ParsedRow, PYQQuestion } from '../types/pyq';
import { validateQuestionRow } from './importValidator';

export const parseCSV = (file: File, targetType: 'pyq' | 'mock' = 'pyq'): Promise<ParsedRow[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedRows: ParsedRow[] = results.data.map((row: any, index: number) => {
          const rawQuestion: Partial<PYQQuestion> = {
            id: row.id ? parseInt(row.id, 10) : undefined,
            exam: row.exam?.trim(),
            year: row.year ? parseInt(row.year, 10) : undefined,
            paper: row.paper?.trim(),
            topic: row.topic?.trim(),
            difficulty: row.difficulty?.trim() as any,
            question: row.question?.trim(),
            options: [
              row.optionA?.trim() || row.options?.[0]?.trim() || '',
              row.optionB?.trim() || row.options?.[1]?.trim() || '',
              row.optionC?.trim() || row.options?.[2]?.trim() || '',
              row.optionD?.trim() || row.options?.[3]?.trim() || ''
            ],
            answerIndex: row.answerIndex !== undefined && row.answerIndex !== '' ? parseInt(row.answerIndex, 10) : undefined,
            explanation: row.explanation?.trim(),
            keyConcept: row.keyConcept?.trim()
          };

          const { isValid, errors } = validateQuestionRow(rawQuestion, targetType);

          return {
            ...rawQuestion,
            _rowNumber: index + 1,
            _isValid: isValid,
            _errors: errors
          } as ParsedRow;
        });

        resolve(parsedRows);
      },
      error: (error) => {
        reject(error);
      }
    });
  });
};

export const parseJSON = (file: File, targetType: 'pyq' | 'mock' = 'pyq'): Promise<ParsedRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const data = JSON.parse(text);
        const questionsArray = Array.isArray(data) ? data : data.questions || [];
        
        const parsedRows: ParsedRow[] = questionsArray.map((row: any, index: number) => {
          const rawQuestion: Partial<PYQQuestion> = {
            id: row.id !== undefined ? Number(row.id) : undefined,
            exam: row.exam?.trim(),
            year: row.year !== undefined ? Number(row.year) : undefined,
            paper: row.paper?.trim(),
            topic: row.topic?.trim(),
            difficulty: row.difficulty?.trim() as any,
            question: row.question?.trim(),
            options: Array.isArray(row.options) && row.options.length === 4 
              ? [row.options[0]?.trim(), row.options[1]?.trim(), row.options[2]?.trim(), row.options[3]?.trim()]
              : ['', '', '', ''],
            answerIndex: row.answerIndex !== undefined ? Number(row.answerIndex) : undefined,
            explanation: row.explanation?.trim(),
            keyConcept: row.keyConcept?.trim()
          };

          const { isValid, errors } = validateQuestionRow(rawQuestion, targetType);

          return {
            ...rawQuestion,
            _rowNumber: index + 1,
            _isValid: isValid,
            _errors: errors
          } as ParsedRow;
        });
        
        resolve(parsedRows);
      } catch (err) {
        reject(new Error("Failed to parse JSON file"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
};
