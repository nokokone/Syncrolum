'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ReportsHeader, ReportTab } from './ReportsHeader';
import { OverviewTab } from './OverviewTab';
import { AdsTab } from './AdsTab';
import { AttributionTab } from './AttributionTab';
import { CallsTab } from './CallsTab';
import { AgentsTab } from './AgentsTab';
import { AppointmentsTab } from './AppointmentsTab';
import { ConnectAdModal } from './ConnectAdModal';

interface ReportsClientProps {
  initialOverviewData?: any;
}

export function ReportsClient({ initialOverviewData }: ReportsClientProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [datePreset, setDatePreset] = useState<'7d' | '30d' | '90d' | '1y' | 'custom'>('30d');

  // Compute default dates (last 30 days)
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().slice(0, 10);
  });

  const [data, setData] = useState<any>(initialOverviewData || null);
  const [loading, setLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Sample data toggles
  const [sampleGoogleAds, setSampleGoogleAds] = useState(true);
  const [sampleFacebookAds, setSampleFacebookAds] = useState(true);

  // Connect modal
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [connectProvider, setConnectProvider] = useState<'GOOGLE_ADS' | 'FACEBOOK_ADS'>(
    'GOOGLE_ADS',
  );

  // Attribution mode
  const [attributionMode, setAttributionMode] = useState<'SOURCE' | 'CONVERSION'>('SOURCE');

  const handleDatePresetChange = (preset: '7d' | '30d' | '90d' | '1y' | 'custom') => {
    setDatePreset(preset);
    const now = new Date();
    const e = now.toISOString().slice(0, 10);
    setEndDate(e);

    if (preset === '7d') {
      const s = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      setStartDate(s.toISOString().slice(0, 10));
    } else if (preset === '30d') {
      const s = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      setStartDate(s.toISOString().slice(0, 10));
    } else if (preset === '90d') {
      const s = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      setStartDate(s.toISOString().slice(0, 10));
    } else if (preset === '1y') {
      const s = new Date(now.getFullYear(), 0, 1);
      setStartDate(s.toISOString().slice(0, 10));
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let endpoint = '';
      const params = new URLSearchParams({
        startDate,
        endDate,
      });

      if (activeTab === 'overview') {
        endpoint = `/api/syncrolum/reports/overview?${params.toString()}`;
      } else if (activeTab === 'google-ads') {
        params.append('provider', 'GOOGLE_ADS');
        if (sampleGoogleAds) params.append('sample', 'true');
        endpoint = `/api/syncrolum/reports/ads?${params.toString()}`;
      } else if (activeTab === 'facebook-ads') {
        params.append('provider', 'FACEBOOK_ADS');
        if (sampleFacebookAds) params.append('sample', 'true');
        endpoint = `/api/syncrolum/reports/ads?${params.toString()}`;
      } else if (activeTab === 'attribution') {
        params.append('mode', attributionMode);
        endpoint = `/api/syncrolum/reports/attribution?${params.toString()}`;
      } else if (activeTab === 'calls') {
        endpoint = `/api/syncrolum/reports/calls?${params.toString()}`;
      } else if (activeTab === 'agents') {
        endpoint = `/api/syncrolum/reports/agents?${params.toString()}`;
      } else if (activeTab === 'appointments') {
        endpoint = `/api/syncrolum/reports/appointments?${params.toString()}`;
      }

      if (endpoint) {
        const res = await fetch(endpoint);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      }
    } catch (err) {
      console.error('Error fetching reports data:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, startDate, endDate, sampleGoogleAds, sampleFacebookAds, attributionMode]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams({
        tab: activeTab,
        startDate,
        endDate,
      });
      const url = `/api/syncrolum/reports/export?${params.toString()}`;
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `rapport-${activeTab}-${startDate}-${endDate}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
      }
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <ReportsHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        datePreset={datePreset}
        onDatePresetChange={handleDatePresetChange}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onExportCsv={handleExportCsv}
        isExporting={isExporting}
      />

      <main className="mx-auto max-w-7xl">
        {activeTab === 'overview' && <OverviewTab data={data} loading={loading} />}
        {activeTab === 'google-ads' && (
          <AdsTab
            provider="GOOGLE_ADS"
            data={data}
            loading={loading}
            onConnectClick={() => {
              setConnectProvider('GOOGLE_ADS');
              setIsConnectModalOpen(true);
            }}
            onToggleSample={setSampleGoogleAds}
            isSampleActive={sampleGoogleAds}
          />
        )}
        {activeTab === 'facebook-ads' && (
          <AdsTab
            provider="FACEBOOK_ADS"
            data={data}
            loading={loading}
            onConnectClick={() => {
              setConnectProvider('FACEBOOK_ADS');
              setIsConnectModalOpen(true);
            }}
            onToggleSample={setSampleFacebookAds}
            isSampleActive={sampleFacebookAds}
          />
        )}
        {activeTab === 'attribution' && (
          <AttributionTab
            data={data}
            loading={loading}
            mode={attributionMode}
            onModeChange={setAttributionMode}
          />
        )}
        {activeTab === 'calls' && <CallsTab data={data} loading={loading} />}
        {activeTab === 'agents' && <AgentsTab data={data} loading={loading} />}
        {activeTab === 'appointments' && <AppointmentsTab data={data} loading={loading} />}
      </main>

      <ConnectAdModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
        defaultProvider={connectProvider}
        onConnected={fetchData}
      />
    </div>
  );
}
