import React from 'react';
import { useSensorData } from '../hooks/useSensorData';
import { Card } from '../components/Card';
import { Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

function Anomaly() {
  const { history, anomalyScore } = useSensorData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-2">
          <Activity className="text-primary" />
          ANOMALY DETECTION
        </h1>
        <p className="text-gray-500 text-sm mt-1 font-mono">
          // TREND ANALYSIS & PATTERN RECOGNITION
        </p>
      </div>

      {/* Current Score */}
      <Card>
        <div className="text-center">
          <p className="text-gray-400 text-sm font-mono mb-2">CURRENT ANOMALY SCORE</p>
          <p className={`text-6xl font-bold ${
            anomalyScore?.score >= 8 ? 'text-red-500' :
            anomalyScore?.score >= 5 ? 'text-yellow-500' :
            'text-green-500'
          }`}>
            {anomalyScore?.score?.toFixed(1) || '0.0'}
          </p>
          <p className="text-gray-500 text-sm font-mono mt-2">out of 10</p>
        </div>
      </Card>

      {/* Chart */}
      <Card>
        <h3 className="text-white font-mono text-sm mb-4">ANOMALY SCORE HISTORY</h3>
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="timestamp"
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                tickFormatter={(t) => new Date(t).toLocaleTimeString()}
              />
              <YAxis domain={[0, 10]} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
              <ReferenceLine y={8} stroke="#ef4444" strokeDasharray="3 3" label="Critical" />
              <ReferenceLine y={5} stroke="#fbbf24" strokeDasharray="3 3" label="Warning" />
              <ReferenceLine y={1} stroke="#60a5fa" strokeDasharray="3 3" label="Info" />
              <Line
                type="monotone"
                dataKey="anomalyScore"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export default Anomaly;
