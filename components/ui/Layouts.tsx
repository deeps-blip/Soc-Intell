import React from 'react';

export const Card: React.FC<{ children: React.ReactNode; className?: string; title?: string; icon?: React.ReactNode }> = ({ children, className = '', title, icon }) => (
  <div className={`bg-slate-800 border border-slate-700 rounded-lg shadow-lg overflow-hidden ${className}`}>
    {(title || icon) && (
      <div className="bg-slate-900/50 px-4 py-3 border-b border-slate-700 flex items-center gap-2">
        {icon && <span className="text-cyan-400">{icon}</span>}
        {title && <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">{title}</h3>}
      </div>
    )}
    <div className="p-5">{children}</div>
  </div>
);

export const Badge: React.FC<{ children: React.ReactNode; variant?: 'cyan' | 'red' | 'yellow' | 'slate' }> = ({ children, variant = 'slate' }) => {
  const colors = {
    cyan: 'bg-cyan-900/30 text-cyan-400 border-cyan-800',
    red: 'bg-red-900/30 text-red-400 border-red-800',
    yellow: 'bg-yellow-900/30 text-yellow-400 border-yellow-800',
    slate: 'bg-slate-700 text-slate-300 border-slate-600',
  };
  
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-mono border ${colors[variant]}`}>
      {children}
    </span>
  );
};

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  ...props 
}) => {
  const variants = {
    primary: "bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_15px_rgba(8,145,178,0.3)]",
    secondary: "bg-slate-700 hover:bg-slate-600 text-slate-200",
    danger: "bg-red-600 hover:bg-red-500 text-white"
  };

  return (
    <button 
      className={`px-4 py-2 rounded font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};