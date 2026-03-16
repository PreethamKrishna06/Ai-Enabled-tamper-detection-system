import React from 'react';

export function Card({ children, className = '', ...props }) {
  return (
    <div 
      className={`glass-card p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
