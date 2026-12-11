'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ReputationHeader, type ReputationTab } from '@/components/reputation/ReputationHeader';
import { OverviewTab } from '@/components/reputation/OverviewTab';
import { RequestsTab } from '@/components/reputation/RequestsTab';
import { ReviewsTab, type TestimonialItem } from '@/components/reputation/ReviewsTab';
import { WidgetsTab, type WidgetItem } from '@/components/reputation/WidgetsTab';
import { ListingsTab, type ListingItem } from '@/components/reputation/ListingsTab';
import { SettingsTab } from '@/components/reputation/SettingsTab';
import { GbpOptimizationTab } from '@/components/reputation/GbpOptimizationTab';

import { SendReviewRequestModal } from '@/components/reputation/SendReviewRequestModal';
import { NewTestimonialModal } from '@/components/reputation/NewTestimonialModal';
import { AiSummaryModal } from '@/components/reputation/AiSummaryModal';
import { ReplyReviewModal } from '@/components/reputation/ReplyReviewModal';
import { WidgetEmbedCodeModal } from '@/components/reputation/WidgetEmbedCodeModal';
import { CompetitorModal } from '@/components/reputation/CompetitorModal';

interface Props {
  orgSlug: string;
}

export function ReputationClient({ orgSlug }: Props) {
  const [activeTab, setActiveTab] = useState<ReputationTab>('overview');
  const [overviewRange, setOverviewRange] = useState<string>('6m');

  // Modals state
  const [openSendModal, setOpenSendModal] = useState(false);
  const [openNewTestimonialModal, setOpenNewTestimonialModal] = useState(false);
  const [openAiSummaryModal, setOpenAiSummaryModal] = useState(false);
  const [replyReview, setReplyReview] = useState<TestimonialItem | null>(null);
  const [openCompetitorModal, setOpenCompetitorModal] = useState(false);
  const [embedModalData, setEmbedModalData] = useState<{ id: string; name: string } | null>(null);

  // Data states
  const [overviewData, setOverviewData] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Requests state
  const [requestsData, setRequestsData] = useState<{
    items: any[];
    total: number;
    page: number;
    totalPages: number;
  }>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestChannel, setRequestChannel] = useState('ALL');
  const [requestStatus, setRequestStatus] = useState('ALL');
  const [requestSearch, setRequestSearch] = useState('');
  const [requestPage, setRequestPage] = useState(1);

  // Reviews state
  const [reviewsData, setReviewsData] = useState<{
    items: TestimonialItem[];
    stats: {
      total: number;
      pending: number;
      approved: number;
      hidden: number;
      averageRating: number;
    };
  }>({
    items: [],
    stats: { total: 0, pending: 0, approved: 0, hidden: 0, averageRating: 5.0 },
  });
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewStatusTab, setReviewStatusTab] = useState<'PENDING' | 'APPROVED' | 'ALL'>('ALL');
  const [reviewRatingFilter, setReviewRatingFilter] = useState('all');
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');

  // Widgets state
  const [widgets, setWidgets] = useState<WidgetItem[]>([]);
  const [previewReviews, setPreviewReviews] = useState<any[]>([]);
  const [loadingWidgets, setLoadingWidgets] = useState(false);

  // Listings state
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);

  // Settings state
  const [settings, setSettings] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loadingSettings, setLoadingSettings] = useState(false);

  // GBP state
  const [gbpData, setGbpData] = useState<any>(null);
  const [loadingGbp, setLoadingGbp] = useState(false);

  // Load Overview
  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await api(`/api/syncrolum/reputation/overview?range=${overviewRange}`);
      setOverviewData(data);
    } catch {
      // ignore
    } finally {
      setLoadingOverview(false);
    }
  }, [overviewRange]);

  // Load Requests
  const loadRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const params = new URLSearchParams({
        page: String(requestPage),
        channel: requestChannel,
        status: requestStatus,
        ...(requestSearch ? { q: requestSearch } : {}),
      });
      const data = await api(`/api/syncrolum/reputation/requests?${params.toString()}`);
      if (data && typeof data === 'object') {
        setRequestsData({
          items: Array.isArray((data as any).items) ? (data as any).items : [],
          total: (data as any).total || 0,
          page: (data as any).page || 1,
          totalPages: (data as any).totalPages || 1,
        });
      }
    } catch {
      // ignore
    } finally {
      setLoadingRequests(false);
    }
  }, [requestPage, requestChannel, requestStatus, requestSearch]);

  // Load Reviews
  const loadReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const params = new URLSearchParams({
        status: reviewStatusTab,
        rating: reviewRatingFilter,
        ...(reviewSearchQuery ? { q: reviewSearchQuery } : {}),
      });
      const data = await api(`/api/syncrolum/reputation/reviews?${params.toString()}`);
      if (data && typeof data === 'object') {
        setReviewsData({
          items: Array.isArray((data as any).items) ? (data as any).items : [],
          stats: (data as any).stats || {
            total: 0,
            pending: 0,
            approved: 0,
            hidden: 0,
            averageRating: 5.0,
          },
        });
      }
    } catch {
      // ignore
    } finally {
      setLoadingReviews(false);
    }
  }, [reviewStatusTab, reviewRatingFilter, reviewSearchQuery]);

  // Load Widgets
  const loadWidgets = useCallback(async () => {
    setLoadingWidgets(true);
    try {
      const data = await api<{ widgets: WidgetItem[]; previewReviews: any[] }>(
        '/api/syncrolum/reputation/widgets',
      );
      setWidgets(Array.isArray(data?.widgets) ? data.widgets : []);
      setPreviewReviews(Array.isArray(data?.previewReviews) ? data.previewReviews : []);
    } catch {
      // ignore
    } finally {
      setLoadingWidgets(false);
    }
  }, []);

  // Load Listings
  const loadListings = useCallback(async () => {
    setLoadingListings(true);
    try {
      const data = await api<{ listings: ListingItem[] }>('/api/syncrolum/reputation/listings');
      setListings(Array.isArray(data?.listings) ? data.listings : []);
    } catch {
      // ignore
    } finally {
      setLoadingListings(false);
    }
  }, []);

  // Load Settings & Templates
  const loadSettings = useCallback(async () => {
    setLoadingSettings(true);
    try {
      const [sData, tData] = await Promise.all([
        api<{ settings: any }>('/api/syncrolum/reputation/settings'),
        api<{ templates: any[] }>('/api/syncrolum/reputation/templates'),
      ]);
      setSettings(sData?.settings || null);
      setTemplates(Array.isArray(tData?.templates) ? tData.templates : []);
    } catch {
      // ignore
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  // Load GBP
  const loadGbp = useCallback(async () => {
    setLoadingGbp(true);
    try {
      const data = await api('/api/syncrolum/reputation/gbp');
      setGbpData(data);
    } catch {
      // ignore
    } finally {
      setLoadingGbp(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'requests') void loadRequests();
    else if (activeTab === 'reviews') void loadReviews();
    else if (activeTab === 'widgets') void loadWidgets();
    else if (activeTab === 'listings') void loadListings();
    else if (activeTab === 'settings') void loadSettings();
    else if (activeTab === 'gbp') void loadGbp();
  }, [activeTab, loadRequests, loadReviews, loadWidgets, loadListings, loadSettings, loadGbp]);

  function refreshCurrentTab() {
    void loadOverview();
    if (activeTab === 'requests') void loadRequests();
    else if (activeTab === 'reviews') void loadReviews();
    else if (activeTab === 'widgets') void loadWidgets();
    else if (activeTab === 'listings') void loadListings();
    else if (activeTab === 'settings') void loadSettings();
    else if (activeTab === 'gbp') void loadGbp();
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* En-tête avec les 7 onglets et le bouton principal */}
      <ReputationHeader
        activeTab={activeTab}
        onTabChange={(t) => setActiveTab(t)}
        onOpenSendModal={() => setOpenSendModal(true)}
        pendingReviewsCount={reviewsData.stats.pending}
      />

      {/* Contenu de l'onglet actif */}
      {activeTab === 'overview' && (
        <OverviewTab
          data={overviewData}
          loading={loadingOverview}
          range={overviewRange}
          onRangeChange={(r) => setOverviewRange(r)}
          onNavigateTab={(t) => setActiveTab(t as ReputationTab)}
          onOpenSendModal={() => setOpenSendModal(true)}
          onOpenCompetitorModal={() => setOpenCompetitorModal(true)}
          onReload={refreshCurrentTab}
        />
      )}

      {activeTab === 'requests' && (
        <RequestsTab
          items={requestsData.items}
          total={requestsData.total}
          loading={loadingRequests}
          page={requestsData.page}
          totalPages={requestsData.totalPages}
          onPageChange={(p) => setRequestPage(p)}
          channelFilter={requestChannel}
          onChannelChange={(c) => {
            setRequestChannel(c);
            setRequestPage(1);
          }}
          statusFilter={requestStatus}
          onStatusChange={(s) => {
            setRequestStatus(s);
            setRequestPage(1);
          }}
          searchQuery={requestSearch}
          onSearchChange={(q) => {
            setRequestSearch(q);
            setRequestPage(1);
          }}
          onOpenSendModal={() => setOpenSendModal(true)}
          onReload={refreshCurrentTab}
        />
      )}

      {activeTab === 'reviews' && (
        <ReviewsTab
          items={reviewsData.items}
          stats={reviewsData.stats}
          loading={loadingReviews}
          activeStatusTab={reviewStatusTab}
          onStatusTabChange={(s) => setReviewStatusTab(s)}
          ratingFilter={reviewRatingFilter}
          onRatingFilterChange={(r) => setReviewRatingFilter(r)}
          searchQuery={reviewSearchQuery}
          onSearchQueryChange={(q) => setReviewSearchQuery(q)}
          onOpenAiSummary={() => setOpenAiSummaryModal(true)}
          onOpenNewTestimonial={() => setOpenNewTestimonialModal(true)}
          onOpenSendRequest={() => setOpenSendModal(true)}
          onOpenReplyModal={(r) => setReplyReview(r)}
          onReload={refreshCurrentTab}
        />
      )}

      {activeTab === 'widgets' && (
        <WidgetsTab
          widgets={widgets}
          previewReviews={previewReviews}
          loading={loadingWidgets}
          onOpenEmbedModal={(id, name) => setEmbedModalData({ id, name })}
          onReload={refreshCurrentTab}
        />
      )}

      {activeTab === 'listings' && (
        <ListingsTab listings={listings} loading={loadingListings} onReload={refreshCurrentTab} />
      )}

      {activeTab === 'settings' && (
        <SettingsTab
          settings={
            settings || {
              invitesMonthlyGoal: 20,
              reviewLinkSlug: orgSlug,
              externalReviewUrl: null,
              emailEnabled: true,
              smsEnabled: false,
              whatsappEnabled: false,
              sendDelay: 'IMMEDIATELY',
              repeatInterval: 'NONE',
              maxRetries: 1,
              reviewsAiMode: 'SUGGESTIVE',
              reviewsAiTone: 'PROFESSIONAL',
              spamFilterEnabled: true,
              gbpConnected: false,
            }
          }
          templates={templates}
          organizationName={overviewData?.organizationName || 'Mon Entreprise'}
          loading={loadingSettings}
          onReload={refreshCurrentTab}
        />
      )}

      {activeTab === 'gbp' && (
        <GbpOptimizationTab data={gbpData} loading={loadingGbp} onReload={refreshCurrentTab} />
      )}

      {/* Modales Interactives */}
      <SendReviewRequestModal
        open={openSendModal}
        onClose={() => setOpenSendModal(false)}
        onSuccess={refreshCurrentTab}
        reviewLinkSlug={overviewData?.settings?.reviewLinkSlug || orgSlug}
      />

      <NewTestimonialModal
        open={openNewTestimonialModal}
        onClose={() => setOpenNewTestimonialModal(false)}
        onSuccess={refreshCurrentTab}
      />

      <AiSummaryModal open={openAiSummaryModal} onClose={() => setOpenAiSummaryModal(false)} />

      <ReplyReviewModal
        review={replyReview}
        open={Boolean(replyReview)}
        onClose={() => setReplyReview(null)}
        onSuccess={refreshCurrentTab}
      />

      <CompetitorModal
        open={openCompetitorModal}
        onClose={() => setOpenCompetitorModal(false)}
        onSuccess={refreshCurrentTab}
      />

      <WidgetEmbedCodeModal
        widgetId={embedModalData?.id || null}
        widgetName={embedModalData?.name || 'Widget d’avis'}
        open={Boolean(embedModalData)}
        onClose={() => setEmbedModalData(null)}
      />
    </div>
  );
}
