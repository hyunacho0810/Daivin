/**
 * Form and submission related type definitions
 */

/**
 * Submission status types
 */
export type SubmissionStatus = 'SUBMITTED' | 'DRAFT';

/**
 * Server response - submission item
 */
export type SubmissionItemAPI = {
  id: number;
  title: string;
  status: SubmissionStatus;
  updatedAt: string;
  companyId: number;
};

/**
 * Server response - submissions list
 */
export type SubmissionsResponse = {
  items: SubmissionItemAPI[];
  pageInfo: {
    size: number;
    hasNext: boolean;
    nextCursor?: string;
  };
};

/**
 * Client request parameters - fetch submissions
 */
export type FetchSubmissionsParams = {
  size?: number;
  after?: string;
};

/**
 * View model - submission item
 */
export type SubmissionItem = {
  id: number;
  title: string;
  status: SubmissionStatus;
  updatedAt: string;
  companyId: number;
};

/**
 * View model - submissions list result
 */
export type SubmissionListResult = {
  items: SubmissionItem[];
  pageInfo: {
    size: number;
    hasNext: boolean;
    nextCursor?: string;
  };
};

/**
 * Form data related types
 */
export type Section = {
  id: number;
  title: string;
  position: number;
};

export type QuestionInputType = 'SHORT_TEXT' | 'LONG_TEXT' | 'SELECT';

export type Question = {
  id: number;
  sectionId: number;
  keySlug: string;
  label: string;
  inputType: QuestionInputType;
  required: boolean;
  position: number;
  placeholder: string | null;
  options: string[] | null;
  answer?: {
    isBlank: boolean;
    text: string | null;
    number: number | null;
    date: string | null;
    json: string | null;
  };
};

/**
 * Server response - form data
 */
export type FormDataAPI = {
  company?: {
    keySlug: string;
    name: string | null;
  };
  form: {
    formVersionId?: number;
    formTitle?: string;
    id?: number;
    title?: string;
  };
  submission: {
    id: number;
    status?: string;
    createdAt: string;
    updatedAt?: string;
    submittedAt?: string;
  };
  sections: Section[];
  questions: Question[];
};

/**
 * Form values type
 */
export type FormValues = {
  [key: string]: string | string[];
};

/**
 * Dynamic fields type
 */
export type DynamicFields = {
  [key: string]: string[];
};

/**
 * Answer submission data
 */
export type AnswerSubmission = {
  questionId: number;
  text: string;
};

/**
 * Submission request data
 */
export type SubmissionRequest = {
  answers: AnswerSubmission[];
};