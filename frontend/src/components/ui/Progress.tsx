import React from 'react';

interface ProgressProps {
  value: number; // 0 to 100
  className?: string;
  colorClass?: string;
}

export const Progress: React.FC<ProgressProps> = ({ 
  value, 
  className = '',
  colorClass = "bg-indigo-600"
}) => {
  const percent = Math.min(Math.max(value, 0), 100);
  return (
    <div className={`w-full bg-gray-800 rounded-full h-2.5 overflow-hidden ${className}`}>
      <div 
        className={`h-full rounded-full transition-all duration-500 ease-out ${colorClass}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
};
