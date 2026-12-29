export type Lang = 'hinglish' | 'hi' | 'en';
export type Exam = 'JEE' | 'NEET' | 'Boards';
export type Stage = 'free' | 'enquired' | 'talking' | 'joined' | 'lost';
export const REASONS = ['fees', 'parents', 'backlog', 'doubts', 'language', 'online', 'timing', 'trust', 'unsure'] as const;
export type Reason = (typeof REASONS)[number];

/** What each reason is called on screen, and what it means. */
export const REASON_LABEL: Record<Reason, string> = {
  fees: 'Fees', parents: 'Parents not convinced', backlog: 'Fear of backlog', doubts: 'Doubt support', language: 'Language',
  online: 'Online or offline', timing: 'Class timing', trust: 'Trust in results', unsure: 'Not known yet',
};

export interface Batch {
  id: string; name: string; exam: Exam; year: number; lang: 'hinglish' | 'en'; price: number; starts: string;
  hours: string; mode: 'online' | 'centre'; catchUp: string; doubts: string; demo: string; instalments: number;
  /** Set when the course only suits students repeating a year. */
  droppers?: true;
}
/** What the student did while studying free. */
export interface Signals { hours: number; lastSeenDays: number; tests: number; openedFeePage: boolean }
export interface Student {
  id: string; name: string; classLevel: string; exam: Exam; city: string; lang: Lang; minor: boolean; parent: string | null; parentConsent: boolean;
  optedOut: boolean; source: string; stage: Stage; group: 'followed' | 'control'; reason: Reason; evidence: string; signals: Signals;
  batchId: string | null; createdAt: string; joinedAt: string | null; needsHuman: string | null;
}
export type MessageStatus = 'received' | 'draft' | 'sent' | 'blocked' | 'skipped';
export interface Check { rule: string; ok: boolean; note: string }
export interface Message {
  id: string; studentId: string; from: 'student' | 'dakhila' | 'counsellor'; to: 'student' | 'parent' | 'team'; body: string;
  status: MessageStatus; checks: Check[]; at: string;
}
export interface Scene { say: string; show: string; seconds: number }
export interface Ad {
  id: string; reason: Reason; angle: string; lang: Lang; headline: string; sub: string; scenes: Scene[]; caption: string; cta: string;
  look: 'vermilion' | 'peacock' | 'marigold'; status: 'draft' | 'testing' | 'winner' | 'stopped'; checks: Check[];
  reach: number; enquiries: number; joins: number; spend: number; createdAt: string;
}
export interface Activity { id: string; at: string; text: string; studentId: string | null }
