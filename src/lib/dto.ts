/**
 * Typed transport objects shared by the service layer and the UI.
 * Client-safe: types only, no runtime dependencies on server code.
 */
import type {
  EmploymentType,
  ExperienceLevel,
  JobSource,
  SalaryPeriod,
  Suggestion,
  WeakSection,

} from "@/lib/schemas";

export type ResumeRecord = {
  id: string;
  /** Editable display name (rename target). */
  title: string;
  /** Original uploaded file name. */
  fileName: string;
  storagePath: string;
  fileType: string;
  fileSize: number;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
  hasText: boolean;
  charCount: number;
  wordCount: number;
};

/** Parsed resume text, persisted separately from the original file. */
export type ResumeParsedData = {
  resumeId: string;
  content: string;
  charCount: number;
  wordCount: number;
  parser: string;
  updatedAt: string;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export type ResumePreview = {
  resume: ResumeRecord;
  parsed: ResumeParsedData | null;
  /** Short-lived signed URL for the original file. */
  fileUrl: string | null;
};

export type JobRecord = {
  id: string;
  title: string;
  company: string;
  /** Rich text (sanitised HTML). */
  description: string;
  location: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  minExperienceYears: number | null;
  education: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryPeriod: SalaryPeriod;
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities: string[];
  keywords: string[];
  aiSummary: string;
  isFavorite: boolean;
  isArchived: boolean;
  source: JobSource;
  sourceUrl: string | null;
  externalId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
};

/** Immutable snapshot of a job description at a point in time. */
export type JobVersionRecord = {
  id: string;
  jobDescriptionId: string;
  version: number;
  changeNote: string;
  createdAt: string;
  snapshot: JobRecord;
};


export type AnalysisRecord = {
  id: string;
  resumeId: string | null;
  jobDescriptionId: string | null;
  resumeName: string;
  jobTitle: string;
  atsScore: number;
  keywordScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  projectScore: number;
  grammarScore: number;
  formattingScore: number;
  readabilityScore: number;
  actionVerbScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  weakSections: WeakSection[];
  suggestions: Suggestion[];
  priorityImprovements: Suggestion[];
  summary: string;
  model: string;
  provider: string;
  isFavorite: boolean;
  createdAt: string;
};


/** Everything the report route renders, resolved in a single round trip. */
export type AnalysisDetail = {
  analysis: AnalysisRecord;
  /** Previous run against the same job/resume, if any. */
  previous: AnalysisRecord | null;
  /** Chronological runs against the same job/resume (oldest first). */
  timeline: AnalysisRecord[];
  resume: ResumePreview | null;
  job: JobRecord | null;
};

/* --------------------------------------------------------------- optimizer */

/** Deterministic quality snapshot stamped onto every revision. */
export type OptimizationMetrics = {
  wordCount: number;
  bulletCount: number;
  quantifiedBulletRatio: number;
  weakPhraseCount: number;
  weakPhrases: string[];
  readabilityScore: number;
  actionVerbScore: number;
  formattingScore: number;
  grammarScore: number;
  missingSections: string[];
  keywordCoverage: number;
  keywordDensity: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  optimizationScore: number;
};

export type RevisionRecord = {
  id: string;
  sessionId: string;
  version: number;
  /** One of RevisionAction — kept as string so the DTO stays transport-only. */
  action: string;
  label: string;
  variantLabel: string;
  content: string;
  changes: string[];
  keywordsAdded: string[];
  weakWordsRemoved: string[];
  notes: string;
  metrics: OptimizationMetrics;
  model: string;
  provider: string;
  parentRevisionId: string | null;
  createdAt: string;
};

export type OptimizationSessionRecord = {
  id: string;
  resumeId: string | null;
  jobDescriptionId: string | null;
  title: string;
  resumeName: string;
  jobTitle: string;
  currentRevisionId: string | null;
  revisionCount: number;
  createdAt: string;
  updatedAt: string;
};

/** Everything the optimizer workspace renders, resolved in one round trip. */
export type OptimizationDetail = {
  session: OptimizationSessionRecord;
  /** Oldest first, so version order matches the timeline. */
  revisions: RevisionRecord[];
  base: RevisionRecord | null;
  current: RevisionRecord | null;
  job: JobRecord | null;
  /** Target keywords used for coverage and density scoring. */
  keywords: string[];
};

/** One optimize run: the revisions it produced, plus which one is now current. */
export type OptimizeResult = {
  session: OptimizationSessionRecord;
  created: RevisionRecord[];
  current: RevisionRecord;
};


export type ProfileRecord = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  createdAt: string | null;
  isAdmin: boolean;
};

export type PlanState = {
  plan: string;
  status: string;
  currentPeriodEnd: string | null;
  analysesUsed: number;
  limit: number | null;
  remaining: number | null;
  periodStart: string;
};

export type AdminOverview = {
  totalUsers: number;
  totalResumes: number;
  totalAnalyses: number;
  analysesLast30Days: number;
  averageScore: number;
  paidSubscribers: number;
};

export type AdminUserRow = {
  id: string;
  fullName: string;
  createdAt: string;
  roles: string[];
  plan: string;
  status: string;
  analysisCount: number;
};

export type MutationResult = { ok: true };

export type SignedUrlResult = { url: string };

export type ReportFileResult = { base64: string; fileName: string };

/* ---------------------------------------------------------------- billing */

export type SubscriptionRecord = {
  plan: string;
  status: string;
  provider: string;
  interval: string;
  currency: string;
  amount: number;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  trialEnd: string | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  pendingPlan: string | null;
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
};

export type InvoiceRecord = {
  id: string;
  provider: string;
  number: string;
  description: string;
  plan: string;
  status: string;
  amount: number;
  tax: number;
  currency: string;
  periodStart: string | null;
  periodEnd: string | null;
  issuedAt: string;
  paidAt: string | null;
  hostedUrl: string | null;
  pdfUrl: string | null;
};

export type PaymentRecord = {
  id: string;
  invoiceId: string | null;
  provider: string;
  status: string;
  amount: number;
  currency: string;
  method: string;
  description: string;
  failureReason: string | null;
  processedAt: string;
};

export type CreditEntryRecord = {
  id: string;
  amount: number;
  reason: string;
  kind: string;
  referenceId: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type CreditsState = {
  balance: number;
  granted: number;
  used: number;
  entries: CreditEntryRecord[];
};

export type SubscriptionEventRecord = {
  id: string;
  provider: string;
  type: string;
  fromPlan: string;
  toPlan: string;
  note: string;
  effectiveAt: string;
  createdAt: string;
};

/** Everything the /billing route renders, resolved in one round trip. */
export type BillingOverview = {
  provider: string;
  providerConfigured: boolean;
  hostedCheckout: boolean;
  subscription: SubscriptionRecord;
  usage: PlanState;
  credits: CreditsState;
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  events: SubscriptionEventRecord[];
  trialAvailable: boolean;
};

export type BillingActionResult = {
  ok: true;
  provider: string;
  mode: "hosted" | "internal";
  redirectUrl: string | null;
  message: string;
};

/* --------------------------------------------------------------- settings */

export type PreferencesRecord = {
  theme: string;
  language: string;
  timezone: string;
  reduceMotion: boolean;
  highContrast: boolean;
  largerText: boolean;
  notifyProductEmails: boolean;
  notifyAnalysisComplete: boolean;
  notifyWeeklySummary: boolean;
  notifyBillingAlerts: boolean;
  notifySecurityAlerts: boolean;
  privacyProfileDiscoverable: boolean;
  privacyUsageAnalytics: boolean;
  privacyAiTraining: boolean;
  privacyRetentionDays: number;
  updatedAt: string | null;
};

export type ApiKeyRecord = {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

/** Returned once, at creation time — the plaintext token is never stored. */
export type ApiKeyIssued = {
  key: ApiKeyRecord;
  token: string;
};

export type SessionRecord = {
  id: string;
  device: string;
  browser: string;
  platform: string;
  ipAddress: string;
  location: string;
  isCurrent: boolean;
  lastSeenAt: string;
  revokedAt: string | null;
  createdAt: string;
};

export type ConnectedAccountRecord = {
  id: string;
  provider: string;
  accountEmail: string;
  accountLabel: string;
  status: string;
  connectedAt: string;
};

export type AuditEntryRecord = {
  id: string;
  action: string;
  category: string;
  description: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
};

export type SecurityState = {
  email: string;
  emailConfirmed: boolean;
  hasPassword: boolean;
  providers: string[];
  lastSignInAt: string | null;
  activeSessions: number;
  activeApiKeys: number;
};

/** Everything /settings renders, resolved in a single round trip. */
export type SettingsOverview = {
  profile: ProfileRecord;
  preferences: PreferencesRecord;
  security: SecurityState;
  apiKeys: ApiKeyRecord[];
  sessions: SessionRecord[];
  connectedAccounts: ConnectedAccountRecord[];
  audit: AuditEntryRecord[];
};

export type DataExportResult = { fileName: string; json: string };
