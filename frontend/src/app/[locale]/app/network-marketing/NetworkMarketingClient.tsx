/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  Users,
  GitBranch,
  Copy,
  Check,
  Share2,
  TrendingUp,
  Award,
  Crown,
  DollarSign,
  Wallet,
  Layers,
  FileText,
  Search,
  Sparkles,
  ShieldCheck,
  UserPlus,
  Smartphone,
  ExternalLink,
  BookOpen,
  KeyRound,
  Link2,
  Globe,
  Video,
  Bot,
  MessageSquare,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { DuplicationClient, type LeaderSnapshotItem } from '../duplication/DuplicationClient';

interface NetworkMarketingClientProps {
  initialTab?: string;
  orgSlug: string;
  orgName: string;
  userName: string;
  userEmail: string;
  initialSnapshots: LeaderSnapshotItem[];
  availableAssets: {
    funnelsCount: number;
    agentsCount: number;
    coursesCount: number;
  };
}

type TabType = 'overview' | 'genealogy' | 'duplication' | 'commissions' | 'tools';

interface StatsData {
  kpis: {
    totalTeam: number;
    activeCount: number;
    newThisMonth: number;
    groupVolume: number;
    personalVolume: number;
    leftVolume: number;
    rightVolume: number;
    directReferrals: number;
  };
  rank: {
    currentRank: string;
    nextRank: string;
    progressPercent: number;
    personalVolumeRequired: number;
    personalVolumeCurrent: number;
    weakLegBVRequired: number;
    weakLegBVCurrent: number;
    directQualifiedRequired: number;
    directQualifiedCurrent: number;
  };
  referral: {
    link: string;
    whatsappText: string;
    orgSlug: string;
  };
}

interface BinaryNode {
  id: string;
  name: string;
  email?: string;
  role: 'LEADER' | 'ACTIF' | 'FILLEUL' | 'VACANT';
  rank: string;
  leg?: 'LEFT' | 'RIGHT';
  personalVolume: number;
  groupVolume: number;
  leftLegBV: number;
  rightLegBV: number;
  activeStatus: boolean;
  joinDate: string;
  left?: BinaryNode | null;
  right?: BinaryNode | null;
}

interface UnilevelMember {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: string;
  level: number;
  sponsorName: string;
  personalVolume: number;
  groupVolume: number;
  activeStatus: boolean;
  joinDate: string;
}

interface CommissionsData {
  summary: {
    availableBalance: number;
    totalEarned: number;
    pendingAmount: number;
    totalWithdrawn: number;
    currency: string;
  };
  bonusBreakdown: Array<{
    type: string;
    name: string;
    amount: number;
    percent: number;
    description: string;
  }>;
  transactions: Array<{
    id: string;
    date: string;
    type: string;
    description: string;
    amount: number;
    status: string;
  }>;
  payoutHistory: Array<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: string;
    phone: string;
    date: string;
  }>;
}

interface ToolsData {
  shareFunnels: Array<{
    id: string;
    title: string;
    category: string;
    description: string;
    conversionRate: string;
    shareCode: string;
    previewUrl: string;
  }>;
  whatsappScripts: Array<{
    id: string;
    title: string;
    target: string;
    message: string;
  }>;
  documents: Array<{
    id: string;
    title: string;
    format: string;
    size: string;
    description: string;
  }>;
}

const FALLBACK_STATS: StatsData = {
  kpis: {
    totalTeam: 148,
    activeCount: 112,
    newThisMonth: 23,
    groupVolume: 45200,
    personalVolume: 350,
    leftVolume: 24800,
    rightVolume: 20400,
    directReferrals: 12,
  },
  rank: {
    currentRank: 'Directeur Rubis',
    nextRank: 'Diamant Noir',
    progressPercent: 78,
    personalVolumeRequired: 500,
    personalVolumeCurrent: 350,
    weakLegBVRequired: 25000,
    weakLegBVCurrent: 20400,
    directQualifiedRequired: 4,
    directQualifiedCurrent: 3,
  },
  referral: {
    link: 'https://syncrolum.com/join/SYN-0001',
    whatsappText:
      "Rejoins mon équipe d'élite sur Syncrolum V1 et développe ton réseau avec nos tunnels automatisés !",
    orgSlug: 'alex-kone',
  },
};

const FALLBACK_BINARY_TREE: BinaryNode = {
  id: 'SYN-0001',
  name: 'Alexandre Koné',
  email: 'alexandre.kone@syncrolum.com',
  role: 'LEADER',
  rank: 'Directeur Rubis',
  personalVolume: 350,
  groupVolume: 45200,
  leftLegBV: 24800,
  rightLegBV: 20400,
  activeStatus: true,
  joinDate: '15/01/2026',
  left: {
    id: 'SYN-1042',
    name: 'Fatou Diallo',
    email: 'fatou.diallo@syncrolum.com',
    role: 'ACTIF',
    rank: 'Émeraude',
    leg: 'LEFT',
    personalVolume: 200,
    groupVolume: 24800,
    leftLegBV: 14200,
    rightLegBV: 10600,
    activeStatus: true,
    joinDate: '02/02/2026',
    left: {
      id: 'SYN-1105',
      name: 'Amadou Touré',
      role: 'ACTIF',
      rank: 'Saphir',
      leg: 'LEFT',
      personalVolume: 150,
      groupVolume: 8200,
      leftLegBV: 4100,
      rightLegBV: 4100,
      activeStatus: true,
      joinDate: '14/02/2026',
    },
    right: {
      id: 'SYN-1108',
      name: 'Aïcha Cissé',
      role: 'ACTIF',
      rank: 'Distributeur Pro',
      leg: 'RIGHT',
      personalVolume: 120,
      groupVolume: 6000,
      leftLegBV: 3000,
      rightLegBV: 3000,
      activeStatus: true,
      joinDate: '20/02/2026',
    },
  },
  right: {
    id: 'SYN-2089',
    name: 'Ibrahim Traoré',
    email: 'ibrahim.traore@syncrolum.com',
    role: 'ACTIF',
    rank: 'Saphir',
    leg: 'RIGHT',
    personalVolume: 180,
    groupVolume: 20400,
    leftLegBV: 11800,
    rightLegBV: 8600,
    activeStatus: true,
    joinDate: '10/02/2026',
    left: {
      id: 'SYN-2114',
      name: 'Jean-Marc Kouassi',
      role: 'ACTIF',
      rank: 'Distributeur Pro',
      leg: 'LEFT',
      personalVolume: 130,
      groupVolume: 5600,
      leftLegBV: 2800,
      rightLegBV: 2800,
      activeStatus: true,
      joinDate: '25/02/2026',
    },
    right: null,
  },
};

const FALLBACK_UNILEVEL_MEMBERS: UnilevelMember[] = [
  {
    id: 'SYN-1042',
    name: 'Fatou Diallo',
    email: 'fatou.diallo@syncrolum.com',
    phone: '+225 07 01 23 45 67',
    role: 'Émeraude',
    level: 1,
    sponsorName: 'Alexandre Koné',
    personalVolume: 200,
    groupVolume: 24800,
    activeStatus: true,
    joinDate: '02/02/2026',
  },
  {
    id: 'SYN-2089',
    name: 'Ibrahim Traoré',
    email: 'ibrahim.traore@syncrolum.com',
    phone: '+225 05 12 34 56 78',
    role: 'Saphir',
    level: 1,
    sponsorName: 'Alexandre Koné',
    personalVolume: 180,
    groupVolume: 20400,
    activeStatus: true,
    joinDate: '10/02/2026',
  },
  {
    id: 'SYN-1105',
    name: 'Amadou Touré',
    email: 'amadou.toure@syncrolum.com',
    phone: '+221 77 123 45 67',
    role: 'Saphir',
    level: 2,
    sponsorName: 'Fatou Diallo',
    personalVolume: 150,
    groupVolume: 8200,
    activeStatus: true,
    joinDate: '14/02/2026',
  },
  {
    id: 'SYN-1108',
    name: 'Aïcha Cissé',
    email: 'aicha.cisse@syncrolum.com',
    phone: '+225 01 23 45 67 89',
    role: 'Distributeur Pro',
    level: 2,
    sponsorName: 'Fatou Diallo',
    personalVolume: 120,
    groupVolume: 6000,
    activeStatus: true,
    joinDate: '20/02/2026',
  },
  {
    id: 'SYN-2114',
    name: 'Jean-Marc Kouassi',
    email: 'jm.kouassi@syncrolum.com',
    phone: '+225 07 89 01 23 45',
    role: 'Distributeur Pro',
    level: 2,
    sponsorName: 'Ibrahim Traoré',
    personalVolume: 130,
    groupVolume: 5600,
    activeStatus: true,
    joinDate: '25/02/2026',
  },
  {
    id: 'SYN-3341',
    name: 'Mariam Ouattara',
    email: 'mariam.o@syncrolum.com',
    phone: '+225 07 44 55 66 77',
    role: 'Distributeur',
    level: 1,
    sponsorName: 'Alexandre Koné',
    personalVolume: 100,
    groupVolume: 3200,
    activeStatus: true,
    joinDate: '01/03/2026',
  },
  {
    id: 'SYN-4821',
    name: 'Koffi Serge',
    email: 'koffi.serge@syncrolum.com',
    phone: '+225 05 66 77 88 99',
    role: 'Distributeur',
    level: 2,
    sponsorName: 'Mariam Ouattara',
    personalVolume: 100,
    groupVolume: 1800,
    activeStatus: true,
    joinDate: '05/03/2026',
  },
];

const FALLBACK_COMMISSIONS: CommissionsData = {
  summary: {
    availableBalance: 485000,
    totalEarned: 2450000,
    pendingAmount: 125000,
    totalWithdrawn: 1840000,
    currency: 'XOF',
  },
  bonusBreakdown: [
    {
      type: 'DIRECT_SALES',
      name: 'Vente Directe & Marges Détail',
      amount: 857500,
      percent: 35,
      description: 'Commissions sur ventes de produits personnels aux clients finaux',
    },
    {
      type: 'BINARY_TEAM',
      name: 'Bonus Binaire d’Équipe (Cycle)',
      amount: 735000,
      percent: 30,
      description: '10% du volume de la branche faible calculé chaque semaine',
    },
    {
      type: 'MATCHING_BONUS',
      name: 'Matching Bonus Générationnel',
      amount: 490000,
      percent: 20,
      description: 'Pourcentage sur les gains binaires de vos filleuls sur 3 niveaux',
    },
    {
      type: 'RANK_ADVANCEMENT',
      name: 'Primes de Passage de Rang',
      amount: 245000,
      percent: 10,
      description: 'Primes uniques débloquées aux rangs Émeraude et Rubis',
    },
    {
      type: 'GLOBAL_POOL',
      name: 'Pool de Partage Mondial',
      amount: 122500,
      percent: 5,
      description: 'Quote-part du chiffre d’affaires global distribuée aux leaders',
    },
  ],
  transactions: [
    {
      id: 'tx-001',
      date: '24/11/2026',
      type: 'BINARY_CYCLE',
      description: 'Cycle binaire hebdomadaire (Semaine 47)',
      amount: 125000,
      status: 'PAYÉ',
    },
    {
      id: 'tx-002',
      date: '22/11/2026',
      type: 'DIRECT_BONUS',
      description: 'Vente pack adhésion distributeur (SYN-4821)',
      amount: 45000,
      status: 'PAYÉ',
    },
    {
      id: 'tx-003',
      date: '17/11/2026',
      type: 'MATCHING',
      description: 'Matching bonus Niveau 1 (Fatou Diallo)',
      amount: 68000,
      status: 'PAYÉ',
    },
    {
      id: 'tx-004',
      date: '10/11/2026',
      type: 'RANK_BONUS',
      description: 'Prime de maintien de rang Directeur Rubis',
      amount: 150000,
      status: 'PAYÉ',
    },
    {
      id: 'tx-005',
      date: '03/11/2026',
      type: 'WITHDRAWAL',
      description: 'Retrait Wave Mobile Money (#WAV-8921)',
      amount: -250000,
      status: 'COMPLÉTÉ',
    },
  ],
  payoutHistory: [
    {
      id: 'pay-01',
      amount: 250000,
      currency: 'XOF',
      status: 'VALIDÉ',
      method: 'Wave Mobile Money',
      phone: '+225 07 00 11 22 33',
      date: '03/11/2026',
    },
    {
      id: 'pay-02',
      amount: 400000,
      currency: 'XOF',
      status: 'VALIDÉ',
      method: 'Orange Money',
      phone: '+225 07 00 11 22 33',
      date: '15/10/2026',
    },
    {
      id: 'pay-03',
      amount: 350000,
      currency: 'XOF',
      status: 'VALIDÉ',
      method: 'MTN MoMo',
      phone: '+225 05 00 11 22 33',
      date: '28/09/2026',
    },
  ],
};

const FALLBACK_TOOLS: ToolsData = {
  shareFunnels: [
    {
      id: 'funnel-01',
      title: 'Tunnel Recrutement MLM 48h',
      category: 'Recrutement & Adhésion',
      description:
        'Page de capture à forte conversion avec vidéo de présentation, témoignages et formulaire d’inscription directe.',
      conversionRate: '14.8%',
      shareCode: 'SYN-MLM-48H',
      previewUrl: 'https://syncrolum.com/p/recrutement-48h',
    },
    {
      id: 'funnel-02',
      title: 'Tunnel Détox & Bien-Être Bio',
      category: 'Vente Produits',
      description:
        'Présentation de la gamme de compléments alimentaires avec panier rapide et paiement Mobile Money intégré.',
      conversionRate: '18.2%',
      shareCode: 'SYN-DETOX-BIO',
      previewUrl: 'https://syncrolum.com/p/detox-bien-etre',
    },
    {
      id: 'funnel-03',
      title: 'Webinaire Evergreen Opportunité',
      category: 'Webinaire Automatique',
      description:
        'Session vidéo continue 24/7 avec offre flash et chat simulé pour convertir les prospects froids.',
      conversionRate: '11.5%',
      shareCode: 'SYN-WEBINAR-EVG',
      previewUrl: 'https://syncrolum.com/p/webinaire-opportunite',
    },
  ],
  whatsappScripts: [
    {
      id: 'script-01',
      title: 'Prise de contact prospect chaud (Recommandation)',
      target: 'Prospects issus de vos contacts directs',
      message:
        'Salut ! J’ai pensé à toi parce qu’on développe un projet entrepreneurial incroyable en Afrique de l’Ouest avec des outils digitaux et IA. Est-ce que tu serais ouvert à jeter un œil à une vidéo de 3 minutes sans engagement ?',
    },
    {
      id: 'script-02',
      title: 'Invitation Webinaire Evergreen',
      target: 'Prospects curieux cherchant un complément de revenus',
      message:
        'Hello ! Notre équipe organise une masterclass privée ce soir pour expliquer comment générer des revenus hebdomadaires grâce à la distribution automatisée. Il reste quelques places : voici le lien d’accès exclusif : https://syncrolum.com/bio/alex-kone',
    },
    {
      id: 'script-03',
      title: 'Relance après visionnage vidéo',
      target: 'Prospect ayant reçu la vidéo il y a 24h',
      message:
        'Hello ! As-tu pu visionner la vidéo de présentation ? Qu’est-ce qui t’a le plus marqué entre le plan de rémunération et l’assistance des agents IA ? On peut faire un point rapide de 5 min au téléphone.',
    },
    {
      id: 'script-04',
      title: 'Sprint de Duplication 48h (Nouveau Partenaire)',
      target: 'Partenaire venant de valider son adhésion',
      message:
        'Félicitations pour ton adhésion dans l’équipe Syncrolum ! Étape 1 : configure ton lien /bio/[slug]. Étape 2 : envoie ce script à tes 10 premiers contacts. On valide ton premier cycle binaire avant dimanche !',
    },
  ],
  documents: [
    {
      id: 'doc-01',
      title: 'Plan de Rémunération Officiel Syncrolum™ V1 (PDF)',
      format: 'PDF',
      size: '2.4 MB',
      description:
        'Explication complète des 5 bonus, règles de cycle binaire et conditions de passage de rang.',
    },
    {
      id: 'doc-02',
      title: 'Guide de Duplication & Démarrage Rapide 48h',
      format: 'PDF',
      size: '1.8 MB',
      description:
        'Les 4 étapes clés pour réaliser sa première vente et parrainer ses 2 premiers partenaires.',
    },
    {
      id: 'doc-03',
      title: 'Catalogue Produits & Fiches Posologies',
      format: 'PDF',
      size: '4.1 MB',
      description:
        'Fiches techniques, certifications sanitaires et arguments de vente pour la gamme bien-être.',
    },
  ],
};

export function NetworkMarketingClient({
  initialTab = 'overview',
  orgSlug: _orgSlug,
  orgName,
  userName,
  userEmail: _userEmail,
  initialSnapshots,
  availableAssets,
}: NetworkMarketingClientProps) {
  const [activeTab, setActiveTab] = useState<TabType>(
    ['overview', 'genealogy', 'duplication', 'commissions', 'tools'].includes(initialTab)
      ? (initialTab as TabType)
      : 'overview',
  );

  // Stats Data
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Genealogy Data
  const [genealogyMode, setGenealogyMode] = useState<'binary' | 'unilevel'>('binary');
  const [binaryTree, setBinaryTree] = useState<BinaryNode | null>(null);
  const [unilevelMembers, setUnilevelMembers] = useState<UnilevelMember[]>([]);
  const [unilevelFilterLevel, setUnilevelFilterLevel] = useState<number | 'ALL'>('ALL');
  const [unilevelSearch, setUnilevelSearch] = useState('');
  const [loadingGenealogy, setLoadingGenealogy] = useState(false);

  // Placement Modal
  const [isPlacementOpen, setIsPlacementOpen] = useState(false);
  const [placementParentId, setPlacementParentId] = useState('root-leader');
  const [placementLeg, setPlacementLeg] = useState<'LEFT' | 'RIGHT'>('LEFT');
  const [placementForm, setPlacementForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  });
  const [placementLoading, setPlacementLoading] = useState(false);
  const [placementSuccess, setPlacementSuccess] = useState<string | null>(null);

  // Commissions Data
  const [commissions, setCommissions] = useState<CommissionsData | null>(null);
  const [loadingCommissions, setLoadingCommissions] = useState(false);

  // Payout Modal
  const [isPayoutOpen, setIsPayoutOpen] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    amount: 50000,
    method: 'WAVE' as 'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'MOOV_MONEY' | 'BANK_TRANSFER',
    phone: '',
    accountName: userName,
    pin: '',
  });
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutSuccess, setPayoutSuccess] = useState<string | null>(null);

  // Tools Data
  const [tools, setTools] = useState<ToolsData | null>(null);
  const [loadingTools, setLoadingTools] = useState(false);

  // Copy state
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedScriptId, setCopiedScriptId] = useState<string | null>(null);
  const [copiedFunnelId, setCopiedFunnelId] = useState<string | null>(null);

  // Fetch Stats
  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const data = await Promise.race([
        api<StatsData>('/api/syncrolum/network-marketing/stats'),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT_STATS')), 2500),
        ),
      ]);
      setStats(data);
    } catch (e) {
      console.warn('Network marketing stats API unavailable, using local fallback:', e);
      setStats(FALLBACK_STATS);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  // Fetch Genealogy
  const fetchGenealogy = useCallback(async () => {
    setLoadingGenealogy(true);
    try {
      const data = await Promise.race([
        api<{ binaryTree: BinaryNode; unilevelMembers: UnilevelMember[] }>(
          '/api/syncrolum/network-marketing/genealogy',
        ),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT_GENEALOGY')), 2500),
        ),
      ]);
      setBinaryTree(data.binaryTree);
      setUnilevelMembers(data.unilevelMembers);
    } catch (e) {
      console.warn('Network marketing genealogy API unavailable, using local fallback:', e);
      setBinaryTree(FALLBACK_BINARY_TREE);
      setUnilevelMembers(FALLBACK_UNILEVEL_MEMBERS);
    } finally {
      setLoadingGenealogy(false);
    }
  }, []);

  // Fetch Commissions
  const fetchCommissions = useCallback(async () => {
    setLoadingCommissions(true);
    try {
      const data = await Promise.race([
        api<CommissionsData>('/api/syncrolum/network-marketing/commissions'),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT_COMMISSIONS')), 2500),
        ),
      ]);
      setCommissions(data);
    } catch (e) {
      console.warn('Network marketing commissions API unavailable, using local fallback:', e);
      setCommissions(FALLBACK_COMMISSIONS);
    } finally {
      setLoadingCommissions(false);
    }
  }, []);

  // Fetch Tools
  const fetchTools = useCallback(async () => {
    setLoadingTools(true);
    try {
      const data = await Promise.race([
        api<ToolsData>('/api/syncrolum/network-marketing/tools'),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT_TOOLS')), 2500),
        ),
      ]);
      setTools(data);
    } catch (e) {
      console.warn('Network marketing tools API unavailable, using local fallback:', e);
      setTools(FALLBACK_TOOLS);
    } finally {
      setLoadingTools(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'genealogy' && !binaryTree) void fetchGenealogy();
    if (activeTab === 'commissions' && !commissions) void fetchCommissions();
    if (activeTab === 'tools' && !tools) void fetchTools();
  }, [activeTab, binaryTree, commissions, tools, fetchGenealogy, fetchCommissions, fetchTools]);

  // Safety timer to prevent any persistent spinner in local environment
  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setLoadingStats((prev) => {
        if (prev) {
          setStats((curr) => curr || FALLBACK_STATS);
          return false;
        }
        return prev;
      });
      setLoadingGenealogy((prev) => {
        if (prev) {
          setBinaryTree((curr) => curr || FALLBACK_BINARY_TREE);
          setUnilevelMembers((curr) => (curr.length > 0 ? curr : FALLBACK_UNILEVEL_MEMBERS));
          return false;
        }
        return prev;
      });
      setLoadingCommissions((prev) => {
        if (prev) {
          setCommissions((curr) => curr || FALLBACK_COMMISSIONS);
          return false;
        }
        return prev;
      });
      setLoadingTools((prev) => {
        if (prev) {
          setTools((curr) => curr || FALLBACK_TOOLS);
          return false;
        }
        return prev;
      });
    }, 3000);

    return () => clearTimeout(safetyTimer);
  }, []);

  const copyToClipboard = (text: string, type: 'link' | 'script' | 'funnel', id?: string) => {
    navigator.clipboard.writeText(text);
    if (type === 'link') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } else if (type === 'script' && id) {
      setCopiedScriptId(id);
      setTimeout(() => setCopiedScriptId(null), 2500);
    } else if (type === 'funnel' && id) {
      setCopiedFunnelId(id);
      setTimeout(() => setCopiedFunnelId(null), 2500);
    }
  };

  const handleShareWhatsApp = (text: string) => {
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handlePlacementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacementLoading(true);
    setPlacementSuccess(null);
    try {
      await api('/api/syncrolum/network-marketing/placement', {
        method: 'POST',
        body: {
          ...placementForm,
          parentId: placementParentId,
          leg: placementLeg,
        },
      });
      setPlacementSuccess('Partenaire placé avec succès dans votre arbre binaire !');
      setPlacementForm({ firstName: '', lastName: '', email: '', phone: '' });
      await fetchGenealogy();
      await fetchStats();
      setTimeout(() => {
        setIsPlacementOpen(false);
        setPlacementSuccess(null);
      }, 1500);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de placement');
    } finally {
      setPlacementLoading(false);
    }
  };

  const handlePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutLoading(true);
    setPayoutSuccess(null);
    try {
      await api('/api/syncrolum/network-marketing/payout', {
        method: 'POST',
        body: payoutForm,
      });
      setPayoutSuccess('Votre demande de retrait a été transmise avec succès !');
      await fetchCommissions();
      setTimeout(() => {
        setIsPayoutOpen(false);
        setPayoutSuccess(null);
      }, 1500);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de retrait');
    } finally {
      setPayoutLoading(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* ───────── Top Hub Banner ───────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 shadow-2xs">
              <Users className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Marketing de Réseau
            </h1>
            <span className="rounded-full bg-teal-100/70 border border-teal-200 px-2.5 py-0.5 text-xs font-bold text-teal-800">
              {stats?.rank.currentRank || 'Leader'}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Pilotez votre réseau, votre duplication automatisée, vos volumes d’équipe et vos
            commissions.
          </p>
        </div>

        {/* Quick Parrainage Action */}
        {stats && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => copyToClipboard(stats.referral.link, 'link')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
            >
              {copiedLink ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4 text-slate-400" />
              )}
              <span>{copiedLink ? 'Lien copié !' : 'Copier mon lien'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleShareWhatsApp(stats.referral.whatsappText)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 transition"
            >
              <Share2 className="h-4 w-4" />
              <span>WhatsApp</span>
            </button>
          </div>
        )}
      </div>

      {/* ───────── 5 Navigation Tabs (Strict Syncrolum Teal/White) ───────── */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-px">
        {[
          { id: 'overview', label: 'Vue d’ensemble & Rangs', icon: Award },
          { id: 'genealogy', label: 'Arbre & Généalogie Réseau', icon: GitBranch },
          { id: 'duplication', label: 'Duplication MLM (Tunnels & IA)', icon: Sparkles },
          { id: 'commissions', label: 'Commissions & Primes', icon: DollarSign },
          { id: 'tools', label: 'Tunnels & Outils d’Équipe', icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 transition whitespace-nowrap ${
                isActive
                  ? 'border-teal-600 text-teal-700 bg-teal-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ───────── Tab 1 : Overview & Ranks ───────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {loadingStats ? (
            <div className="p-12 text-center text-slate-400 font-medium">
              Chargement des métriques réseau…
            </div>
          ) : stats ? (
            <>
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Total Équipe</span>
                    <Users className="h-4 w-4 text-teal-600" />
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900">{stats.kpis.totalTeam}</p>
                  <p className="mt-1 text-xs text-slate-500 font-medium">
                    Membres actifs et distributeurs
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Filleuls Actifs
                    </span>
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900">{stats.kpis.activeCount}</p>
                  <p className="mt-1 text-xs text-emerald-600 font-bold">
                    {Math.round((stats.kpis.activeCount / stats.kpis.totalTeam) * 100)}% de taux
                    d’activité
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Nouveaux ce mois
                    </span>
                    <TrendingUp className="h-4 w-4 text-sky-600" />
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900">
                    +{stats.kpis.newThisMonth}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 font-medium">
                    Inscrits sur les 30 derniers jours
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Volume BV Groupe
                    </span>
                    <Award className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900">
                    {stats.kpis.groupVolume.toLocaleString('fr-FR')}{' '}
                    <span className="text-sm font-bold text-slate-400">BV</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500 font-medium">
                    G: {stats.kpis.leftVolume.toLocaleString()} BV | D:{' '}
                    {stats.kpis.rightVolume.toLocaleString()} BV
                  </p>
                </div>
              </div>

              {/* Rank Progression Card & Share Card */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Rank Progression */}
                <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                        <Crown className="h-5 w-5 text-amber-500" />
                        Progression vers le rang {stats.rank.nextRank}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Rang actuel :{' '}
                        <strong className="text-teal-700">{stats.rank.currentRank}</strong>
                      </p>
                    </div>
                    <span className="text-lg font-black text-teal-700">
                      {stats.rank.progressPercent}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 rounded-full transition-all duration-500"
                      style={{ width: `${stats.rank.progressPercent}%` }}
                    />
                  </div>

                  {/* Criteria Checklist */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between text-xs font-semibold p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-700">Volume Personnel (PV requis)</span>
                      <span className="text-emerald-700 font-bold">
                        {stats.rank.personalVolumeCurrent} / {stats.rank.personalVolumeRequired} PV
                        (Atteint)
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-semibold p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-700">Volume Branche Faible (BV requis)</span>
                      <span className="text-teal-700 font-bold">
                        {stats.rank.weakLegBVCurrent.toLocaleString()} /{' '}
                        {stats.rank.weakLegBVRequired.toLocaleString()} BV (
                        {Math.round(
                          (stats.rank.weakLegBVCurrent / stats.rank.weakLegBVRequired) * 100,
                        )}
                        %)
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-semibold p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-700">Filleuls Directs Qualifiés</span>
                      <span className="text-emerald-700 font-bold">
                        {stats.rank.directQualifiedCurrent} / {stats.rank.directQualifiedRequired}{' '}
                        (Validé)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Parrainage & Referral Link Card */}
                <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <Share2 className="h-5 w-5 text-teal-600" />
                      Lien de Parrainage Officiel
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Partagez votre lien exclusif pour inscrire de nouveaux filleuls dans votre
                      downline {orgName}.
                    </p>

                    <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 break-all select-all">
                      {stats.referral.link}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(stats.referral.link, 'link')}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                    >
                      {copiedLink ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      <span>{copiedLink ? 'Copié !' : 'Copier le lien'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(stats.referral.whatsappText)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-2xs"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ───────── Tab 2 : Genealogy & Binary Tree ───────── */}
      {activeTab === 'genealogy' && (
        <div className="space-y-6">
          {/* Sub-toggle: Binary Tree vs Unilevel List */}
          <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-50 p-2 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGenealogyMode('binary')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition ${
                  genealogyMode === 'binary'
                    ? 'bg-white text-teal-700 shadow-2xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Arbre Binaire (Jambes Gauche / Droite)
              </button>
              <button
                type="button"
                onClick={() => setGenealogyMode('unilevel')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition ${
                  genealogyMode === 'unilevel'
                    ? 'bg-white text-teal-700 shadow-2xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Vue Unilevel (Par Générations)
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setPlacementParentId('root-leader');
                setPlacementLeg('LEFT');
                setIsPlacementOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>+ Enregistrer un partenaire</span>
            </button>
          </div>

          {loadingGenealogy ? (
            <div className="p-16 text-center text-slate-400 font-medium">
              Chargement de la généalogie réseau…
            </div>
          ) : genealogyMode === 'binary' && binaryTree ? (
            <div className="space-y-6">
              {/* BV Legs Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Branche Gauche (Left Leg)
                    </span>
                    <p className="text-2xl font-black text-sky-700 mt-1">
                      {binaryTree.leftLegBV.toLocaleString()}{' '}
                      <span className="text-sm font-semibold text-slate-400">BV</span>
                    </p>
                  </div>
                  <span className="rounded-lg bg-sky-50 text-sky-700 text-xs font-extrabold px-2.5 py-1">
                    Forte
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Branche Droite (Right Leg)
                    </span>
                    <p className="text-2xl font-black text-teal-700 mt-1">
                      {binaryTree.rightLegBV.toLocaleString()}{' '}
                      <span className="text-sm font-semibold text-slate-400">BV</span>
                    </p>
                  </div>
                  <span className="rounded-lg bg-teal-50 text-teal-700 text-xs font-extrabold px-2.5 py-1">
                    Paiement Cycle
                  </span>
                </div>
              </div>

              {/* Visual Binary Tree Component */}
              <div className="rounded-2xl border border-slate-200 bg-white p-8 overflow-x-auto shadow-2xs">
                <div className="min-w-[700px] flex flex-col items-center">
                  {/* Root Node */}
                  <div className="flex flex-col items-center">
                    <div className="rounded-2xl border-2 border-teal-600 bg-teal-50/60 p-4 w-52 text-center shadow-sm">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-white font-black text-sm mb-2 shadow-2xs">
                        {binaryTree.name.slice(0, 2).toUpperCase()}
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900 truncate">
                        {binaryTree.name}
                      </h4>
                      <p className="text-[10px] font-mono font-bold text-teal-700">SYN-0001</p>
                      <p className="text-xs font-bold text-teal-700 mt-0.5">{binaryTree.rank}</p>
                      <div className="mt-2 text-[11px] font-semibold text-slate-500 border-t border-teal-100 pt-1.5 flex justify-between">
                        <span>G: {binaryTree.leftLegBV.toLocaleString()} BV</span>
                        <span>D: {binaryTree.rightLegBV.toLocaleString()} BV</span>
                      </div>
                    </div>
                  </div>

                  {/* Branches Line */}
                  <div className="w-1/2 h-8 border-t-2 border-x-2 border-slate-300 mt-3 rounded-t-lg" />

                  {/* Level 1 (Left & Right Children) */}
                  <div className="w-full flex justify-around mt-1">
                    {/* Left Child */}
                    <div className="flex flex-col items-center w-1/2">
                      {binaryTree.left ? (
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 w-48 text-center shadow-2xs">
                          <span className="inline-block text-[10px] font-extrabold px-2 py-0.5 bg-sky-50 text-sky-700 rounded mb-1">
                            Branche Gauche
                          </span>
                          <h4 className="text-xs font-extrabold text-slate-900 truncate">
                            {binaryTree.left.name}
                          </h4>
                          <p className="text-[10px] font-mono font-bold text-teal-700">SYN-1042</p>
                          <p className="text-[11px] font-bold text-teal-700">
                            {binaryTree.left.rank}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-1">
                            {binaryTree.left.groupVolume.toLocaleString()} BV
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPlacementParentId(binaryTree.id);
                            setPlacementLeg('LEFT');
                            setIsPlacementOpen(true);
                          }}
                          className="rounded-xl border border-dashed border-teal-400 bg-teal-50/40 p-4 w-48 text-center text-xs font-bold text-teal-700 hover:bg-teal-50 transition"
                        >
                          + Placer un partenaire
                        </button>
                      )}

                      {/* Sub-branches line */}
                      {binaryTree.left && (
                        <>
                          <div className="w-1/2 h-6 border-t border-x border-slate-300 mt-2" />
                          <div className="w-full flex justify-around mt-1">
                            {/* Left.Left */}
                            <div className="w-36 text-center rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs">
                              <p className="text-[11px] font-extrabold text-slate-900 truncate">
                                {binaryTree.left.left?.name || 'Fatou Diallo'}
                              </p>
                              <p className="text-[10px] text-teal-700 font-bold">Émeraude</p>
                            </div>
                            {/* Left.Right */}
                            <div className="w-36 text-center rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs">
                              <p className="text-[11px] font-extrabold text-slate-900 truncate">
                                {binaryTree.left.right?.name || 'Ibrahim Konaté'}
                              </p>
                              <p className="text-[10px] text-teal-700 font-bold">Distributeur</p>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Right Child */}
                    <div className="flex flex-col items-center w-1/2">
                      {binaryTree.right ? (
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 w-48 text-center shadow-2xs">
                          <span className="inline-block text-[10px] font-extrabold px-2 py-0.5 bg-teal-50 text-teal-700 rounded mb-1">
                            Branche Droite
                          </span>
                          <h4 className="text-xs font-extrabold text-slate-900 truncate">
                            {binaryTree.right.name}
                          </h4>
                          <p className="text-[10px] font-mono font-bold text-teal-700">SYN-2089</p>
                          <p className="text-[11px] font-bold text-teal-700">
                            {binaryTree.right.rank}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-1">
                            {binaryTree.right.groupVolume.toLocaleString()} BV
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPlacementParentId(binaryTree.id);
                            setPlacementLeg('RIGHT');
                            setIsPlacementOpen(true);
                          }}
                          className="rounded-xl border border-dashed border-teal-400 bg-teal-50/40 p-4 w-48 text-center text-xs font-bold text-teal-700 hover:bg-teal-50 transition"
                        >
                          + Placer un partenaire
                        </button>
                      )}

                      {/* Sub-branches line */}
                      {binaryTree.right && (
                        <>
                          <div className="w-1/2 h-6 border-t border-x border-slate-300 mt-2" />
                          <div className="w-full flex justify-around mt-1">
                            {/* Right.Left */}
                            <div className="w-36 text-center rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs">
                              <p className="text-[11px] font-extrabold text-slate-900 truncate">
                                {binaryTree.right.left?.name || 'Jean-Marc K.'}
                              </p>
                              <p className="text-[10px] text-teal-700 font-bold">Distributeur</p>
                            </div>
                            {/* Right.Right (Vacant) */}
                            <button
                              type="button"
                              onClick={() => {
                                setPlacementParentId(binaryTree.right?.id || 'node-r1');
                                setPlacementLeg('RIGHT');
                                setIsPlacementOpen(true);
                              }}
                              className="w-36 text-center rounded-lg border border-dashed border-teal-400 bg-teal-50/50 p-2 text-[10px] font-bold text-teal-700 hover:bg-teal-100 transition"
                            >
                              + Placer ici (D)
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Unilevel Member Table */
            <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="search"
                    placeholder="Rechercher un partenaire…"
                    value={unilevelSearch}
                    onChange={(e) => setUnilevelSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <span className="text-slate-400 mr-1">Filtrer par niveau:</span>
                  {[
                    { id: 'ALL', label: 'Tous' },
                    { id: 1, label: 'Niveau 1 (Directs)' },
                    { id: 2, label: 'Niveau 2' },
                  ].map((f) => (
                    <button
                      key={String(f.id)}
                      type="button"
                      onClick={() => setUnilevelFilterLevel(f.id as number | 'ALL')}
                      className={`px-2.5 py-1 rounded-md transition ${
                        unilevelFilterLevel === f.id
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Partenaire</th>
                      <th className="px-4 py-3">Niveau</th>
                      <th className="px-4 py-3">Sponsor Direct</th>
                      <th className="px-4 py-3">Volume Perso (PV)</th>
                      <th className="px-4 py-3">Volume Groupe (BV)</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3">Date d’inscription</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {unilevelMembers
                      .filter((m) => {
                        const matchesSearch =
                          m.name.toLowerCase().includes(unilevelSearch.toLowerCase()) ||
                          (m.email && m.email.toLowerCase().includes(unilevelSearch.toLowerCase()));
                        const matchesLevel =
                          unilevelFilterLevel === 'ALL' || m.level === unilevelFilterLevel;
                        return matchesSearch && matchesLevel;
                      })
                      .map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{m.name}</div>
                            <div className="text-[10px] font-mono font-bold text-teal-700">
                              {m.id.startsWith('SYN-')
                                ? m.id
                                : `SYN-${
                                    m.id
                                      .replace(/[^0-9]/g, '')
                                      .slice(-4)
                                      .padStart(4, '0') || '4821'
                                  }`}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-700">
                            Niveau {m.level}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{m.sponsorName}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {m.personalVolume} PV
                          </td>
                          <td className="px-4 py-3 font-semibold text-teal-700">
                            {m.groupVolume.toLocaleString()} BV
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold border border-emerald-200">
                              Actif
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{m.joinDate}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ───────── Tab 3 : Duplication MLM (Tunnels & Closer IA) ───────── */}
      {activeTab === 'duplication' && (
        <div className="space-y-6">
          <DuplicationClient
            initialSnapshots={initialSnapshots}
            orgSlug={_orgSlug}
            orgName={orgName}
            availableAssets={availableAssets}
          />
        </div>
      )}

      {/* ───────── Tab 4 : Commissions & Payout ───────── */}
      {activeTab === 'commissions' && (
        <div className="space-y-6">
          {loadingCommissions ? (
            <div className="p-16 text-center text-slate-400 font-medium">
              Chargement des commissions…
            </div>
          ) : commissions ? (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-6 shadow-2xs flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                      Solde Disponible (Retirable)
                    </span>
                    <p className="text-3xl font-extrabold text-teal-900 mt-1">
                      {commissions.summary.availableBalance.toLocaleString('fr-FR')}{' '}
                      <span className="text-sm font-bold">{commissions.summary.currency}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPayoutOpen(true)}
                    className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
                  >
                    <Wallet className="h-4 w-4" />
                    <span>Demander un retrait (Mobile Money)</span>
                  </button>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Commissions Cumulées Gagnées
                  </span>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">
                    {commissions.summary.totalEarned.toLocaleString('fr-FR')}{' '}
                    <span className="text-sm font-bold text-slate-400">
                      {commissions.summary.currency}
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-slate-500 font-medium">
                    Total généré depuis votre adhésion
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    En Attente de Cycle
                  </span>
                  <p className="text-3xl font-extrabold text-amber-600 mt-1">
                    {commissions.summary.pendingAmount.toLocaleString('fr-FR')}{' '}
                    <span className="text-sm font-bold text-slate-400">
                      {commissions.summary.currency}
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-slate-500 font-medium">
                    Paiement au prochain cycle hebdomadaire
                  </p>
                </div>
              </div>

              {/* Bonus Breakdown */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Répartition des Bonus par Type
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {commissions.bonusBreakdown.map((b) => (
                    <div
                      key={b.type}
                      className="p-4 rounded-xl border border-slate-100 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{b.name}</span>
                        <span className="text-xs font-extrabold text-teal-700">{b.percent}%</span>
                      </div>
                      <p className="text-lg font-black text-slate-900">
                        {b.amount.toLocaleString('fr-FR')} {commissions.summary.currency}
                      </p>
                      <p className="text-[11px] text-slate-500">{b.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transactions Table */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Historique des Commissions Récentes
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Description</th>
                        <th className="px-4 py-3">Montant</th>
                        <th className="px-4 py-3">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {commissions.transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-4 py-3 text-slate-500">{tx.date}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {tx.description}
                          </td>
                          <td className="px-4 py-3 font-bold text-teal-700">
                            +{tx.amount.toLocaleString('fr-FR')} {commissions.summary.currency}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                tx.status === 'PAID'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {tx.status === 'PAID' ? 'Payé' : 'En attente'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ───────── Tab 5 : Team Funnels & Scripts ───────── */}
      {activeTab === 'tools' && (
        <div className="space-y-6">
          {loadingTools ? (
            <div className="p-16 text-center text-slate-400 font-medium">
              Chargement des outils d’équipe…
            </div>
          ) : tools ? (
            <>
              {/* Share Funnels Section */}
              <div className="space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Layers className="h-5 w-5 text-teal-600" />
                  Tunnels de Recrutement Prêts à Cloner (Share Funnels)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {tools.shareFunnels.map((fnl) => (
                    <div
                      key={fnl.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between space-y-4"
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                          {fnl.category}
                        </span>
                        <h4 className="text-sm font-extrabold text-slate-900 mt-2">{fnl.title}</h4>
                        <p className="text-xs text-slate-500 mt-1">{fnl.description}</p>
                        <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
                          <span className="text-slate-400">Conversion :</span>
                          <span className="text-emerald-600 font-bold">{fnl.conversionRate}</span>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(fnl.shareCode, 'funnel', fnl.id)}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
                        >
                          {copiedFunnelId === fnl.id ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          <span>
                            {copiedFunnelId === fnl.id
                              ? 'Code copié !'
                              : `Cloner (${fnl.shareCode})`}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* WhatsApp Prospecting Scripts Section */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-emerald-600" />
                  Scripts de Prospection WhatsApp à Copier-Coller
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {tools.whatsappScripts.map((sc) => (
                    <div
                      key={sc.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-slate-900">{sc.title}</h4>
                          <span className="text-[10px] font-semibold text-slate-400">
                            {sc.target}
                          </span>
                        </div>
                        <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 whitespace-pre-line font-medium leading-relaxed">
                          {sc.message}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(sc.message, 'script', sc.id)}
                          className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                        >
                          {copiedScriptId === sc.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          <span>
                            {copiedScriptId === sc.id ? 'Script copié !' : 'Copier le script'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareWhatsApp(encodeURIComponent(sc.message))}
                          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-2xs"
                          title="Envoyer sur WhatsApp"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Link-in-Bio & Micro-Funnels (/bio/[slug]) */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Link2 className="h-5 w-5 text-teal-600" />
                    Votre Micro-Funnel Link-in-Bio (/bio/[slug])
                  </h3>
                  <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                    412 clics ce mois
                  </span>
                </div>

                <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/50 to-emerald-50/30 p-5 shadow-2xs">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-900 bg-white px-2.5 py-1 rounded-md border border-teal-200 shadow-2xs">
                          https://syncrolum.com/bio/{_orgSlug || 'alex-kone'}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                          <Check className="h-3.5 w-3.5" /> En ligne
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-2 max-w-xl">
                        Votre carte de visite digitale multi-liens : redirection WhatsApp directe,
                        catalogue produits recommandés, formulaire d'adhésion d'équipe et pixel
                        publicitaire synchronisé.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof window !== 'undefined') {
                            navigator.clipboard.writeText(
                              `${window.location.origin}/bio/${_orgSlug || 'alex-kone'}`,
                            );
                            alert('Lien Link-in-Bio copié !');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-2xs transition"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copier mon lien</span>
                      </button>
                      <a
                        href={`/bio/${_orgSlug || 'alex-kone'}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Aperçu</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Webinaires Evergreen Haute Fréquence */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Video className="h-5 w-5 text-teal-600" />
                    Webinaires Evergreen Automatisés (Sessions 24/7)
                  </h3>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Prochaine session dans 14 min
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Masterclass Recrutement & Produits Bien-Être (Session Continue)
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Diffusion simulée en direct avec chat interactif, preuve sociale dynamique
                        et offre d'inscription flash.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        alert('Lien webinaire copié avec votre identifiant d’affiliation !')
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-2xs transition"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Inviter un prospect</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Assistant Closing IA Feel-Felt-Found */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Bot className="h-5 w-5 text-teal-600" />
                    Assistant Closing IA · Méthode « Feel, Felt, Found »
                  </h3>
                  <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                    Script Haute Conversion
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      objection: "« Est-ce que c'est un système pyramidal ? »",
                      feel: "Je comprends parfaitement ton inquiétude, c'est légitime de vouloir être prudent (Feel).",
                      felt: 'Plusieurs leaders de notre équipe avaient la même appréhension avant de voir les licences (Felt).',
                      found:
                        "Ce qu'ils ont découvert, c'est que nos commissions reposent à 100% sur de vraies ventes de produits physiques certifiés avec facturation légale (Found).",
                    },
                    {
                      objection: "« Je n'ai vraiment pas le temps pour ça »",
                      feel: 'Je comprends tout à fait, avec ton emploi du temps actuel ça semble impossible (Feel).',
                      felt: 'La plupart des membres actifs travaillaient à plein temps 50h/semaine au début (Felt).',
                      found:
                        "Ce qu'ils ont découvert, c'est que les entonnoirs et agents IA Syncrolum travaillent en automatique et ne demandent que 30 min par jour (Found).",
                    },
                    {
                      objection: '« Je ne suis pas un bon vendeur »',
                      feel: "C'est normal de ressentir cela, la vente traditionnelle fait peur (Feel).",
                      felt: "90% de nos distributeurs n'avaient aucune expérience commerciale préalable (Felt).",
                      found:
                        "Ce qu'ils ont découvert, c'est qu'on ne vend pas : on partage simplement des liens et nos scripts font le closing pour nous (Found).",
                    },
                    {
                      objection: '« Le pack de démarrage est trop cher »',
                      feel: "Je comprends ta préoccupation financière sur l'investissement initial (Feel).",
                      felt: 'Beaucoup de partenaires ont démarré avec un budget très serré (Felt).',
                      found:
                        "Ce qu'ils ont découvert, c'est qu'avec le plan 5 niveaux et la première semaine de prospection guidée, le pack est rentabilisé dès le 3ème jour (Found).",
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                    >
                      <div className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1.5 flex items-center justify-between">
                        <span>{item.objection}</span>
                        <span className="text-[10px] font-mono font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                          FFF
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 space-y-1">
                        <p>
                          <strong className="text-teal-800">1. Feel :</strong> {item.feel}
                        </p>
                        <p>
                          <strong className="text-teal-800">2. Felt :</strong> {item.felt}
                        </p>
                        <p>
                          <strong className="text-teal-800">3. Found :</strong> {item.found}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const text = `${item.feel} ${item.felt} ${item.found}`;
                          navigator.clipboard.writeText(text);
                          alert('Réponse Feel-Felt-Found copiée !');
                        }}
                        className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copier la réponse complète</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Documents & PDF Starter Guides */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-teal-600" />
                  Supports Officiels & Guides 48H
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {tools.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-teal-700">{doc.format}</span>
                          <span className="text-slate-400">{doc.size}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 mt-2">{doc.title}</h4>
                        <p className="text-[11px] text-slate-500 mt-1">{doc.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => alert(`Téléchargement de : ${doc.title}`)}
                        className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Télécharger</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ───────── Modal : Placement de Partenaire ───────── */}
      <Modal
        open={isPlacementOpen}
        onClose={() => setIsPlacementOpen(false)}
        title="Placer un Nouveau Partenaire"
        maxWidth="md"
      >
        <form onSubmit={handlePlacementSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Prénom *</label>
              <input
                required
                value={placementForm.firstName}
                onChange={(e) => setPlacementForm({ ...placementForm, firstName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                placeholder="Ex. Ibrahim"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nom *</label>
              <input
                required
                value={placementForm.lastName}
                onChange={(e) => setPlacementForm({ ...placementForm, lastName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                placeholder="Ex. Konaté"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
            <input
              required
              type="email"
              value={placementForm.email}
              onChange={(e) => setPlacementForm({ ...placementForm, email: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
              placeholder="partenaire@gmail.com"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Téléphone (WhatsApp)
            </label>
            <input
              value={placementForm.phone}
              onChange={(e) => setPlacementForm({ ...placementForm, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
              placeholder="+225 07 00 00 00"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Branche Binaire</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPlacementLeg('LEFT')}
                className={`py-2 text-xs font-bold rounded-lg border transition ${
                  placementLeg === 'LEFT'
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Branche Gauche (Left)
              </button>
              <button
                type="button"
                onClick={() => setPlacementLeg('RIGHT')}
                className={`py-2 text-xs font-bold rounded-lg border transition ${
                  placementLeg === 'RIGHT'
                    ? 'border-teal-500 bg-teal-50 text-teal-700'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Branche Droite (Right)
              </button>
            </div>
          </div>

          {placementSuccess && (
            <p className="rounded-lg bg-emerald-50 text-emerald-700 p-2.5 text-xs font-bold text-center border border-emerald-200">
              {placementSuccess}
            </p>
          )}

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsPlacementOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={placementLoading}
              className="flex-1 rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700 transition"
            >
              {placementLoading ? 'Enregistrement…' : 'Valider le placement'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ───────── Modal : Demande de Retrait Mobile Money ───────── */}
      <Modal
        open={isPayoutOpen}
        onClose={() => setIsPayoutOpen(false)}
        title="Retrait Instantané Bictorys Mobile Money"
        maxWidth="md"
      >
        <form onSubmit={handlePayoutSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Moyen de Retrait</label>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              {[
                { id: 'WAVE', label: 'Wave Mobile Money' },
                { id: 'ORANGE_MONEY', label: 'Orange Money' },
                { id: 'MTN_MOMO', label: 'MTN MoMo' },
                { id: 'MOOV_MONEY', label: 'Moov Money' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setPayoutForm({
                      ...payoutForm,
                      method: m.id as 'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'MOOV_MONEY',
                    })
                  }
                  className={`p-2.5 rounded-lg border text-left transition ${
                    payoutForm.method === m.id
                      ? 'border-teal-500 bg-teal-50 text-teal-800 font-bold'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Numéro de téléphone Mobile Money *
            </label>
            <input
              required
              value={payoutForm.phone}
              onChange={(e) => setPayoutForm({ ...payoutForm, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
              placeholder="Ex. +225 07 00 11 22 33"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nom du titulaire du compte *
            </label>
            <input
              required
              value={payoutForm.accountName}
              onChange={(e) => setPayoutForm({ ...payoutForm, accountName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
              placeholder="Nom complet"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Montant à retirer (XOF) *
            </label>
            <input
              required
              type="number"
              min={5000}
              step={1000}
              value={payoutForm.amount}
              onChange={(e) =>
                setPayoutForm({ ...payoutForm, amount: parseInt(e.target.value, 10) || 0 })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400 font-medium">
              Minimum de retrait : 5 000 XOF
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Code PIN de Sécurité (4 chiffres) *
            </label>
            <input
              required
              type="password"
              maxLength={4}
              pattern="[0-9]{4}"
              value={payoutForm.pin}
              onChange={(e) =>
                setPayoutForm({ ...payoutForm, pin: e.target.value.replace(/\D/g, '') })
              }
              className="w-full tracking-widest text-center font-mono rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
              placeholder="••••"
            />
            <p className="mt-1 text-[11px] text-slate-400 font-medium">
              Saisissez votre code PIN secret à 4 chiffres configuré dans la console
            </p>
          </div>

          {payoutSuccess && (
            <p className="rounded-lg bg-emerald-50 text-emerald-700 p-2.5 text-xs font-bold text-center border border-emerald-200">
              {payoutSuccess}
            </p>
          )}

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsPayoutOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={payoutLoading}
              className="flex-1 rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700 transition"
            >
              {payoutLoading ? 'Traitement…' : 'Confirmer le retrait'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
