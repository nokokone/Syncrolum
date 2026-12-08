// src/types/lms.ts
export type CourseStatus = 'published' | 'draft' | 'archived';

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: CourseStatus;
  modulesCount: number;
  lessonsCount: number;
  enrolledCount: number;
  avgCompletion: number;
  description: string;
  instructorName: string;
  instructorRole: string;
  eidasEnabled: boolean;
  sha256Hash: string;
  updatedAt: string;
}

export interface QuizOption {
  id: string;
  label: string;
  tag: string;
  text: string;
  hint?: string;
  isCorrect: boolean;
  feedback: string;
}

export interface QuizQuestion {
  id: string;
  number: number;
  title: string;
  type: 'single_choice' | 'multiple_choice' | 'video_case' | 'numeric' | 'boolean' | 'branching';
  points: number;
  required: boolean;
  sectorContext: string;
  verbatimScenario: string;
  instruction: string;
  options: QuizOption[];
  masterExplanation: string;
}

export interface PricingOffer {
  id: string;
  title: string;
  badge?: string;
  enrolledCount: number;
  description: string;
  priceXof: number;
  priceFormatted: string;
  secondaryPriceLabel: string;
  gatewaysLabel: string;
  dunningNotice?: string;
  isPublic: boolean;
  type: 'one_time' | 'installment_3x' | 'vip_mentorship' | 'recurring_trial';
}

export interface PromoCode {
  code: string;
  discountLabel: string;
  targetOffers: string;
  used: number;
  maxUses: number;
  validUntil: string;
  active: boolean;
}

export interface CommunityChannel {
  id: string;
  slug: string;
  name: string;
  courseTitle: string;
  visibility: 'Privé' | 'Groupe' | 'Ouvert' | 'VIP';
  onlineCount: number;
  membersCount: number;
  lastActivity: string;
  charter: string;
}

export interface CommunityMessage {
  id: string;
  authorName: string;
  authorInitials: string;
  authorRole: string;
  isBot?: boolean;
  isReply?: boolean;
  timestamp: string;
  content: string;
  likes: number;
  repliesCount: number;
  quizEmbed?: {
    title: string;
    version: string;
    questionsCount: number;
    passThreshold: number;
    durationMinutes: number;
    xpReward: number;
    startedCount: number;
    avgScore: number;
  };
}

export interface LearnerMember {
  id: string;
  initials: string;
  fullName: string;
  email: string;
  courseTitle: string;
  cohort: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  xp: number;
  levelLabel: string;
  channels: string[];
  postsCount: number;
  lastAccess: string;
  isOnline: boolean;
  isCertifiedEidas: boolean;
}
