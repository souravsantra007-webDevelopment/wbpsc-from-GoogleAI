export interface PYQQuestion {
  id: number;
  exam: string;
  year: number;
  paper: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  question: string;
  options: [string, string, string, string];
  answerIndex: number;
  explanation: string;
  keyConcept: string;
}

export interface ImportError {
  row: number;
  message: string;
}

export interface ParsedRow extends Partial<PYQQuestion> {
  _rowNumber: number;
  _isValid: boolean;
  _errors: string[];
}
