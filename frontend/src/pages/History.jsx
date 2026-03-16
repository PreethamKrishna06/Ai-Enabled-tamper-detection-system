import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { Card } from '../components/Card';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { History as HistoryIcon } from 'lucide-react';

function History() {
  const [history, setHistory] = useState([]);
  const { get, loading } = useApi();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const result = await get('/api/history?limit=50');
    if (result.success) {
      setHistory(result.data.data || []);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-2">
          <HistoryIcon className="text-primary" />
          HISTORY
        </h1>
        <p className="text-gray-500 text-sm mt-1 font-mono">
          // HISTORICAL DATA ANALYSIS
        </p>
      </div>

      <Card>
        {loading ? (
          <div className="py-12">
            <LoadingSpinner />
          </div>
        ) : history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="text-left py-3 px-4 text-gray-400 font-mono">TIMESTAMP</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-mono">WEIGHT</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-mono">SEAL</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-mono">TAMPER</th>
                  <th className="text-left py-3 px-4 text-gray-400 font-mono">SCORE</th>
                </tr>
              </thead>
              <tbody>
                {history.map((record, idx) => (
                  <tr key={idx} className="border-b border-dark-800 hover:bg-dark-800/50">
                    <td className="py-3 px-4 text-gray-300 font-mono text-xs">
                      {new Date(record.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-white">{record.weight?.toFixed(1)}g</td>
                    <td className="py-3 px-4">
                      <span className={record.hall === 0 ? 'text-green-500' : 'text-red-500'}>
                        {record.hall === 0 ? 'SEALED' : 'OPEN'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={record.tamper === 'TAMPER' ? 'text-red-500' : 'text-green-500'}>
                        {record.tamper}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`font-bold ${
                        record.anomalyScore >= 8 ? 'text-red-500' :
                        record.anomalyScore >= 5 ? 'text-yellow-500' :
                        'text-green-500'
                      }`}>
                        {record.anomalyScore?.toFixed(1) || '0.0'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center text-gray-500 py-12">
            <p>No historical data available</p>
          </div>
        )}
      </Card>
    </div>
  );
}

export default History;
