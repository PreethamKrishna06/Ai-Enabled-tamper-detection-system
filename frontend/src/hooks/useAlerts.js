import { useState, useEffect } from 'react';
import { useWebSocket } from './useWebSocket';

/**
 * Custom hook for managing alerts
 */
export function useAlerts() {
  const { lastMessage } = useWebSocket();
  const [alerts, setAlerts] = useState([]);
  const maxAlertsSize = 100;

  useEffect(() => {
    if (!lastMessage) return;

    if (lastMessage.event === 'alert') {
      setAlerts(prev => {
        const newAlerts = [lastMessage.data, ...prev];
        return newAlerts.slice(0, maxAlertsSize);
      });
    }
  }, [lastMessage]);

  const filterBySeverity = (severity) => {
    if (!severity || severity === 'all') {
      return alerts;
    }
    return alerts.filter(alert => alert.severity === severity);
  };

  const getStatistics = () => {
    return {
      total: alerts.length,
      critical: alerts.filter(a => a.severity === 'critical').length,
      warning: alerts.filter(a => a.severity === 'warning').length,
      info: alerts.filter(a => a.severity === 'info').length
    };
  };

  return {
    alerts,
    filterBySeverity,
    getStatistics
  };
}
