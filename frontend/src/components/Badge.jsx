import React from 'react';

const severityColors = {
  critical: 'bg-red-500/20 text-red-500 border-red-500/30',
  warning: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30',
  info: 'bg-blue-500/20 text-blue-500 border-blue-500/30',
  success: 'bg-green-500/20 text-green-500 border-green-500/30'
};

export function Badge({ severity, children, className = '' }) {
  const colorClass = severityColors[severity] || severityColors.info;
  
  return (
    <span className={`px-2 py-1 rounded text-xs font-mono border ${colorClass} ${className}`}>
      {children}
    </span>
  );
}
