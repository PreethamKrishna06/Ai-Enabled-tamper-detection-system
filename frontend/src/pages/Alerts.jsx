import React, { useState } from 'react';
import { useAlerts } from '../hooks/useAlerts';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { AlertTriangle } from 'lucide-react';

function Alerts() {
  const { alerts, filterBySeverity, getStatistics } = useAlerts();
  const [severityFilter, setSeverityFilter] = useState('all');
  
  const filteredAlerts = filterBySeverity(severityFilter);
  const stats = getStatistics();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-2">
          <AlertTriangle className="text-primary" />
          ALERTS
        </h1>
        <p className="text-gray-500 text-sm mt-1 font-mono">
          // SECURITY EVENT MONITORING
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="text-center">
          <p className="text-gray-400 text-xs font-mono mb-1">TOTAL</p>
          <p className="text-2xl font-bold text-white">{stats.total}</p>
        </Card>
        <Card className="text-center">
          <p className="text-gray-400 text-xs font-mono mb-1">CRITICAL</p>
          <p className="text-2xl font-bold text-red-500">{stats.critical}</p>
        </Card>
        <Card className="text-center">
          <p className="text-gray-400 text-xs font-mono mb-1">WARNING</p>
          <p className="text-2xl font-bold text-yellow-500">{stats.warning}</p>
        </Card>
        <Card className="text-center">
          <p className="text-gray-400 text-xs font-mono mb-1">INFO</p>
          <p className="text-2xl font-bold text-blue-500">{stats.info}</p>
        </Card>
      </div>

      {/* Filter */}
      <Card>
        <div className="flex items-center gap-2">
          <span className="text-gray-400 text-sm font-mono">Filter:</span>
          {['all', 'critical', 'warning', 'info'].map((severity) => (
            <button
              key={severity}
              onClick={() => setSeverityFilter(severity)}
              className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
                severityFilter === severity
                  ? 'bg-primary text-white'
                  : 'bg-dark-700 text-gray-400 hover:text-white'
              }`}
            >
              {severity.toUpperCase()}
            </button>
          ))}
        </div>
      </Card>

      {/* Alerts List */}
      <div className="space-y-3">
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert) => (
            <Card key={alert.id} className={`${
              alert.severity === 'critical' ? 'border-red-500/30' :
              alert.severity === 'warning' ? 'border-yellow-500/30' :
              'border-blue-500/30'
            }`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge severity={alert.severity}>{alert.severity.toUpperCase()}</Badge>
                    <span className="text-xs text-gray-500 font-mono">
                      Score: {alert.score}/10
                    </span>
                    <span className="text-xs text-gray-500 font-mono">
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-white">{alert.message}</p>
                  {alert.sensorDetails && (
                    <div className="mt-2 text-xs text-gray-500 font-mono">
                      Weight: {alert.sensorDetails.weight}g | 
                      Seal: {alert.sensorDetails.sealStatus ? 'OK' : 'BROKEN'} | 
                      Tamper: {alert.sensorDetails.tamperFlag ? 'YES' : 'NO'}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))
        ) : (
          <Card>
            <div className="text-center text-gray-500 py-8">
              <p>No alerts to display</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export default Alerts;
