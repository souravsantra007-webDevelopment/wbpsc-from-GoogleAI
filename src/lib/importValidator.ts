import { PYQQuestion } from '../types/pyq';

export const validateQuestionRow = (row: Partial<PYQQuestion>, targetType: 'pyq' | 'mock' = 'pyq'): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (targetType === 'pyq') {
    if (!row.exam) errors.push("Missing 'exam'");
    if (!row.year || isNaN(row.year)) errors.push("Invalid or missing 'year'");
    if (!row.paper) errors.push("Missing 'paper'");
    if (!row.topic) errors.push("Missing 'topic'");
    if (!row.difficulty || !['Easy', 'Medium', 'Hard'].includes(row.difficulty)) {
      errors.push("Difficulty must be 'Easy', 'Medium', or 'Hard'");
    }
    if (!row.keyConcept) errors.push("Missing 'keyConcept'");
  }

  if (!row.question) errors.push("Missing 'question'");
  if (!row.options || row.options.length !== 4) {
    errors.push("Must provide exactly 4 options");
  } else {
    row.options.forEach((opt, i) => {
      if (!opt) errors.push(`Missing option ${i + 1}`);
    });
  }
  
  if (row.answerIndex === undefined || isNaN(row.answerIndex) || row.answerIndex < 0 || row.answerIndex > 3) {
    errors.push("AnswerIndex must be an integer between 0 and 3");
  }
  
  if (!row.explanation) errors.push("Missing 'explanation'");

  return {
    isValid: errors.length === 0,
    errors
  };
};

// Simple in-memory duplicate check across a batch
export const checkDuplicates = (rows: any[]): void => {
  const seenQuestions = new Set<string>();
  
  rows.forEach(row => {
    if (row.question && row._isValid) {
      const normalizedQ = row.question.toLowerCase().replace(/\s+/g, ' ').trim();
      if (seenQuestions.has(normalizedQ)) {
        row._isValid = false;
        row._errors.push("Duplicate question detected in this batch");
      } else {
        seenQuestions.add(normalizedQ);
      }
    }
  });
};
