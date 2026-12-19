import { diffCalendarDays, getTodayDateString, parseLocalDate } from './dates';
import type {
  ConfidenceRating,
  ExamFormInput,
  ExamValidationErrors,
  SessionFormInput,
  SessionValidationErrors,
} from '../types/study';

const MIN_VALID_YEAR = 2000;
const MAX_EXAM_YEAR = 2035;
const MAX_MINUTES_PER_SESSION = 1440;
const MAX_WEEKLY_GOAL_HOURS = 168;

export interface SanitizedSessionValues {
  date: string;
  subject: string;
  topic: string;
  minutes: number;
  confidence: ConfidenceRating;
}

export function validateSessionInput(
  input: SessionFormInput,
  todayStr: string = getTodayDateString(),
): {
  valid: boolean;
  errors: SessionValidationErrors;
  sanitized?: SanitizedSessionValues;
} {
  const errors: SessionValidationErrors = {};

  const trimmedDate = input.date.trim();
  const parsedDate = parseLocalDate(trimmedDate);
  if (!trimmedDate) {
    errors.date = 'Please select a study date.';
  } else if (!parsedDate) {
    errors.date = 'Please enter a valid calendar date.';
  } else if (parsedDate.getFullYear() < MIN_VALID_YEAR) {
    errors.date = `Date cannot be earlier than ${MIN_VALID_YEAR}.`;
  } else {
    const daysFromToday = diffCalendarDays(trimmedDate, todayStr);
    if (daysFromToday < 0) {
      errors.date = 'Future dates cannot be logged as completed study sessions.';
    }
  }

  const normalizedSubject = input.subject.trim().replace(/\s+/g, ' ');
  if (!normalizedSubject) {
    errors.subject = 'Please enter a subject name.';
  } else if (!/[\p{L}\p{N}]/u.test(normalizedSubject)) {
    errors.subject = 'Subject must contain letters or numbers.';
  } else if (normalizedSubject.length > 50) {
    errors.subject = 'Subject name must be 50 characters or fewer.';
  }

  const normalizedTopic = input.topic.trim().replace(/\s+/g, ' ');
  if (normalizedTopic.length > 80) {
    errors.topic = 'Topic or note must be 80 characters or fewer.';
  }

  const trimmedMinutes = input.minutes.trim();
  const numericMinutes = Number(trimmedMinutes);
  if (!trimmedMinutes) {
    errors.minutes = 'Please enter minutes studied.';
  } else if (!Number.isFinite(numericMinutes)) {
    errors.minutes = 'Minutes studied must be a valid number.';
  } else if (numericMinutes <= 0) {
    errors.minutes = 'Minutes studied must be greater than 0.';
  } else if (numericMinutes > MAX_MINUTES_PER_SESSION) {
    errors.minutes = 'A single session cannot exceed 1,440 minutes (24 hours).';
  }

  const conf = input.confidence;
  if (conf === null || conf === undefined) {
    errors.confidence = 'Please select a confidence rating from 1 to 5.';
  } else if (!Number.isInteger(conf) || conf < 1 || conf > 5) {
    errors.confidence = 'Confidence rating must be a whole number from 1 to 5.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      date: trimmedDate,
      subject: normalizedSubject,
      topic: normalizedTopic,
      minutes: Math.round(numericMinutes * 10) / 10,
      confidence: conf as ConfidenceRating,
    },
  };
}

export function validateWeeklyGoal(goalInput: string): {
  valid: boolean;
  error?: string;
  value?: number;
} {
  const trimmed = goalInput.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a weekly hours target.' };
  }
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) {
    return { valid: false, error: 'Weekly target must be a valid number.' };
  }
  if (numeric <= 0) {
    return { valid: false, error: 'Weekly target must be greater than 0 hours.' };
  }
  if (numeric > MAX_WEEKLY_GOAL_HOURS) {
    return {
      valid: false,
      error: `Weekly target cannot exceed ${MAX_WEEKLY_GOAL_HOURS} hours (hours in a week).`,
    };
  }
  return {
    valid: true,
    value: Math.round(numeric * 10) / 10,
  };
}

export function validateExamInput(
  input: ExamFormInput,
  todayStr: string = getTodayDateString(),
): {
  valid: boolean;
  errors: ExamValidationErrors;
  sanitized?: { title: string; subject: string; examDate: string };
} {
  const errors: ExamValidationErrors = {};

  const title = input.title.trim().replace(/\s+/g, ' ');
  if (!title) {
    errors.title = 'Please enter an exam or milestone name.';
  } else if (title.length > 60) {
    errors.title = 'Title must be 60 characters or fewer.';
  }

  const subject = input.subject.trim().replace(/\s+/g, ' ');
  if (!subject) {
    errors.subject = 'Please enter the exam subject.';
  } else if (subject.length > 50) {
    errors.subject = 'Subject must be 50 characters or fewer.';
  }

  const examDate = input.examDate.trim();
  const parsed = parseLocalDate(examDate);
  if (!examDate) {
    errors.examDate = 'Please select an exam date.';
  } else if (!parsed) {
    errors.examDate = 'Please enter a valid calendar date.';
  } else if (parsed.getFullYear() > MAX_EXAM_YEAR) {
    errors.examDate = `Exam date must be ${MAX_EXAM_YEAR} or earlier.`;
  } else if (diffCalendarDays(todayStr, examDate) < 0) {
    errors.examDate = 'Exam countdown date must be today or in the future.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: { title, subject, examDate },
  };
}
