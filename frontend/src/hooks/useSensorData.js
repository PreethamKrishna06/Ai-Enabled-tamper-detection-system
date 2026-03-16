import { useState, useEffect } from 'react';
import { useWebSocket } from './useWebSocket';

/**
 * Custom hook for managing real-time sensor data
 */
export function useSensorData() {
  const { lastMessage, connectionStatus } = useWebSocket();
  const [sensorData, setSensorData] = useState(null);
  const [anomalyScore, setAnomalyScore] = useState(null);
  const [history, setHistory] = useState([]);
  const maxHistorySize = 100;

  useEffect(() => {
    if (!lastMessage) return;

    switch (lastMessage.event) {
      case 'sensorData':
        setSensorData(lastMessage.data.reading);
        setAnomalyScore(lastMessage.data.anomalyScore);
        
        // Add to history
        setHistory(prev => {
          const newHistory = [...prev, {
            ...lastMessage.data.reading,
            anomalyScore: lastMessage.data.anomalyScore.score,
            timestamp: lastMessage.timestamp
          }];
          return newHistory.slice(-maxHistorySize);
        });
        break;

      case 'anomalyScore':
        setAnomalyScore(lastMessage.data);
        break;

      default:
        break;
    }
  }, [lastMessage]);

  return {
    sensorData,
    anomalyScore,
    history,
    connectionStatus
  };
}
