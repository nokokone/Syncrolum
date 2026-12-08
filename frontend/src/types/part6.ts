/**
 * SYNCROLUM™ V2 — CONTRATS DE DONNÉES & DTOs PARTIE 6
 * LMS CERTIFIANT, COMMUNAUTÉS, TARIFICATION/DUNNING & SUITE MARKETING OMNICANALE
 */

// ============================================================================
// MODULE A — LMS & QUIZ CERTIFIANT eIDAS
// ============================================================================

export type QuizQuestionType =
  | 'CHOICE_SINGLE'
  | 'CHOICE_MULTIPLE'
  | 'VIDEO_CASE'
  | 'NUMERIC_ROI'
  | 'TRUE_FALSE'
  | 'BRANCHING_SCENARIO';

export interface QuizOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  isCorrect: boolean;
  feedback: string;
  roiValue?: number;
}

export interface QuizQuestion {
  id: string;
  number: number;
  title: string;
  points: number;
  type: QuizQuestionType;
  isRequired: boolean;
  situationVerbatim: string;
  questionText: string;
  options: QuizOption[];
  pedagogicalFeedback: string;
  eidasRequirementLabel?: string;
  memoRef?: string;
}

export interface LearnerEvaluationSession {
  sessionId: string;
  learnerId: string;
  learnerName: string;
  learnerRef: string;
  courseTitle: string;
  moduleTitle: string;
  lessonTitle: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  progressPct: number;
  currentXp: number;
  targetXp: number;
  remainingSeconds: number;
  attemptNumber: number;
  maxAttempts: number;
  passingThresholdPct: number;
  selectedOptionId?: string;
  personalReflectionNotes?: string;
  answers: Record<string, string>;
  status: 'IN_PROGRESS' | 'PASSED' | 'FAILED' | 'PAUSED';
  qualioPiCertificateRef: string;
  eidasToken: string;
  sha256Seal: string;
}

export interface QuizConfig {
  version: string;
  questionsCount: number;
  passingThresholdPct: number;
  durationMinutes: number;
  randomizeQuestions: boolean;
  maxPoints: number;
  sha256Hash: string;
  status: 'DRAFT' | 'DEPLOYED_PRODUCTION';
}

// ============================================================================
// MODULE B — FORMATIONS, COHORTES, TARIFS, DUNNING & FACTURATION DGI
// ============================================================================

export type CourseLevel = 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE' | 'EXPERT';

export interface CourseItem {
  id: string;
  title: string;
  slug: string;
  instructorName: string;
  instructorTitle: string;
  category: string;
  level: CourseLevel;
  durationLabel: string;
  coverImageUrl: string;
  modulesCount: number;
  lessonsCount: number;
  enrolledCount: number;
  completionRatePct: number;
  isCertifyingEidas: boolean;
  dripScheduleLabel: string;
  hasDedicatedCommunity: boolean;
  priceXof: number;
  priceEur: number;
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';
}

export interface CoursePricingTier {
  id: string;
  title: string;
  type: 'ONE_TIME' | 'THREE_TIMES' | 'VIP_1ON1' | 'SUBSCRIPTION';
  badgeLabel: string;
  priceXof: number;
  priceEur: number;
  installmentsCount?: number;
  intervalLabel?: string;
  caldavReservationRequired?: boolean;
  freeTrialDays?: number;
  isPopular?: boolean;
  features: string[];
}

export interface PromoCode {
  code: string;
  discountPct: number;
  maxUses: number;
  usedCount: number;
  validUntil: string;
  active: boolean;
}

export interface DunningPolicy {
  stepJ0: string;
  stepJ2: string;
  stepJ3: string;
  stepJ5: string;
  trialSevenDaysNotice: string;
  dgiTaxRatePct: number;
  dgiTaxId: string;
  eidasSealingEnabled: boolean;
}

export interface LearnerMember {
  id: string;
  memberRef: string;
  fullName: string;
  email: string;
  phone: string;
  organizationName: string;
  cohort: string;
  enrolledCourseId: string;
  courseTitle: string;
  progressPct: number;
  lessonsCompleted: number;
  totalLessons: number;
  xpPoints: number;
  levelTier: string;
  communityChannels: string[];
  lastAccessAtIso: string;
  status: 'ACTIVE' | 'CERTIFIED_EIDAS' | 'AT_RISK' | 'INACTIVE';
  certificateSha256?: string;
}

// ============================================================================
// MODULE C — COMMUNAUTÉS, SALONS & RAPPELS AUTOMATIQUES WHATSAPP
// ============================================================================

export interface CommunityChannel {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  category: string;
  associatedCourseId?: string;
  accessType: 'PUBLIC' | 'PRIVATE' | 'XP_RESTRICTED';
  minXpRequired?: number;
  leadMentor: string;
  autoModerationEnabled: boolean;
  allowAttachments: boolean;
  allowThreads: boolean;
  whatsappAlertOnMentorMention: boolean;
  membersCount: number;
  unreadCount: number;
}

export interface CommunityPost {
  id: string;
  channelId: string;
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  isBot: boolean;
  title?: string;
  content: string;
  createdAtIso: string;
  reactions: { emoji: string; count: number; activeUserIds: string[] }[];
  repliesCount: number;
  quizCard?: {
    lessonTitle: string;
    questionsCount: number;
    thresholdPct: number;
    durationMin: number;
    xpReward: number;
    evaluationSessionId: string;
  };
}

export interface WhatsAppReminderRule {
  ruleId: string;
  name: string;
  triggerDelayHours: number;
  exclusionThresholdPct: number;
  templateName: string;
  language: string;
  variableMappings: Record<string, string>;
  actionButtons: { label: string; urlOrPayload: string }[];
  dispatchWindow: string;
  smsFallbackHours: number;
  mentorEscalationDays: number;
  cohortEnrolledCount: number;
  targetedCount: number;
  estimatedCostXof: number;
  deliverabilityRatePct: number;
  status: 'SCHEDULED' | 'ACTIVE' | 'PAUSED';
}

export interface WhatsAppTargetLearner {
  memberRef: string;
  fullName: string;
  phone: string;
  lastActivityAgo: string;
  scorePct: number;
  status: 'PENDING_DISPATCH' | 'SENT' | 'OPENED' | 'EXCLUDED';
}

// ============================================================================
// MODULE D — CAMPAGNES, MJML, DNS/SMTP, SOCIAL & WATERFALL AUTOMATIONS
// ============================================================================

export interface EmailCampaign {
  id: string;
  campaignRef: string;
  name: string;
  subject: string;
  preheader: string;
  linkedSocialPostId?: string;
  senderName: string;
  senderEmail: string;
  status: 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'SENT';
  audienceSmartList: string;
  recipientsCount: number;
  openRatePct: number;
  clickRatePct: number;
  crmConversionsXof: number;
  aiSubjectScore: number;
  scheduledAtIso: string;
  sentAtIso?: string;
  spamScore: number;
  rfc8058Compliant: boolean;
  previewHtml: string;
}

export type MjmlBlockType =
  | 'HERO'
  | 'TEXT'
  | 'TITLE'
  | 'BUTTON_CTA'
  | 'IMAGE'
  | 'DIVIDER'
  | 'SPACER'
  | 'SOCIAL'
  | 'RAW_HTML'
  | 'BOOKING_1CLICK'
  | 'INVOICE_WAVE'
  | 'GOOGLE_REVIEWS'
  | 'EMERGENCY_247'
  | 'DOCTOR_SIGNATURE';

export interface MjmlStudioBlock {
  id: string;
  type: MjmlBlockType;
  title: string;
  icon: string;
  content: {
    heading?: string;
    subheading?: string;
    bodyText?: string;
    buttonText?: string;
    buttonUrl?: string;
    imageUrl?: string;
    altText?: string;
    doctorName?: string;
    doctorRole?: string;
    availableSlots?: string[];
    invoiceRef?: string;
    amountXof?: number;
    reviewRating?: number;
    reviewsCount?: number;
  };
  crmTagOnClick?: string;
  leadScoreDelta?: number;
  utmParams?: Record<string, string>;
  visibleCondition?: string;
}

export interface DnsRecordEntry {
  type: 'TXT' | 'CNAME' | 'MX';
  host: string;
  value: string;
  priority?: number;
  bitLength?: number;
  verified: boolean;
  policy?: 'p=reject';
}

export interface DnsDomainConfig {
  domain: string;
  type: 'DEDICATED_SUBDOMAIN' | 'ROOT_DOMAIN';
  serverNode: string;
  ipAddress: string;
  status: 'VERIFIED' | 'PENDING' | 'ERROR';
  deliverabilityScore: number;
  spfRecord: DnsRecordEntry;
  dkimRecord: DnsRecordEntry;
  dmarcRecord: DnsRecordEntry;
  cnameRecord: DnsRecordEntry;
  mxRecord: DnsRecordEntry;
  sha256Proof: string;
  inboxPlacement: {
    googleWorkspace: number;
    microsoft365: number;
    yahooMail: number;
    appleMail: number;
  };
}

export interface SmtpRawLog {
  timestampIso: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  code: number;
  message: string;
  tlsVersion: string;
  clientIp: string;
}

export type SocialNetwork =
  | 'FACEBOOK'
  | 'INSTAGRAM'
  | 'THREADS'
  | 'LINKEDIN'
  | 'X'
  | 'GOOGLE_BUSINESS'
  | 'PINTEREST'
  | 'TIKTOK';

export interface SocialPost {
  id: string;
  postRef: string;
  channels: SocialNetwork[];
  contentGlobal: string;
  channelOverrides?: Partial<Record<SocialNetwork, string>>;
  mediaUrl?: string;
  scheduledForIso: string;
  status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED';
  aiTone: 'EMPATHIQUE' | 'EXPERT_MEDICAL' | 'URGENCE' | 'COMMERCIAL';
  hashtags: string[];
  metrics?: {
    likes: number;
    comments: number;
    shares: number;
    clicks: number;
  };
}

export interface AutomationStageTelemetry {
  stageId: string;
  orderIndex: number;
  title: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'TASK' | 'WEBHOOK';
  delayLabel: string;
  enteredCount: number;
  dropCount: number;
  retentionPct: number;
  operatorDeliverability: {
    orangeCi: number;
    mtnCi: number;
    moovCi?: number;
    gmail: number;
    yahoo: number;
  };
  branchYesCount?: number;
  branchNoCount?: number;
  aiRecommendation?: string;
}

export interface AutomationSequence {
  id: string;
  sequenceRef: string;
  title: string;
  category: string;
  activeLeadsCount: number;
  completedLeadsCount: number;
  conversionRatePct: number;
  triggersLabel: string;
  stepsCount: number;
  status: 'ACTIVE' | 'PAUSED' | 'DRAFT';
  stages: AutomationStageTelemetry[];
}
