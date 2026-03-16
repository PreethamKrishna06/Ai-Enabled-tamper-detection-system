import React from 'react';
import { useSensorData } from '../hooks/useSensorData';
import { useAlerts } from '../hooks/useAlerts';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Shield, AlertTriangle, Activity, Zap, Gauge } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

function Dashboard() {
  const { sensorData, anomalyScore, history, connectionStatus } = useSensorData();
  const { alerts } = useAlerts();

  const getRiskLevel = (score) => {
    if (!score) return 'UNKNOWN';
    if (score < 3) return 'SAFE';
    if (score < 6) return 'CAUTION';
    if (score < 8) return 'ELEVATED';
    return 'CRITICAL';
  };

  const getRiskColor = (score) => {
    if (!score) return 'text-gray-500';
    if (score < 3) return 'text-green-500';
    if (score < 6) return 'text-yellow-500';
    if (score < 8) return 'text-orange-500';
    return 'text-red-500';
  };

  const recentAlerts = alerts.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-2">
            <Shield className="text-primary" />
            DASHBOARD
          </h1>
          <p className="text-gray-500 text-sm mt-1 font-mono">
            // REAL-TIME PACKAGE INTEGRITY MONITORING
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`px-3 py-1 rounded-full text-xs font-mono flex items-center gap-2 ${
            connectionStatus === 'connected'
              ? 'bg-green-500/20 text-green-500 border border-green-500/30'
              : 'bg-red-500/20 text-red-500 border border-red-500/30'
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`} />
            ESP32 {connectionStatus === 'connected' ? 'ONLINE' : 'OFFLINE'}
          </div>
        </div>
      </div>

      {/* Alert Banner */}
      {recentAlerts.length > 0 && recentAlerts[0].severity === 'critical' && (
        <Card className="border-red-500/30 bg-red-500/10">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-red-500 shrink-0" size={20} />
            <div>
              <p className="text-red-500 font-mono text-sm font-bold">CRITICAL ALERT</p>
              <p className="text-red-400 text-sm mt-1">{recentAlerts[0].message}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-primary/50 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm font-mono mb-1">PACKAGE WEIGHT</p>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-white">
                  {sensorData?.weight?.toFixed(1) || '---'}
                </span>
                <span className="text-gray-500 text-sm">g</span>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-primary/20">
              <Zap className="text-primary" size={24} />
            </div>
          </div>
        </Card>

        <Card className="hover:border-primary/50 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm font-mono mb-1">SEAL STATUS</p>
              <div className="flex items-baseline gap-1">
                <span className={`text-3xl font-bold ${
                  sensorData?.hall === 0 ? 'text-green-500' : 'text-red-500'
                }`}>
                  {sensorData ? (sensorData.hall === 0 ? 'SEALED' : 'OPEN') : '---'}
                </span>
              </div>
            </div>
            <div className={`p-3 rounded-lg ${
              sensorData?.hall === 0 ? 'bg-green-500/20' : 'bg-red-500/20'
            }`}>
              <Shield className={sensorData?.hall === 0 ? 'text-green-500' : 'text-red-500'} size={24} />
            </div>
          </div>
        </Card>

        <Card className="hover:border-primary/50 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm font-mono mb-1">MOTION</p>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-white">
                  {sensorData ? Math.sqrt(
                    (sensorData.ax/16384)**2 + 
                    (sensorData.ay/16384)**2 + 
                    (sensorData.az/16384)**2
                  ).toFixed(3) : '---'}
                </span>
                <span className="text-gray-500 text-sm">g</span>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-blue-500/20">
              <Activity className="text-blue-500" size={24} />
            </div>
          </div>
        </Card>

        <Card className="hover:border-primary/50 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-sm font-mono mb-1">ANOMALY SCORE</p>
              <div className="flex items-baseline gap-1">
                <span className={`text-3xl font-bold ${getRiskColor(anomalyScore?.score)}`}>
                  {anomalyScore?.score?.toFixed(1) || '0.0'}
                </span>
                <span className="text-gray-500 text-sm">/10</span>
              </div>
              <p className={`text-xs font-mono mt-1 ${getRiskColor(anomalyScore?.score)}`}>
                {getRiskLevel(anomalyScore?.score)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-primary/20">
              <Gauge className="text-primary" size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weight Chart */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-mono text-sm">WEIGHT HISTORY (g)</h3>
            <div className="text-xs text-gray-500 font-mono">Last {history.length} readings</div>
          </div>
          <div className="h-64">
            {history.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis 
                    dataKey="timestamp" 
                    tick={{ fill: '#9CA3AF', fontSize: 12 }}
                    tickFormatter={(t) => new Date(t).toLocaleTimeString()}
                  />
                  <YAxis tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1F2937',
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    stroke="#f59e0b"
                    fill="url(#weightGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                <LoadingSpinner />
              </div>
            )}
          </div>
        </Card>

        {/* Recent Alerts */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-mono text-sm">RECENT ALERTS</h3>
            <Badge severity="info">{alerts.length} total</Badge>
          </div>
          <div className="space-y-2">
            {recentAlerts.length > 0 ? (
              recentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border ${
                    alert.severity === 'critical' ? 'bg-red-500/10 border-red-500/30' :
                    alert.severity === 'warning' ? 'bg-yellow-500/10 border-yellow-500/30' :
                    'bg-blue-500/10 border-blue-500/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge severity={alert.severity}>{alert.severity.toUpperCase()}</Badge>
                        <span className="text-xs text-gray-500 font-mono">
                          Score: {alert.score}/10
                        </span>
                      </div>
                      <p className="text-sm text-gray-300">{alert.message}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-8">
                <p className="text-sm">No alerts yet</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default Dashboard;
