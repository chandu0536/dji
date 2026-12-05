'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

export function useErpData() {
  const [clients, setClients] = useState([]);
  const [creators, setCreators] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [pendingOnboarding, setPendingOnboarding] = useState([]);
  const [clientRequests, setClientRequests] = useState([]);
  const [settings, setSettings] = useState({
    bufferDays: 25,
    hideInBufferByDefault: true,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.clients) setClients(data.clients);
        if (data.creators) setCreators(data.creators);
        if (data.campaigns) setCampaigns(data.campaigns);
        if (data.pendingOnboarding) setPendingOnboarding(data.pendingOnboarding);
        if (data.clientRequests) setClientRequests(data.clientRequests);
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // keep fallback state
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh(false);
    const isEditingField = () => {
      if (typeof document === 'undefined') return false;
      const tag = document.activeElement?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };
    const interval = setInterval(() => {
      if (
        (typeof document === 'undefined' || document.visibilityState === 'visible') &&
        !isEditingField()
      ) {
        refresh(false);
      }
    }, 10000);
    const onFocus = () => {
      if (!isEditingField()) refresh(false);
    };
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const creatorsMap = useMemo(() => {
    const map = {};
    creators.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [creators]);

  const patchCampaignsApi = useCallback(async (payload) => {
    const res = await fetch('/api/campaigns', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.campaigns) setCampaigns(data.campaigns);
      return data;
    }
    return null;
  }, []);

  return {
    clients,
    setClients,
    creators,
    setCreators,
    creatorsMap,
    campaigns,
    setCampaigns,
    pendingOnboarding,
    setPendingOnboarding,
    clientRequests,
    setClientRequests,
    settings,
    setSettings,
    loading,
    refreshing,
    refresh,
    patchCampaignsApi,
  };
}
