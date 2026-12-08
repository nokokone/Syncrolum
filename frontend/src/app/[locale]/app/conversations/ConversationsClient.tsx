/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Mail,
  Smartphone,
  StickyNote,
  Send,
  Search,
  Plus,
  Star,
  CheckCircle2,
  AlertCircle,
  Clock,
  Phone,
  Trash2,
  Archive,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Paperclip,
  Smile,
  CreditCard,
  Link as LinkIcon,
  Sparkles,
  BarChart3,
  ListFilter,
  Check,
  X,
  FileText,
  FolderPlus,
  Play,
  RotateCcw,
  CheckCheck,
  PanelRightClose,
  PanelRightOpen,
  Calendar,
  DollarSign,
  UserCheck,
  Copy,
  Folder,
} from 'lucide-react';

// Types
interface Contact {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  stage?: string;
  tags?: string[];
  dndSettingsJson?: any;
  deals?: any[];
  appointments?: any[];
  tasks?: any[];
  companyRel?: any;
  automationEnrollments?: any[];
}

interface AssignedUser {
  id: string;
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
}

interface Thread {
  id: string;
  contactId: string;
  contact: Contact;
  assignedToId?: string | null;
  assignedTo?: AssignedUser | null;
  status: 'OPEN' | 'CLOSED' | 'ARCHIVED';
  isStarred: boolean;
  unreadCount: number;
  lastMessageAt?: string | null;
  lastMessagePreview?: string | null;
  lastChannel: 'SMS' | 'WHATSAPP' | 'EMAIL' | 'INTERNAL';
  createdAt: string;
  updatedAt: string;
}

interface Message {
  id: string;
  channel: 'SMS' | 'WHATSAPP' | 'EMAIL' | 'INTERNAL';
  direction: 'INBOUND' | 'OUTBOUND' | 'INTERNAL';
  fromAddress?: string | null;
  toAddress?: string | null;
  subject?: string | null;
  body: string;
  attachmentsJson?: any;
  status: 'SENT' | 'DELIVERED' | 'FAILED' | 'SCHEDULED' | 'RECEIVED';
  scheduledAt?: string | null;
  sentBy?: AssignedUser | null;
  createdAt: string;
}

interface ManualAction {
  id: string;
  contactId: string;
  contact: Contact;
  type: 'CALL' | 'SMS' | 'WHATSAPP' | 'EMAIL';
  title: string;
  notes?: string | null;
  status: 'PENDING' | 'COMPLETED' | 'SKIPPED';
  assignedTo?: AssignedUser | null;
  dueAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

interface Snippet {
  id: string;
  name: string;
  body: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'ALL';
  folderId?: string | null;
  folder?: { id: string; name: string } | null;
  updatedAt: string;
}

interface SnippetFolder {
  id: string;
  name: string;
  _count?: { snippets: number };
}

interface TriggerLink {
  id: string;
  name: string;
  slug: string;
  destinationUrl: string;
  description?: string | null;
  isActive: boolean;
  totalClicks: number;
  uniqueClicks: number;
  createdAt: string;
  _count?: { clicks: number };
}

interface AnalyticsTimelineItem {
  date: string;
  total: number;
  byLink: Record<string, number>;
}

export function ConversationsClient() {
  // Top navigation tabs
  const [activeTab, setActiveTab] = useState<
    'conversations' | 'manual-actions' | 'snippets' | 'trigger-links' | 'trigger-analytics'
  >('conversations');

  // Conversations Inbox state
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadCounts, setThreadCounts] = useState({ unread: 0, starred: 0, all: 0 });
  const [inboxTab, setInboxTab] = useState<'unread' | 'recents' | 'starred' | 'all'>('recents');
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest'>('latest');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [activeThread, setActiveThread] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [isThreadsLoading, setIsThreadsLoading] = useState(false);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);

  // Composer state
  const [composerChannel, setComposerChannel] = useState<'SMS' | 'WHATSAPP' | 'EMAIL' | 'INTERNAL'>(
    'SMS',
  );
  const [composerBody, setComposerBody] = useState('');
  const [composerSubject, setComposerSubject] = useState('');
  const [composerFrom, setComposerFrom] = useState('');
  const [composerTo, setComposerTo] = useState('');
  const [composerCc, setComposerCc] = useState('');
  const [composerBcc, setComposerBcc] = useState('');
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [showSchedulePopover, setShowSchedulePopover] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Dropdowns in composer
  const [showSnippetMenu, setShowSnippetMenu] = useState(false);
  const [showTriggerLinkMenu, setShowTriggerLinkMenu] = useState(false);
  const [showCustomValuesMenu, setShowCustomValuesMenu] = useState(false);
  const [showPaymentLinkModal, setShowPaymentLinkModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('5000');
  const [paymentCurrency, setPaymentCurrency] = useState('XOF');

  // New message modal
  const [showNewMessageModal, setShowNewMessageModal] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [contactSearchResults, setContactSearchResults] = useState<Contact[]>([]);
  const [isSearchingContacts, setIsSearchingContacts] = useState(false);

  // Right sidebar tab & tag editing
  const [rightPanelSubTab, setRightPanelSubTab] = useState<
    'details' | 'appointments' | 'deals' | 'tasks'
  >('details');
  const [newTagInput, setNewTagInput] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  // Manual actions state
  const [manualActions, setManualActions] = useState<ManualAction[]>([]);
  const [manualCounts, setManualCounts] = useState({
    pending: 0,
    completed: 0,
    skipped: 0,
    total: 0,
  });
  const [manualFilterType, setManualFilterType] = useState('ALL');
  const [manualFilterStatus, setManualFilterStatus] = useState('PENDING');
  const [isManualLoading, setIsManualLoading] = useState(false);

  // Snippets state
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [snippetFolders, setSnippetFolders] = useState<SnippetFolder[]>([]);
  const [snippetSearchQuery, setSnippetSearchQuery] = useState('');
  const [selectedSnippetFolder, setSelectedSnippetFolder] = useState<string | null>(null);
  const [showCreateSnippetModal, setShowCreateSnippetModal] = useState(false);
  const [newSnippetName, setNewSnippetName] = useState('');
  const [newSnippetSubject, setNewSnippetSubject] = useState('');
  const [newSnippetBody, setNewSnippetBody] = useState('');
  const [newSnippetChannel, setNewSnippetChannel] = useState<'EMAIL' | 'SMS' | 'WHATSAPP' | 'ALL'>(
    'EMAIL',
  );
  const [newSnippetFolderId, setNewSnippetFolderId] = useState<string>('');
  const [testEmailFrom, setTestEmailFrom] = useState('');
  const [testEmailTo, setTestEmailTo] = useState('');
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [testEmailSuccess, setTestEmailSuccess] = useState<string | null>(null);

  // Trigger links state
  const [triggerLinks, setTriggerLinks] = useState<TriggerLink[]>([]);
  const [isTriggerLinksLoading, setIsTriggerLinksLoading] = useState(false);
  const [showAddTriggerLinkModal, setShowAddTriggerLinkModal] = useState(false);
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkDesc, setNewLinkDesc] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Trigger link analytics
  const [analyticsDays, setAnalyticsDays] = useState(30);
  const [analyticsData, setAnalyticsData] = useState<{
    totalClicksInRange: number;
    timeline: AnalyticsTimelineItem[];
    summary: any[];
  } | null>(null);

  // Notification / Alert
  const [alertMessage, setAlertMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showAlert = (text: string, type: 'success' | 'error' = 'success') => {
    setAlertMessage({ type, text });
    setTimeout(() => setAlertMessage(null), 4000);
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. Fetch Conversations Threads
  // ─────────────────────────────────────────────────────────────────────────────
  const fetchThreads = useCallback(async () => {
    setIsThreadsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('tab', inboxTab);
      if (searchQuery) params.set('search', searchQuery);
      if (channelFilter) params.set('channel', channelFilter);
      if (sortOrder) params.set('sort', sortOrder);

      const res = await fetch(`/api/syncrolum/conversations/threads?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setThreads(data.threads || []);
        if (data.counts) {
          setThreadCounts(data.counts);
        }
      }
    } catch {
      // ignore
    } finally {
      setIsThreadsLoading(false);
    }
  }, [inboxTab, searchQuery, channelFilter, sortOrder]);

  useEffect(() => {
    if (activeTab === 'conversations') {
      fetchThreads();
    }
  }, [fetchThreads, activeTab]);

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. Fetch Thread Messages & Contact Details
  // ─────────────────────────────────────────────────────────────────────────────
  const fetchMessages = useCallback(async (threadId: string) => {
    setIsMessagesLoading(true);
    try {
      const [msgRes, threadRes] = await Promise.all([
        fetch(`/api/syncrolum/conversations/threads/${threadId}/messages`),
        fetch(`/api/syncrolum/conversations/threads/${threadId}`),
      ]);

      if (msgRes.ok) {
        const msgData = await msgRes.json();
        setMessages(msgData.messages || []);
      }

      if (threadRes.ok) {
        const tData = await threadRes.json();
        setActiveThread(tData.thread || null);
        if (tData.thread?.contact?.email) {
          setComposerTo(tData.thread.contact.email);
        }
      }
    } catch {
      // ignore
    } finally {
      setIsMessagesLoading(false);
    }
  }, []);

  const handleSelectThread = (thread: Thread) => {
    setSelectedThreadId(thread.id);
    setActiveThread(thread);
    fetchMessages(thread.id);

    // Reset unread count locally if unread
    if (thread.unreadCount > 0) {
      fetch(`/api/syncrolum/conversations/threads/${thread.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unreadCount: 0 }),
      }).then(() => {
        setThreads((prev) => prev.map((t) => (t.id === thread.id ? { ...t, unreadCount: 0 } : t)));
        setThreadCounts((prev) => ({ ...prev, unread: Math.max(0, prev.unread - 1) }));
      });
    }
  };

  // Toggle starred
  const handleToggleStar = async (
    threadId: string,
    currentStarred: boolean,
    e?: React.MouseEvent,
  ) => {
    e?.stopPropagation();
    try {
      const res = await fetch(`/api/syncrolum/conversations/threads/${threadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isStarred: !currentStarred }),
      });
      if (res.ok) {
        setThreads((prev) =>
          prev.map((t) => (t.id === threadId ? { ...t, isStarred: !currentStarred } : t)),
        );
        if (activeThread?.id === threadId) {
          setActiveThread((prev) => (prev ? { ...prev, isStarred: !currentStarred } : null));
        }
      }
    } catch {
      // ignore
    }
  };

  // Toggle thread status (OPEN / CLOSED)
  const handleToggleStatus = async (newStatus: 'OPEN' | 'CLOSED') => {
    if (!selectedThreadId) return;
    try {
      const res = await fetch(`/api/syncrolum/conversations/threads/${selectedThreadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setActiveThread((prev) => (prev ? { ...prev, status: newStatus } : null));
        setThreads((prev) =>
          prev.map((t) => (t.id === selectedThreadId ? { ...t, status: newStatus } : t)),
        );
        showAlert(`Conversation marquée comme ${newStatus === 'CLOSED' ? 'clôturée' : 'ouverte'}`);
      }
    } catch {
      // ignore
    }
  };

  // Archive / Delete thread
  const handleArchiveThread = async () => {
    if (!selectedThreadId) return;
    if (!confirm('Voulez-vous archiver cette conversation ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/conversations/threads/${selectedThreadId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setThreads((prev) => prev.filter((t) => t.id !== selectedThreadId));
        setSelectedThreadId(null);
        setActiveThread(null);
        showAlert('Conversation archivée');
      }
    } catch {
      // ignore
    }
  };

  // Mark unread
  const handleMarkUnread = async () => {
    if (!selectedThreadId) return;
    try {
      await fetch(`/api/syncrolum/conversations/threads/${selectedThreadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unreadCount: 1 }),
      });
      setThreads((prev) =>
        prev.map((t) => (t.id === selectedThreadId ? { ...t, unreadCount: 1 } : t)),
      );
      setThreadCounts((prev) => ({ ...prev, unread: prev.unread + 1 }));
      showAlert('Marqué comme non lu');
    } catch {
      // ignore
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. Send Message
  // ─────────────────────────────────────────────────────────────────────────────
  const handleSendMessage = async () => {
    if (!selectedThreadId || !composerBody.trim()) return;
    setIsSending(true);
    try {
      const payload: any = {
        channel: composerChannel,
        direction: composerChannel === 'INTERNAL' ? 'INTERNAL' : 'OUTBOUND',
        body: composerBody.trim(),
      };

      if (composerChannel === 'EMAIL') {
        payload.subject = composerSubject.trim() || 'Message de Syncrolum';
        if (composerFrom) payload.fromAddress = composerFrom.trim();
        if (composerTo) payload.toAddress = composerTo.trim();
        if (composerCc) payload.cc = composerCc.trim();
        if (composerBcc) payload.bcc = composerBcc.trim();
      }

      if (scheduledDate) {
        payload.scheduledAt = new Date(scheduledDate).toISOString();
      }

      const res = await fetch(`/api/syncrolum/conversations/threads/${selectedThreadId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setComposerBody('');
        setComposerSubject('');
        setScheduledDate('');
        setShowSchedulePopover(false);

        // Update thread in list
        if (data.thread) {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === selectedThreadId
                ? {
                    ...t,
                    lastMessageAt: data.thread.lastMessageAt,
                    lastMessagePreview: data.thread.lastMessagePreview,
                    lastChannel: data.thread.lastChannel,
                  }
                : t,
            ),
          );
        }
        showAlert(scheduledDate ? 'Message planifié avec succès' : 'Message envoyé avec succès');
      } else {
        const err = await res.json().catch(() => null);
        showAlert(err?.message || "Erreur lors de l'envoi", 'error');
      }
    } catch (e: any) {
      showAlert(e?.message || 'Erreur réseau', 'error');
    } finally {
      setIsSending(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. Contact Search for "Nouveau message" modal
  // ─────────────────────────────────────────────────────────────────────────────
  const handleSearchContacts = async (query: string) => {
    setContactSearchQuery(query);
    if (!query.trim()) {
      setContactSearchResults([]);
      return;
    }
    setIsSearchingContacts(true);
    try {
      const res = await fetch(
        `/api/syncrolum/contacts?search=${encodeURIComponent(query)}&limit=10`,
      );
      if (res.ok) {
        const data = await res.json();
        setContactSearchResults(data.contacts || data.items || []);
      }
    } catch {
      // ignore
    } finally {
      setIsSearchingContacts(false);
    }
  };

  const handleStartConversationWithContact = async (contact: Contact) => {
    try {
      const res = await fetch('/api/syncrolum/conversations/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactId: contact.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setShowNewMessageModal(false);
        setContactSearchQuery('');
        setContactSearchResults([]);
        fetchThreads();
        handleSelectThread(data.thread);
      }
    } catch {
      showAlert('Impossible de créer la conversation', 'error');
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. Contact Tag & DND Updates inline
  // ─────────────────────────────────────────────────────────────────────────────
  const handleAddTag = async () => {
    if (!activeThread?.contact?.id || !newTagInput.trim()) return;
    const currentTags = activeThread.contact.tags || [];
    if (currentTags.includes(newTagInput.trim())) {
      setNewTagInput('');
      setIsAddingTag(false);
      return;
    }
    const updatedTags = [...currentTags, newTagInput.trim()];
    try {
      const res = await fetch(`/api/syncrolum/contacts/${activeThread.contact.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: updatedTags }),
      });
      if (res.ok) {
        setActiveThread((prev) =>
          prev ? { ...prev, contact: { ...prev.contact, tags: updatedTags } } : null,
        );
        setNewTagInput('');
        setIsAddingTag(false);
        showAlert('Tag ajouté');
      }
    } catch {
      showAlert("Erreur lors de l'ajout du tag", 'error');
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!activeThread?.contact?.id) return;
    const currentTags = activeThread.contact.tags || [];
    const updatedTags = currentTags.filter((t) => t !== tagToRemove);
    try {
      const res = await fetch(`/api/syncrolum/contacts/${activeThread.contact.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: updatedTags }),
      });
      if (res.ok) {
        setActiveThread((prev) =>
          prev ? { ...prev, contact: { ...prev.contact, tags: updatedTags } } : null,
        );
        showAlert('Tag supprimé');
      }
    } catch {
      showAlert('Erreur lors de la suppression du tag', 'error');
    }
  };

  const handleToggleDnd = async (field: 'all' | 'email' | 'sms' | 'whatsapp' | 'calls') => {
    if (!activeThread?.contact?.id) return;
    const currentDnd = activeThread.contact.dndSettingsJson || {};
    const newDnd = { ...currentDnd, [field]: !currentDnd[field] };
    if (field === 'all') {
      newDnd.email = !currentDnd.all;
      newDnd.sms = !currentDnd.all;
      newDnd.whatsapp = !currentDnd.all;
      newDnd.calls = !currentDnd.all;
    }
    try {
      const res = await fetch(`/api/syncrolum/contacts/${activeThread.contact.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dndSettingsJson: newDnd }),
      });
      if (res.ok) {
        setActiveThread((prev) =>
          prev ? { ...prev, contact: { ...prev.contact, dndSettingsJson: newDnd } } : null,
        );
        showAlert('Préférences Ne Pas Déranger mises à jour');
      }
    } catch {
      showAlert('Erreur DND', 'error');
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. Manual Actions Fetch & Handlers
  // ─────────────────────────────────────────────────────────────────────────────
  const fetchManualActions = useCallback(async () => {
    setIsManualLoading(true);
    try {
      const params = new URLSearchParams();
      if (manualFilterStatus) params.set('status', manualFilterStatus);
      if (manualFilterType && manualFilterType !== 'ALL') params.set('type', manualFilterType);

      const res = await fetch(`/api/syncrolum/conversations/manual-actions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setManualActions(data.items || []);
        if (data.counts) setManualCounts(data.counts);
      }
    } catch {
      // ignore
    } finally {
      setIsManualLoading(false);
    }
  }, [manualFilterStatus, manualFilterType]);

  useEffect(() => {
    if (activeTab === 'manual-actions') {
      fetchManualActions();
    }
  }, [fetchManualActions, activeTab]);

  const handleUpdateManualActionStatus = async (id: string, status: 'COMPLETED' | 'SKIPPED') => {
    try {
      const res = await fetch(`/api/syncrolum/conversations/manual-actions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setManualActions((prev) => prev.filter((a) => a.id !== id));
        fetchManualActions();
        showAlert(status === 'COMPLETED' ? 'Action validée' : 'Action ignorée');
      }
    } catch {
      // ignore
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. Snippets Fetch & Handlers
  // ─────────────────────────────────────────────────────────────────────────────
  const fetchSnippets = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedSnippetFolder) params.set('folderId', selectedSnippetFolder);
      if (snippetSearchQuery) params.set('search', snippetSearchQuery);

      const res = await fetch(`/api/syncrolum/conversations/snippets?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setSnippets(data.snippets || []);
        setSnippetFolders(data.folders || []);
      }
    } catch {
      // ignore
    }
  }, [selectedSnippetFolder, snippetSearchQuery]);

  useEffect(() => {
    if (activeTab === 'snippets' || showSnippetMenu) {
      fetchSnippets();
    }
  }, [fetchSnippets, activeTab, showSnippetMenu]);

  const handleCreateSnippet = async () => {
    if (!newSnippetName.trim() || !newSnippetBody.trim()) {
      showAlert("Veuillez renseigner le nom et le contenu de l'extrait", 'error');
      return;
    }
    try {
      const res = await fetch('/api/syncrolum/conversations/snippets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newSnippetName.trim(),
          body: newSnippetBody.trim(),
          channel: newSnippetChannel,
          folderId: newSnippetFolderId || null,
        }),
      });
      if (res.ok) {
        setShowCreateSnippetModal(false);
        setNewSnippetName('');
        setNewSnippetSubject('');
        setNewSnippetBody('');
        fetchSnippets();
        showAlert('Extrait créé avec succès');
      } else {
        const err = await res.json().catch(() => null);
        showAlert(err?.message || "Erreur lors de la création de l'extrait", 'error');
      }
    } catch {
      showAlert('Erreur réseau', 'error');
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailTo.trim() || !newSnippetBody.trim()) {
      showAlert("Veuillez renseigner l'email destinataire et le contenu", 'error');
      return;
    }
    setIsSendingTestEmail(true);
    setTestEmailSuccess(null);
    try {
      const res = await fetch('/api/syncrolum/conversations/snippets/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: testEmailTo.trim(),
          fromEmail: testEmailFrom.trim() || null,
          subject: newSnippetSubject.trim() || 'Aperçu Test Syncrolum',
          body: newSnippetBody,
        }),
      });
      if (res.ok) {
        setTestEmailSuccess('Email de test envoyé avec succès !');
        showAlert('Email de test envoyé');
      } else {
        const err = await res.json().catch(() => null);
        showAlert(err?.message || "Échec de l'envoi test", 'error');
      }
    } catch {
      showAlert("Erreur réseau lors de l'envoi test", 'error');
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. Trigger Links Fetch & Handlers
  // ─────────────────────────────────────────────────────────────────────────────
  const fetchTriggerLinks = useCallback(async () => {
    setIsTriggerLinksLoading(true);
    try {
      const res = await fetch('/api/syncrolum/conversations/trigger-links');
      if (res.ok) {
        const data = await res.json();
        setTriggerLinks(data.links || []);
      }
    } catch {
      // ignore
    } finally {
      setIsTriggerLinksLoading(false);
    }
  }, []);

  const fetchTriggerAnalytics = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/syncrolum/conversations/trigger-links/analyze?days=${analyticsDays}`,
      );
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData(data);
      }
    } catch {
      // ignore
    }
  }, [analyticsDays]);

  useEffect(() => {
    if (activeTab === 'trigger-links' || showTriggerLinkMenu) {
      fetchTriggerLinks();
    }
    if (activeTab === 'trigger-analytics') {
      fetchTriggerAnalytics();
    }
  }, [fetchTriggerLinks, fetchTriggerAnalytics, activeTab, showTriggerLinkMenu]);

  const handleCreateTriggerLink = async () => {
    if (!newLinkName.trim() || !newLinkUrl.trim()) {
      showAlert('Nom et URL de destination obligatoires', 'error');
      return;
    }
    try {
      const res = await fetch('/api/syncrolum/conversations/trigger-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newLinkName.trim(),
          destinationUrl: newLinkUrl.trim(),
          description: newLinkDesc.trim() || null,
        }),
      });
      if (res.ok) {
        setShowAddTriggerLinkModal(false);
        setNewLinkName('');
        setNewLinkUrl('');
        setNewLinkDesc('');
        fetchTriggerLinks();
        showAlert('Trigger Link créé avec succès');
      } else {
        const err = await res.json().catch(() => null);
        showAlert(err?.message || 'Erreur lors de la création', 'error');
      }
    } catch {
      showAlert('Erreur réseau', 'error');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
    showAlert(`Clé ${text} copiée dans le presse-papier !`);
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Computed counters for Composer
  // ─────────────────────────────────────────────────────────────────────────────
  const charCount = composerBody.length;
  const wordCount = composerBody.trim() ? composerBody.trim().split(/\s+/).length : 0;
  const smsSegments = charCount > 0 ? Math.ceil(charCount / 160) : 0;

  // Insert value into composer
  const insertIntoComposer = (val: string) => {
    setComposerBody((prev) => prev + (prev.endsWith(' ') || prev.length === 0 ? '' : ' ') + val);
    setShowSnippetMenu(false);
    setShowTriggerLinkMenu(false);
    setShowCustomValuesMenu(false);
  };

  const insertIntoSnippetModal = (val: string) => {
    setNewSnippetBody((prev) => prev + (prev.endsWith(' ') || prev.length === 0 ? '' : ' ') + val);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50 font-sans text-slate-900">
      {/* Alert toast */}
      {alertMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all ${
            alertMessage.type === 'success' ? 'bg-teal-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {alertMessage.type === 'success' ? (
            <Check className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span>{alertMessage.text}</span>
        </div>
      )}

      {/* Top Header & Navigation Bar */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600 font-bold">
              <MessageSquare className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 leading-tight">Conversations</h1>
              <p className="text-xs text-slate-500">
                Boîte de réception omnicanale & automatisation
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('conversations')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'conversations'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Conversations</span>
              {threadCounts.unread > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs font-semibold bg-teal-600 text-white">
                  {threadCounts.unread}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('manual-actions')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'manual-actions'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Actions manuelles</span>
              {manualCounts.pending > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500 text-white">
                  {manualCounts.pending}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('snippets')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'snippets'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Snippets</span>
            </button>

            {/* Trigger Links with Sub-menu */}
            <div className="relative group">
              <button
                type="button"
                onClick={() =>
                  setActiveTab(
                    activeTab === 'trigger-analytics' ? 'trigger-analytics' : 'trigger-links',
                  )
                }
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'trigger-links' || activeTab === 'trigger-analytics'
                    ? 'bg-white text-teal-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LinkIcon className="w-4 h-4" />
                <span>Trigger Links</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60" />
              </button>
              <div className="absolute left-0 top-full mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 hidden group-hover:block z-30">
                <button
                  type="button"
                  onClick={() => setActiveTab('trigger-links')}
                  className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-teal-50 hover:text-teal-700 ${
                    activeTab === 'trigger-links' ? 'text-teal-700 font-semibold' : 'text-slate-700'
                  }`}
                >
                  <LinkIcon className="w-4 h-4" />
                  <span>Gérer les liens</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('trigger-analytics')}
                  className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-teal-50 hover:text-teal-700 ${
                    activeTab === 'trigger-analytics'
                      ? 'text-teal-700 font-semibold'
                      : 'text-slate-700'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Analyser les clics</span>
                </button>
              </div>
            </div>
          </nav>
        </div>

        {/* Action Header Button */}
        {activeTab === 'conversations' && (
          <button
            type="button"
            onClick={() => setShowNewMessageModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau message</span>
          </button>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────────
          TAB 1: INBOX 3 COLUMNS (Conversations)
          ───────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'conversations' && (
        <div className="flex-1 flex overflow-hidden">
          {/* Column 1: Threads List (Left w-80 or w-96) */}
          <div className="w-88 md:w-96 border-r border-slate-200 bg-white flex flex-col shrink-0">
            {/* Filter Tabs */}
            <div className="p-3 border-b border-slate-100 flex items-center justify-between gap-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInboxTab('unread')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-colors ${
                  inboxTab === 'unread'
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Non lus {threadCounts.unread > 0 && `(${threadCounts.unread})`}
              </button>
              <button
                type="button"
                onClick={() => setInboxTab('recents')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-colors ${
                  inboxTab === 'recents'
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Récents
              </button>
              <button
                type="button"
                onClick={() => setInboxTab('starred')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-colors ${
                  inboxTab === 'starred'
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Favoris
              </button>
              <button
                type="button"
                onClick={() => setInboxTab('all')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-colors ${
                  inboxTab === 'all'
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Tous
              </button>
            </div>

            {/* Search & Channel Filters */}
            <div className="p-3 border-b border-slate-100 flex flex-col gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, email, tél..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {['', 'SMS', 'WHATSAPP', 'EMAIL'].map((ch) => (
                    <button
                      key={ch || 'ALL'}
                      type="button"
                      onClick={() => setChannelFilter(ch)}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        channelFilter === ch
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {ch || 'Tous'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSortOrder(sortOrder === 'latest' ? 'oldest' : 'latest')}
                  className="hover:text-teal-700 flex items-center gap-1 font-medium"
                >
                  <span>{sortOrder === 'latest' ? 'Récents' : 'Anciens'}</span>
                </button>
              </div>
            </div>

            {/* Thread Items List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {isThreadsLoading ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Chargement des conversations...
                </div>
              ) : threads.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-600">Aucune conversation</p>
                  <p className="text-xs text-slate-400 text-center max-w-[200px]">
                    Sélectionnez un contact pour démarrer une nouvelle discussion.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewMessageModal(true)}
                    className="mt-2 text-xs font-semibold text-teal-600 hover:text-teal-700"
                  >
                    + Créer un message
                  </button>
                </div>
              ) : (
                threads.map((thread) => {
                  const contact = thread.contact;
                  const fullName =
                    [contact?.firstName, contact?.lastName].filter(Boolean).join(' ') ||
                    contact?.email ||
                    contact?.phone ||
                    'Contact sans nom';
                  const isSelected = selectedThreadId === thread.id;
                  const initials =
                    (contact?.firstName?.[0] || '') +
                    (contact?.lastName?.[0] || fullName[0] || 'C');

                  return (
                    <div
                      key={thread.id}
                      onClick={() => handleSelectThread(thread)}
                      className={`p-3 cursor-pointer transition-colors relative flex items-start gap-3 hover:bg-slate-50 ${
                        isSelected ? 'bg-teal-50/70 border-r-4 border-teal-600' : ''
                      }`}
                    >
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <div className="w-10 h-10 rounded-full bg-teal-100 border border-teal-200 text-teal-800 flex items-center justify-center font-bold text-sm uppercase">
                          {initials.slice(0, 2)}
                        </div>
                        {thread.unreadCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-5 h-5 bg-teal-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white">
                            {thread.unreadCount}
                          </span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span
                            className={`text-sm truncate ${thread.unreadCount > 0 ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}
                          >
                            {fullName}
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {thread.lastMessageAt
                              ? new Date(thread.lastMessageAt).toLocaleDateString('fr-FR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </span>
                        </div>

                        <p
                          className={`text-xs truncate ${thread.unreadCount > 0 ? 'text-slate-800 font-medium' : 'text-slate-500'}`}
                        >
                          {thread.lastMessagePreview || 'Nouvelle conversation'}
                        </p>

                        <div className="flex items-center justify-between mt-1 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            {thread.lastChannel === 'SMS' && (
                              <MessageSquare className="w-3 h-3 text-emerald-600" />
                            )}
                            {thread.lastChannel === 'WHATSAPP' && (
                              <Smartphone className="w-3 h-3 text-emerald-600" />
                            )}
                            {thread.lastChannel === 'EMAIL' && (
                              <Mail className="w-3 h-3 text-teal-600" />
                            )}
                            {thread.lastChannel === 'INTERNAL' && (
                              <StickyNote className="w-3 h-3 text-amber-600" />
                            )}
                            <span>{thread.lastChannel}</span>
                          </span>

                          <button
                            type="button"
                            onClick={(e) => handleToggleStar(thread.id, thread.isStarred, e)}
                            className="p-1 hover:text-amber-500 text-slate-300 transition-colors"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${thread.isStarred ? 'fill-amber-400 text-amber-400' : ''}`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 2: Center (Messages History & Composer) */}
          <div className="flex-1 flex flex-col bg-slate-50 relative overflow-hidden">
            {selectedThreadId && activeThread ? (
              <>
                {/* Header */}
                <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-sm">
                      {(
                        [activeThread.contact?.firstName?.[0], activeThread.contact?.lastName?.[0]]
                          .filter(Boolean)
                          .join('') || 'C'
                      ).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/app/contacts/${activeThread.contactId}`}
                          className="text-base font-bold text-slate-900 hover:text-teal-700 flex items-center gap-1 group"
                        >
                          <span>
                            {[activeThread.contact?.firstName, activeThread.contact?.lastName]
                              .filter(Boolean)
                              .join(' ') || 'Contact'}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-teal-600" />
                        </Link>
                        {activeThread.status === 'CLOSED' && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                            Clôturé
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        {activeThread.contact?.phone && <span>{activeThread.contact.phone}</span>}
                        {activeThread.contact?.email && <span>{activeThread.contact.email}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleStatus(activeThread.status === 'OPEN' ? 'CLOSED' : 'OPEN')
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                        activeThread.status === 'CLOSED'
                          ? 'bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{activeThread.status === 'CLOSED' ? 'Rouvrir' : 'Clôturer'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStar(activeThread.id, activeThread.isStarred)}
                      title="Mettre en favori"
                      className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-amber-500 transition-colors"
                    >
                      <Star
                        className={`w-4 h-4 ${activeThread.isStarred ? 'fill-amber-400 text-amber-400' : ''}`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={handleMarkUnread}
                      title="Marquer comme non lu"
                      className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-colors"
                    >
                      <Mail className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleArchiveThread}
                      title="Archiver la conversation"
                      className="p-1.5 border border-slate-200 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors"
                    >
                      <Archive className="w-4 h-4" />
                    </button>

                    <div className="h-5 w-px bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onClick={() => setIsRightPanelOpen(!isRightPanelOpen)}
                      title={
                        isRightPanelOpen ? 'Masquer la fiche contact' : 'Afficher la fiche contact'
                      }
                      className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 hover:text-teal-700 transition-colors"
                    >
                      {isRightPanelOpen ? (
                        <PanelRightClose className="w-4 h-4" />
                      ) : (
                        <PanelRightOpen className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Message History Chronological Feed */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {isMessagesLoading ? (
                    <div className="text-center text-xs text-slate-400 py-10">
                      Chargement de l'historique...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center text-xs text-slate-400 py-12">
                      Aucun message échangé pour le moment. Rédigez le premier message ci-dessous.
                    </div>
                  ) : (
                    messages.map((msg, index) => {
                      const isInternal = msg.channel === 'INTERNAL' || msg.direction === 'INTERNAL';
                      const isOutbound = msg.direction === 'OUTBOUND';
                      const isInbound = msg.direction === 'INBOUND';

                      // Date separator check
                      const prevMsg = index > 0 ? messages[index - 1] : undefined;
                      const showDateHeader =
                        index === 0 ||
                        (prevMsg
                          ? new Date(msg.createdAt).toDateString() !==
                            new Date(prevMsg.createdAt).toDateString()
                          : true);

                      return (
                        <div key={msg.id} className="space-y-3">
                          {showDateHeader && (
                            <div className="flex items-center justify-center my-4">
                              <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-200/70 text-slate-600">
                                {new Date(msg.createdAt).toLocaleDateString('fr-FR', {
                                  weekday: 'long',
                                  day: 'numeric',
                                  month: 'long',
                                })}
                              </span>
                            </div>
                          )}

                          {/* Message Bubble Container */}
                          <div
                            className={`flex ${
                              isInternal
                                ? 'justify-center'
                                : isOutbound
                                  ? 'justify-end'
                                  : 'justify-start'
                            }`}
                          >
                            {/* Internal Note Card */}
                            {isInternal ? (
                              <div className="max-w-xl w-full bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-xs text-amber-950">
                                <div className="flex items-center justify-between text-xs font-semibold text-amber-800 mb-1.5">
                                  <span className="flex items-center gap-1.5">
                                    <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Commentaire interne</span>
                                  </span>
                                  <span className="font-normal text-amber-700">
                                    {new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <p className="text-xs leading-relaxed whitespace-pre-wrap">
                                  {msg.body}
                                </p>
                                {msg.sentBy && (
                                  <div className="mt-2 pt-2 border-t border-amber-200/60 text-[10px] text-amber-700 font-medium">
                                    Ajouté par {msg.sentBy.name || msg.sentBy.email}
                                  </div>
                                )}
                              </div>
                            ) : msg.channel === 'EMAIL' ? (
                              /* Email Card */
                              <div
                                className={`max-w-xl w-full rounded-2xl border p-4 shadow-sm ${
                                  isOutbound
                                    ? 'bg-white border-teal-200'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <div className="border-b border-slate-100 pb-2 mb-2 text-xs">
                                  <div className="flex items-center justify-between text-slate-500 mb-1">
                                    <span className="flex items-center gap-1 font-semibold text-teal-700">
                                      <Mail className="w-3.5 h-3.5" />
                                      <span>Email {isOutbound ? 'sortant' : 'entrant'}</span>
                                    </span>
                                    <span className="text-[11px]">
                                      {new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                  </div>
                                  {msg.subject && (
                                    <div className="font-bold text-slate-900 text-sm mb-1">
                                      {msg.subject}
                                    </div>
                                  )}
                                  <div className="text-[11px] text-slate-500">
                                    {msg.fromAddress && <span>De : {msg.fromAddress} </span>}
                                    {msg.toAddress && <span>• À : {msg.toAddress}</span>}
                                  </div>
                                </div>
                                <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                                  {msg.body}
                                </div>
                                <div className="flex items-center justify-end gap-1.5 mt-2 text-[10px] text-slate-400">
                                  {msg.status === 'SENT' && (
                                    <Check className="w-3 h-3 text-teal-600" />
                                  )}
                                  {msg.status === 'DELIVERED' && (
                                    <CheckCheck className="w-3 h-3 text-teal-600" />
                                  )}
                                  {msg.status === 'SCHEDULED' && (
                                    <Clock className="w-3 h-3 text-amber-500" />
                                  )}
                                  {msg.status === 'FAILED' && (
                                    <AlertCircle className="w-3 h-3 text-rose-500" />
                                  )}
                                  <span>{msg.status}</span>
                                </div>
                              </div>
                            ) : (
                              /* SMS or WhatsApp Bubble */
                              <div
                                className={`max-w-md rounded-[16px] px-4 py-2.5 shadow-2xs text-xs leading-relaxed ${
                                  isOutbound
                                    ? 'bg-[#0E1512] text-[#F4F1EA] rounded-br-xs border border-[#1F2B26]'
                                    : 'bg-white border border-[#E3DDD2] text-[#0E1512] rounded-bl-xs'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-3 text-[10px] opacity-75 mb-1 font-medium">
                                  <span className="flex items-center gap-1">
                                    {msg.channel === 'WHATSAPP' ? (
                                      <Smartphone className="w-3 h-3" />
                                    ) : (
                                      <MessageSquare className="w-3 h-3" />
                                    )}
                                    <span>{msg.channel}</span>
                                  </span>
                                  <span>
                                    {new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <p className="whitespace-pre-wrap">{msg.body}</p>
                                {isOutbound && (
                                  <div className="flex items-center justify-end gap-1 mt-1 text-[10px] opacity-80">
                                    {msg.status === 'SENT' && <Check className="w-3 h-3" />}
                                    {msg.status === 'DELIVERED' && (
                                      <CheckCheck className="w-3 h-3" />
                                    )}
                                    {msg.status === 'SCHEDULED' && <Clock className="w-3 h-3" />}
                                    {msg.status === 'FAILED' && <AlertCircle className="w-3 h-3" />}
                                    <span>{msg.status}</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Omnichannel Composer */}
                <div
                  className={`border-t border-slate-200 p-4 transition-colors ${
                    composerChannel === 'INTERNAL' ? 'bg-amber-50/50' : 'bg-white'
                  }`}
                >
                  {/* Channel Tabs */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setComposerChannel('SMS')}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          composerChannel === 'SMS'
                            ? 'bg-[#0E1512] text-[#1FD67A]'
                            : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>SMS</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setComposerChannel('WHATSAPP')}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          composerChannel === 'WHATSAPP'
                            ? 'bg-[#0E1512] text-[#1FD67A]'
                            : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setComposerChannel('EMAIL')}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          composerChannel === 'EMAIL'
                            ? 'bg-[#0E1512] text-[#1FD67A]'
                            : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setComposerChannel('INTERNAL')}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          composerChannel === 'INTERNAL'
                            ? 'bg-amber-600 text-white'
                            : 'text-amber-800 hover:bg-amber-100/60'
                        }`}
                      >
                        <StickyNote className="w-3.5 h-3.5" />
                        <span>Commentaire interne</span>
                      </button>
                    </div>

                    {composerChannel === 'EMAIL' && (
                      <button
                        type="button"
                        onClick={() => setShowCcBcc(!showCcBcc)}
                        className="text-xs text-slate-500 hover:text-teal-700 font-medium"
                      >
                        {showCcBcc ? 'Masquer CC/BCC' : 'Afficher CC/BCC'}
                      </button>
                    )}
                  </div>

                  {/* Email Headers Form */}
                  {composerChannel === 'EMAIL' && (
                    <div className="space-y-2 mb-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                            De :
                          </label>
                          <input
                            type="text"
                            placeholder="expediteur@votredomaine.com"
                            value={composerFrom}
                            onChange={(e) => setComposerFrom(e.target.value)}
                            className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-teal-600"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                            À :
                          </label>
                          <input
                            type="text"
                            placeholder="destinataire@client.com"
                            value={composerTo}
                            onChange={(e) => setComposerTo(e.target.value)}
                            className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-teal-600"
                          />
                        </div>
                      </div>

                      {showCcBcc && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                              CC :
                            </label>
                            <input
                              type="text"
                              placeholder="copie@exemple.com"
                              value={composerCc}
                              onChange={(e) => setComposerCc(e.target.value)}
                              className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-teal-600"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                              BCC :
                            </label>
                            <input
                              type="text"
                              placeholder="cci@exemple.com"
                              value={composerBcc}
                              onChange={(e) => setComposerBcc(e.target.value)}
                              className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-teal-600"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                          Objet :
                        </label>
                        <input
                          type="text"
                          placeholder="Objet de votre email..."
                          value={composerSubject}
                          onChange={(e) => setComposerSubject(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:ring-1 focus:ring-teal-600"
                        />
                      </div>
                    </div>
                  )}

                  {/* Textarea */}
                  <div className="relative">
                    <textarea
                      rows={3}
                      placeholder={
                        composerChannel === 'INTERNAL'
                          ? 'Écrivez une note interne pour votre équipe...'
                          : `Rédigez votre message ${composerChannel}... Tapez {{ pour insérer une valeur personnalisée`
                      }
                      value={composerBody}
                      onChange={(e) => setComposerBody(e.target.value)}
                      className={`w-full p-3 rounded-xl border text-xs focus:outline-none focus:ring-2 resize-none ${
                        composerChannel === 'INTERNAL'
                          ? 'bg-amber-50/70 border-amber-300 focus:ring-amber-500'
                          : 'bg-white border-slate-200 focus:ring-teal-600'
                      }`}
                    />
                  </div>

                  {/* Toolbar & Send Actions */}
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 relative">
                      {/* Snippet Popover */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowSnippetMenu(!showSnippetMenu)}
                          title="Insérer un Snippet"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition-colors"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        {showSnippetMenu && (
                          <div className="absolute bottom-full left-0 mb-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-30">
                            <div className="text-xs font-bold text-slate-800 pb-1 mb-1 border-b">
                              Choisir un Snippet
                            </div>
                            <div className="max-h-48 overflow-y-auto space-y-1">
                              {snippets.length === 0 ? (
                                <div className="text-[11px] text-slate-400 p-2">
                                  Aucun snippet configuré
                                </div>
                              ) : (
                                snippets.map((s) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => insertIntoComposer(s.body)}
                                    className="w-full text-left p-1.5 rounded hover:bg-teal-50 text-xs text-slate-700 truncate"
                                  >
                                    <div className="font-semibold text-teal-800">{s.name}</div>
                                    <div className="text-[10px] text-slate-400 truncate">
                                      {s.body}
                                    </div>
                                  </button>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Trigger Link Popover */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowTriggerLinkMenu(!showTriggerLinkMenu)}
                          title="Insérer un Trigger Link"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition-colors"
                        >
                          <LinkIcon className="w-4 h-4" />
                        </button>
                        {showTriggerLinkMenu && (
                          <div className="absolute bottom-full left-0 mb-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-30">
                            <div className="text-xs font-bold text-slate-800 pb-1 mb-1 border-b">
                              Insérer un Trigger Link
                            </div>
                            <div className="max-h-48 overflow-y-auto space-y-1">
                              {triggerLinks.length === 0 ? (
                                <div className="text-[11px] text-slate-400 p-2">
                                  Aucun trigger link disponible
                                </div>
                              ) : (
                                triggerLinks.map((tl) => (
                                  <button
                                    key={tl.id}
                                    type="button"
                                    onClick={() =>
                                      insertIntoComposer(`{{trigger_link.${tl.slug}}}`)
                                    }
                                    className="w-full text-left p-1.5 rounded hover:bg-teal-50 text-xs truncate"
                                  >
                                    <div className="font-semibold text-teal-800">{tl.name}</div>
                                    <div className="text-[10px] text-slate-400">{`{{trigger_link.${tl.slug}}}`}</div>
                                  </button>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Custom Values Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowCustomValuesMenu(!showCustomValuesMenu)}
                          title="Valeurs personnalisées"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition-colors flex items-center gap-0.5 text-xs font-semibold"
                        >
                          <Sparkles className="w-4 h-4 text-teal-600" />
                          <span className="text-[11px] hidden sm:inline">Variables</span>
                        </button>
                        {showCustomValuesMenu && (
                          <div className="absolute bottom-full left-0 mb-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-30 text-xs">
                            <div className="font-bold text-slate-800 pb-1 mb-1 border-b text-[11px]">
                              Valeurs personnalisées
                            </div>
                            <div className="space-y-0.5">
                              {[
                                { label: 'Nom complet du contact', val: '{{contact.name}}' },
                                { label: 'Prénom du contact', val: '{{contact.first_name}}' },
                                { label: 'Email du contact', val: '{{contact.email}}' },
                                { label: 'Téléphone du contact', val: '{{contact.phone}}' },
                                { label: 'Entreprise du contact', val: '{{contact.company}}' },
                                { label: 'Votre nom (Utilisateur)', val: '{{user.name}}' },
                              ].map((item) => (
                                <button
                                  key={item.val}
                                  type="button"
                                  onClick={() => insertIntoComposer(item.val)}
                                  className="w-full text-left px-2 py-1 rounded hover:bg-teal-50 text-slate-700 text-xs flex justify-between"
                                >
                                  <span>{item.label}</span>
                                  <span className="text-[10px] text-teal-600 font-mono">
                                    {item.val}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Payment Link Generator */}
                      <button
                        type="button"
                        onClick={() => setShowPaymentLinkModal(true)}
                        title="Insérer un lien de paiement"
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition-colors"
                      >
                        <CreditCard className="w-4 h-4" />
                      </button>

                      {/* Attachments & Emoji */}
                      <button
                        type="button"
                        title="Ajouter une pièce jointe"
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition-colors"
                      >
                        <Paperclip className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => insertIntoComposer('👋')}
                        title="Ajouter un émoji"
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition-colors"
                      >
                        <Smile className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Counter & Send Buttons */}
                    <div className="flex items-center gap-3">
                      <div className="text-[11px] text-slate-400">
                        {composerChannel === 'SMS' ? (
                          <span>
                            {charCount} car. • {smsSegments} segment{smsSegments > 1 ? 's' : ''}{' '}
                            (160 car./seg.)
                          </span>
                        ) : (
                          <span>
                            {charCount} car. • {wordCount} mots
                          </span>
                        )}
                      </div>

                      {/* Clear Button */}
                      {composerBody && (
                        <button
                          type="button"
                          onClick={() => setComposerBody('')}
                          className="text-xs text-slate-400 hover:text-slate-600"
                        >
                          Effacer
                        </button>
                      )}

                      {/* Schedule Button with Popover */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowSchedulePopover(!showSchedulePopover)}
                          title="Planifier l'envoi"
                          className={`p-2 border rounded-lg transition-colors ${
                            scheduledDate
                              ? 'bg-amber-50 border-amber-300 text-amber-700'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                        {showSchedulePopover && (
                          <div className="absolute bottom-full right-0 mb-2 w-72 bg-white border border-slate-200 rounded-xl shadow-xl p-3 z-30">
                            <div className="text-xs font-bold text-slate-800 mb-2 flex items-center justify-between">
                              <span>Planifier l'envoi</span>
                              {scheduledDate && (
                                <button
                                  type="button"
                                  onClick={() => setScheduledDate('')}
                                  className="text-[10px] text-rose-500 hover:underline"
                                >
                                  Annuler
                                </button>
                              )}
                            </div>
                            <input
                              type="datetime-local"
                              value={scheduledDate}
                              onChange={(e) => setScheduledDate(e.target.value)}
                              className="w-full p-2 border border-slate-200 rounded-lg text-xs mb-2"
                            />
                            <button
                              type="button"
                              onClick={() => setShowSchedulePopover(false)}
                              className="w-full py-1.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700"
                            >
                              Confirmer la date
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Primary Send Button */}
                      <button
                        type="button"
                        onClick={handleSendMessage}
                        disabled={isSending || !composerBody.trim()}
                        className={`flex items-center gap-2 px-5 py-2 rounded-[10px] text-xs font-semibold shadow-2xs transition-all ${
                          composerChannel === 'INTERNAL'
                            ? 'bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50'
                            : 'bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold disabled:opacity-50'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {isSending
                            ? 'Envoi...'
                            : scheduledDate
                              ? 'Planifier'
                              : composerChannel === 'INTERNAL'
                                ? 'Enregistrer la note'
                                : 'Envoyer'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* Empty state center */
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600 mb-4 shadow-sm">
                  <MessageSquare className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1">
                  Aucune conversation sélectionnée
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mb-4">
                  Choisissez une discussion dans la colonne de gauche ou lancez un nouveau message
                  pour échanger avec vos prospects et clients.
                </p>
                <button
                  type="button"
                  onClick={() => setShowNewMessageModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Démarrer une conversation</span>
                </button>
              </div>
            )}
          </div>

          {/* Column 3: Contact Context Panel (Right w-80 retractable) */}
          {isRightPanelOpen && activeThread && (
            <div className="w-80 border-l border-slate-200 bg-white flex flex-col shrink-0 overflow-y-auto">
              {/* Contact Top Card */}
              <div className="p-4 border-b border-slate-100 flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-800 font-bold text-xl flex items-center justify-center mb-2 shadow-xs">
                  {(
                    [activeThread.contact?.firstName?.[0], activeThread.contact?.lastName?.[0]]
                      .filter(Boolean)
                      .join('') || 'C'
                  ).toUpperCase()}
                </div>
                <h3 className="font-bold text-sm text-slate-900">
                  {[activeThread.contact?.firstName, activeThread.contact?.lastName]
                    .filter(Boolean)
                    .join(' ') || 'Contact sans nom'}
                </h3>
                {activeThread.contact?.stage && (
                  <span className="mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                    {activeThread.contact.stage}
                  </span>
                )}

                <Link
                  href={`/app/contacts/${activeThread.contactId}`}
                  className="mt-2 text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                >
                  <span>Voir la fiche complète</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>

                {/* Quick Call / Email buttons */}
                <div className="flex items-center gap-2 mt-3 w-full">
                  {activeThread.contact?.phone && (
                    <a
                      href={`tel:${activeThread.contact.phone}`}
                      className="flex-1 py-1.5 px-3 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-teal-600" />
                      <span>Appeler</span>
                    </a>
                  )}
                  {activeThread.contact?.email && (
                    <a
                      href={`mailto:${activeThread.contact.email}`}
                      className="flex-1 py-1.5 px-3 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-teal-600" />
                      <span>Email</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Sub-tabs right panel */}
              <div className="flex border-b border-slate-100 bg-slate-50 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setRightPanelSubTab('details')}
                  className={`flex-1 py-2 text-center transition-colors ${
                    rightPanelSubTab === 'details'
                      ? 'bg-white text-teal-700 border-b-2 border-teal-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Profil
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelSubTab('appointments')}
                  className={`flex-1 py-2 text-center transition-colors ${
                    rightPanelSubTab === 'appointments'
                      ? 'bg-white text-teal-700 border-b-2 border-teal-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  RDV ({activeThread.contact?.appointments?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelSubTab('deals')}
                  className={`flex-1 py-2 text-center transition-colors ${
                    rightPanelSubTab === 'deals'
                      ? 'bg-white text-teal-700 border-b-2 border-teal-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Deals ({activeThread.contact?.deals?.length || 0})
                </button>
              </div>

              {/* Sub-tab details content */}
              {rightPanelSubTab === 'details' && (
                <div className="p-4 space-y-4 text-xs">
                  {/* Coordonnées */}
                  <div>
                    <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                      Coordonnées
                    </h4>
                    <div className="space-y-1.5 text-slate-600">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Email</span>
                        <span className="font-medium text-slate-800">
                          {activeThread.contact?.email || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Téléphone</span>
                        <span className="font-medium text-slate-800">
                          {activeThread.contact?.phone || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Entreprise</span>
                        <span className="font-medium text-slate-800">
                          {activeThread.contact?.company || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                        Tags
                      </h4>
                      <button
                        type="button"
                        onClick={() => setIsAddingTag(!isAddingTag)}
                        className="text-[11px] font-semibold text-teal-600 hover:text-teal-700"
                      >
                        + Ajouter
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {activeThread.contact?.tags && activeThread.contact.tags.length > 0 ? (
                        activeThread.contact.tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700"
                          >
                            <span>{tag}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveTag(tag)}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Aucun tag</span>
                      )}
                    </div>

                    {isAddingTag && (
                      <div className="flex gap-1 mt-1">
                        <input
                          type="text"
                          placeholder="Nom du tag..."
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                          className="flex-1 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-teal-600"
                        />
                        <button
                          type="button"
                          onClick={handleAddTag}
                          className="px-2.5 py-1 bg-teal-600 text-white rounded text-xs font-semibold"
                        >
                          OK
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Ne Pas Déranger (DND) */}
                  <div className="border-t border-slate-100 pt-3">
                    <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                      Ne Pas Déranger (DND)
                    </h4>
                    <div className="space-y-2">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-xs text-slate-700 font-medium">
                          Bloquer tous les canaux
                        </span>
                        <input
                          type="checkbox"
                          checked={Boolean(activeThread.contact?.dndSettingsJson?.all)}
                          onChange={() => handleToggleDnd('all')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer text-slate-500">
                        <span>Email</span>
                        <input
                          type="checkbox"
                          checked={Boolean(activeThread.contact?.dndSettingsJson?.email)}
                          onChange={() => handleToggleDnd('email')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-3.5 h-3.5"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer text-slate-500">
                        <span>SMS</span>
                        <input
                          type="checkbox"
                          checked={Boolean(activeThread.contact?.dndSettingsJson?.sms)}
                          onChange={() => handleToggleDnd('sms')}
                          className="rounded text-teal-600 focus:ring-teal-500 w-3.5 h-3.5"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Automatisations actives */}
                  <div className="border-t border-slate-100 pt-3">
                    <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                      Automatisations actives
                    </h4>
                    {activeThread.contact?.automationEnrollments &&
                    activeThread.contact.automationEnrollments.length > 0 ? (
                      <div className="space-y-1.5">
                        {activeThread.contact.automationEnrollments.map((enr: any) => (
                          <div
                            key={enr.id}
                            className="p-2 rounded bg-slate-50 border border-slate-200"
                          >
                            <span className="font-medium text-slate-800 block truncate">
                              {enr.workflow?.name || 'Workflow actif'}
                            </span>
                            <span className="text-[10px] text-teal-600 font-semibold">
                              {enr.status || 'En cours'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 italic">
                        Aucune automatisation active
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Sub-tab RDV */}
              {rightPanelSubTab === 'appointments' && (
                <div className="p-4 space-y-2 text-xs">
                  {activeThread.contact?.appointments &&
                  activeThread.contact.appointments.length > 0 ? (
                    activeThread.contact.appointments.map((apt: any) => (
                      <div
                        key={apt.id}
                        className="p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <div className="font-semibold text-slate-800">
                          {apt.title || 'Rendez-vous'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(apt.startAt).toLocaleString('fr-FR')}
                        </div>
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700">
                          {apt.status || 'CONFIRMED'}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-slate-400 py-6">Aucun rendez-vous</div>
                  )}
                </div>
              )}

              {/* Sub-tab Deals */}
              {rightPanelSubTab === 'deals' && (
                <div className="p-4 space-y-2 text-xs">
                  {activeThread.contact?.deals && activeThread.contact.deals.length > 0 ? (
                    activeThread.contact.deals.map((deal: any) => (
                      <div
                        key={deal.id}
                        className="p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <div className="font-semibold text-slate-800">
                          {deal.title || 'Opportunité'}
                        </div>
                        <div className="text-[11px] font-bold text-teal-700 mt-0.5">
                          {deal.value ? `${deal.value.toLocaleString()} XOF` : 'Montant non défini'}
                        </div>
                        {deal.stage && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">
                            {deal.stage.name || deal.stage}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-slate-400 py-6">Aucune opportunité</div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          TAB 2: ACTIONS MANUELLES (Manual Actions)
          ───────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'manual-actions' && (
        <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                File d'attente des Actions Manuelles
              </h2>
              <p className="text-xs text-slate-500">
                Gérez les appels et envois de messages planifiés manuellement par vos
                automatisations ou votre équipe.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (manualActions.length > 0 && manualActions[0]?.contact) {
                    handleStartConversationWithContact(manualActions[0].contact);
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Démarrer la file</span>
              </button>
            </div>
          </div>

          {/* Metrics summary */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-medium">En attente</span>
              <p className="text-2xl font-bold text-amber-600 mt-1">{manualCounts.pending}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-medium">Terminées</span>
              <p className="text-2xl font-bold text-teal-600 mt-1">{manualCounts.completed}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-medium">Ignorées</span>
              <p className="text-2xl font-bold text-slate-400 mt-1">{manualCounts.skipped}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-medium">Total</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{manualCounts.total}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              {['PENDING', 'COMPLETED', 'SKIPPED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setManualFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    manualFilterStatus === st
                      ? 'bg-teal-50 text-teal-700 border border-teal-200'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st === 'PENDING' ? 'En attente' : st === 'COMPLETED' ? 'Terminées' : 'Ignorées'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {['ALL', 'CALL', 'SMS', 'WHATSAPP', 'EMAIL'].map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setManualFilterType(tp)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    manualFilterType === tp
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tp === 'ALL' ? 'Tous les types' : tp}
                </button>
              ))}
            </div>
          </div>

          {/* Manual Actions List */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            {isManualLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">Chargement de la file...</div>
            ) : manualActions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Aucune action manuelle dans cette catégorie.
              </div>
            ) : (
              manualActions.map((action) => (
                <div
                  key={action.id}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                      {action.type === 'CALL' && <Phone className="w-5 h-5 text-teal-600" />}
                      {action.type === 'SMS' && (
                        <MessageSquare className="w-5 h-5 text-emerald-600" />
                      )}
                      {action.type === 'WHATSAPP' && (
                        <Smartphone className="w-5 h-5 text-emerald-600" />
                      )}
                      {action.type === 'EMAIL' && <Mail className="w-5 h-5 text-teal-600" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {action.title}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                          {action.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        Contact :{' '}
                        {[action.contact?.firstName, action.contact?.lastName]
                          .filter(Boolean)
                          .join(' ') ||
                          action.contact?.email ||
                          'Sans nom'}
                        {action.contact?.phone && ` (${action.contact.phone})`}
                      </p>
                      {action.notes && (
                        <p className="text-[11px] text-slate-400 mt-0.5 italic">{action.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartConversationWithContact(action.contact)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                      <span>Ouvrir fil</span>
                    </button>

                    {action.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateManualActionStatus(action.id, 'COMPLETED')}
                          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Terminer</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateManualActionStatus(action.id, 'SKIPPED')}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <span>Ignorer</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          TAB 3: SNIPPETS (Extraits réutilisables)
          ───────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'snippets' && (
        <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Snippets & Modèles de Message</h2>
              <p className="text-xs text-slate-500">
                Créez des extraits réutilisables pour SMS, WhatsApp et Emails avec valeurs
                personnalisées et trigger links.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setNewSnippetChannel('EMAIL');
                  setShowCreateSnippetModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>+ Ajouter un extrait</span>
              </button>
            </div>
          </div>

          {/* Snippet Folders & Filter Header */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Rechercher un extrait..."
                value={snippetSearchQuery}
                onChange={(e) => setSnippetSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-teal-600"
              />
            </div>
          </div>

          {/* Snippets Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {snippets.length === 0 ? (
              <div className="col-span-full bg-white p-8 rounded-xl border border-slate-200 text-center">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">Aucun extrait trouvé</p>
                <p className="text-xs text-slate-400 mt-1">
                  Créez votre premier snippet pour accélérer vos réponses.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateSnippetModal(true)}
                  className="mt-3 px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-semibold"
                >
                  + Créer un extrait
                </button>
              </div>
            ) : (
              snippets.map((snip) => (
                <div
                  key={snip.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-sm text-slate-900 truncate">{snip.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                        {snip.channel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed whitespace-pre-wrap">
                      {snip.body}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Modifié le {new Date(snip.updatedAt).toLocaleDateString('fr-FR')}</span>
                    <button
                      type="button"
                      onClick={() => {
                        insertIntoComposer(snip.body);
                        setActiveTab('conversations');
                      }}
                      className="text-teal-600 font-semibold hover:underline"
                    >
                      Utiliser →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          TAB 4: TRIGGER LINKS (Liens & Analyser)
          ───────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'trigger-links' && (
        <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Trigger Links (Liens Déclencheurs)
              </h2>
              <p className="text-xs text-slate-500">
                Créez des liens traçables intelligents qui déclenchent automatiquement des workflows
                lors des clics.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('trigger-analytics')}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
              >
                <BarChart3 className="w-4 h-4 text-teal-600" />
                <span>Analyser les clics</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddTriggerLinkModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>+ Ajouter un Trigger Link</span>
              </button>
            </div>
          </div>

          {/* Trigger Links Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">Nom du lien</th>
                  <th className="p-3">URL de destination</th>
                  <th className="p-3">Clé du lien (copiable)</th>
                  <th className="p-3 text-center">Total clics</th>
                  <th className="p-3 text-center">Clics uniques</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isTriggerLinksLoading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Chargement des Trigger Links...
                    </td>
                  </tr>
                ) : triggerLinks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Aucun Trigger Link configuré. Cliquez sur "+ Ajouter un Trigger Link" pour
                      commencer.
                    </td>
                  </tr>
                ) : (
                  triggerLinks.map((link) => {
                    const linkKey = `{{trigger_link.${link.slug}}}`;
                    const isCopied = copiedKey === link.id;

                    return (
                      <tr key={link.id} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-slate-900">{link.name}</td>
                        <td
                          className="p-3 text-slate-500 max-w-xs truncate"
                          title={link.destinationUrl}
                        >
                          <a
                            href={link.destinationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-teal-700 flex items-center gap-1"
                          >
                            <span className="truncate">{link.destinationUrl}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(linkKey, link.id)}
                            className="inline-flex items-center gap-1.5 px-2 py-1 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 rounded font-mono text-[11px] transition-colors"
                          >
                            {isCopied ? (
                              <Check className="w-3 h-3 text-teal-700" />
                            ) : (
                              <Copy className="w-3 h-3 text-teal-600" />
                            )}
                            <span>{linkKey}</span>
                          </button>
                        </td>
                        <td className="p-3 text-center font-bold text-slate-800">
                          {link.totalClicks}
                        </td>
                        <td className="p-3 text-center font-medium text-slate-600">
                          {link.uniqueClicks}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(linkKey, link.id)}
                            className="text-xs font-semibold text-teal-600 hover:text-teal-800 mr-2"
                          >
                            Copier
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          TAB 5: TRIGGER LINKS ANALYTICS
          ───────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'trigger-analytics' && (
        <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('trigger-links')}
                  className="text-xs font-semibold text-teal-600 hover:underline"
                >
                  ← Revenir aux liens
                </button>
                <span className="text-slate-300">•</span>
                <h2 className="text-lg font-bold text-slate-900">Analytique des Trigger Links</h2>
              </div>
              <p className="text-xs text-slate-500">
                Visualisez le volume des clics par date et la performance de vos liens marketing.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 text-xs">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setAnalyticsDays(d)}
                  className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                    analyticsDays === d
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {d} derniers jours
                </button>
              ))}
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs font-medium text-slate-500">Total clics sur la période</span>
              <p className="text-3xl font-extrabold text-teal-600 mt-1">
                {analyticsData?.totalClicksInRange ?? 0}
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs font-medium text-slate-500">Liens actifs</span>
              <p className="text-3xl font-extrabold text-slate-800 mt-1">
                {analyticsData?.summary?.length ?? 0}
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs font-medium text-slate-500">Lien le plus performant</span>
              <p className="text-lg font-bold text-slate-900 mt-1 truncate">
                {analyticsData?.summary?.[0]?.name ?? 'Aucun clic'}
              </p>
            </div>
          </div>

          {/* Interactive Bar Chart Visualization */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-800">Total des clics par jour</h3>
              <span className="text-xs text-slate-400">Survolez une barre pour voir le détail</span>
            </div>

            {analyticsData && analyticsData.timeline.length > 0 ? (
              <div className="h-48 flex items-end gap-1.5 pt-6 pb-2 border-b border-slate-100">
                {analyticsData.timeline.map((item) => {
                  const maxTotal = Math.max(...analyticsData.timeline.map((t) => t.total), 1);
                  const heightPercent = Math.max((item.total / maxTotal) * 100, 4);

                  return (
                    <div
                      key={item.date}
                      className="flex-1 flex flex-col items-center group relative h-full justify-end"
                    >
                      {/* Tooltip */}
                      <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-30 pointer-events-none">
                        <div className="bg-slate-900 text-white text-[10px] rounded-lg py-1 px-2.5 shadow-lg whitespace-nowrap">
                          <div className="font-bold">{item.date}</div>
                          <div>Total : {item.total} clics</div>
                          {Object.entries(item.byLink).map(([name, count]) => (
                            <div key={name} className="text-slate-300">
                              {name}: {count}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Bar */}
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full max-w-[28px] rounded-t transition-all ${
                          item.total > 0
                            ? 'bg-teal-500 hover:bg-teal-600'
                            : 'bg-slate-100 hover:bg-slate-200'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-slate-400">
                Aucune donnée de clic sur cette période.
              </div>
            )}
          </div>

          {/* Breakdown Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">Nom du lien</th>
                  <th className="p-3">URL</th>
                  <th className="p-3 text-center">Clics sur la période</th>
                  <th className="p-3 text-center">Total historique</th>
                  <th className="p-3 text-center">Clics uniques</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analyticsData?.summary?.map((link: any) => (
                  <tr key={link.id} className="hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-900">{link.name}</td>
                    <td className="p-3 text-slate-500 max-w-xs truncate">{link.destinationUrl}</td>
                    <td className="p-3 text-center font-bold text-teal-700">
                      {link.clicksInRange}
                    </td>
                    <td className="p-3 text-center font-medium text-slate-700">
                      {link.totalClicksAllTime}
                    </td>
                    <td className="p-3 text-center text-slate-500">{link.uniqueClicksAllTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          MODAL: Nouveau Message
          ───────────────────────────────────────────────────────────────────────────── */}
      {showNewMessageModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Démarrer une nouvelle discussion</h3>
              <button
                type="button"
                onClick={() => setShowNewMessageModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, email ou téléphone..."
                  value={contactSearchQuery}
                  onChange={(e) => handleSearchContacts(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-600"
                  autoFocus
                />
              </div>

              {/* Search Results */}
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                {isSearchingContacts ? (
                  <div className="text-center text-xs text-slate-400 py-6">
                    Recherche en cours...
                  </div>
                ) : contactSearchResults.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-6">
                    {contactSearchQuery.trim()
                      ? 'Aucun contact trouvé'
                      : 'Tapez pour rechercher un contact'}
                  </div>
                ) : (
                  contactSearchResults.map((contact) => (
                    <div
                      key={contact.id}
                      onClick={() => handleStartConversationWithContact(contact)}
                      className="p-2.5 flex items-center justify-between hover:bg-teal-50/60 rounded-lg cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center">
                          {(
                            [contact.firstName?.[0], contact.lastName?.[0]]
                              .filter(Boolean)
                              .join('') || 'C'
                          ).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-xs text-slate-800">
                            {[contact.firstName, contact.lastName].filter(Boolean).join(' ') ||
                              'Sans nom'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {contact.email || contact.phone || 'Pas de coordonnées'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="px-2.5 py-1 bg-teal-600 text-white rounded text-[11px] font-semibold"
                      >
                        Sélectionner
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          MODAL: Créer un Snippet Email avec Live Smartphone Preview
          ───────────────────────────────────────────────────────────────────────────── */}
      {showCreateSnippetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Créer un Extrait (Snippet)</h3>
                <p className="text-xs text-slate-500">
                  Rédigez à gauche, prévisualisez en direct sur mobile à droite
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateSnippetModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 flex overflow-hidden">
              {/* Left Column: Form */}
              <div className="flex-1 p-5 overflow-y-auto space-y-3 border-r border-slate-200 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Nom de l'extrait
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Confirmation de commande VIP"
                    value={newSnippetName}
                    onChange={(e) => setNewSnippetName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-teal-600 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Canal</label>
                    <select
                      value={newSnippetChannel}
                      onChange={(e) => setNewSnippetChannel(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                    >
                      <option value="EMAIL">Email</option>
                      <option value="SMS">SMS</option>
                      <option value="WHATSAPP">WhatsApp</option>
                      <option value="ALL">Tous les canaux</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Objet (si Email)
                    </label>
                    <input
                      type="text"
                      placeholder="Objet de l'email..."
                      value={newSnippetSubject}
                      onChange={(e) => setNewSnippetSubject(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                {/* Variable insertion toolbar */}
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Variables rapides :
                  </span>
                  {[
                    { label: 'Prénom', val: '{{contact.first_name}}' },
                    { label: 'Nom', val: '{{contact.name}}' },
                    { label: 'Email', val: '{{contact.email}}' },
                  ].map((v) => (
                    <button
                      key={v.val}
                      type="button"
                      onClick={() => insertIntoSnippetModal(v.val)}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 rounded text-[11px] font-medium"
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Corps du message
                  </label>
                  <textarea
                    rows={6}
                    placeholder="Bonjour {{contact.first_name}},\n\nMerci pour votre intérêt pour Syncrolum..."
                    value={newSnippetBody}
                    onChange={(e) => setNewSnippetBody(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-lg text-xs leading-relaxed focus:ring-1 focus:ring-teal-600 resize-none font-sans"
                  />
                </div>

                {/* Test Email Section */}
                {newSnippetChannel === 'EMAIL' && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <span className="font-bold text-[11px] text-slate-700 block">
                      Tester l'extrait Email
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        placeholder="votre-email@exemple.com"
                        value={testEmailTo}
                        onChange={(e) => setTestEmailTo(e.target.value)}
                        className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSendTestEmail}
                        disabled={isSendingTestEmail}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-semibold"
                      >
                        {isSendingTestEmail ? 'Envoi...' : 'Envoyer test'}
                      </button>
                    </div>
                    {testEmailSuccess && (
                      <p className="text-[11px] text-teal-600 font-medium">{testEmailSuccess}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Live Smartphone Preview */}
              <div className="w-80 bg-slate-100 p-6 flex items-center justify-center shrink-0">
                <div className="w-68 h-[440px] bg-slate-900 rounded-[36px] p-2.5 shadow-2xl relative flex flex-col border-4 border-slate-800">
                  {/* Speaker notch */}
                  <div className="w-20 h-4 bg-slate-800 rounded-full mx-auto mb-2 shrink-0" />

                  {/* Screen */}
                  <div className="flex-1 bg-white rounded-[24px] overflow-hidden flex flex-col p-3 text-slate-800">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 border-b pb-1 mb-2">
                      <span>9:41</span>
                      <span className="font-semibold text-teal-600">Syncrolum Mail</span>
                      <span>100%</span>
                    </div>

                    <div className="border-b pb-2 mb-2">
                      <div className="text-[11px] font-bold text-slate-900 truncate">
                        {newSnippetSubject || 'Objet du message'}
                      </div>
                      <div className="text-[9px] text-slate-500">De : contact@syncrolum.com</div>
                    </div>

                    <div className="flex-1 overflow-y-auto text-[11px] leading-relaxed whitespace-pre-wrap">
                      {newSnippetBody ? (
                        newSnippetBody
                          .replace(/\{\{contact\.name\}\}/gi, 'Moussa Diop')
                          .replace(/\{\{contact\.first_name\}\}/gi, 'Moussa')
                          .replace(/\{\{contact\.email\}\}/gi, 'moussa@exemple.com')
                      ) : (
                        <span className="text-slate-300 italic">
                          Le texte apparaîtra ici en temps réel...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowCreateSnippetModal(false)}
                className="px-4 py-1.5 text-xs text-slate-600 font-semibold hover:bg-slate-200 rounded-lg"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleCreateSnippet}
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                Enregistrer l'extrait
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          MODAL: Ajouter un Trigger Link
          ───────────────────────────────────────────────────────────────────────────── */}
      {showAddTriggerLinkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Ajouter un Trigger Link</h3>
              <button
                type="button"
                onClick={() => setShowAddTriggerLinkModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nom du lien</label>
                <input
                  type="text"
                  placeholder="Ex: Inscription Webinaire MLM"
                  value={newLinkName}
                  onChange={(e) => setNewLinkName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-teal-600 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  URL de destination
                </label>
                <input
                  type="url"
                  placeholder="https://votresite.com/inscription"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-teal-600 text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  L'URL doit commencer par https://.
                </span>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Description (optionnelle)
                </label>
                <textarea
                  rows={2}
                  placeholder="Notes sur la campagne..."
                  value={newLinkDesc}
                  onChange={(e) => setNewLinkDesc(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="p-3 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowAddTriggerLinkModal(false)}
                className="px-3 py-1.5 text-xs text-slate-600 font-semibold"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleCreateTriggerLink}
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                Créer le Trigger Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          MODAL: Lien de paiement rapide
          ───────────────────────────────────────────────────────────────────────────── */}
      {showPaymentLinkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden text-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-teal-600" />
                <span>Générer un lien de paiement</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowPaymentLinkModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Montant</label>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Devise</label>
                <select
                  value={paymentCurrency}
                  onChange={(e) => setPaymentCurrency(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                >
                  <option value="XOF">FCFA (XOF)</option>
                  <option value="EUR">Euros (€)</option>
                  <option value="USD">Dollars ($)</option>
                </select>
              </div>
            </div>

            <div className="p-3 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowPaymentLinkModal(false)}
                className="px-3 py-1.5 text-xs text-slate-600"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  insertIntoComposer(
                    `Lien de paiement (${paymentAmount} ${paymentCurrency}) : https://pay.syncrolum.com/p/${Math.random().toString(36).substring(2, 8)}`,
                  );
                  setShowPaymentLinkModal(false);
                }}
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                Insérer le lien
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
