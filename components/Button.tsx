
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'gold';
  isLoading?: boolean;
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  isLoading = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "px-4 py-2 rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 border shadow-lg active:scale-95";
  
  const variants = {
    primary: "bg-neutral-800 text-amber-400 border-amber-600/30 hover:border-amber-400 hover:bg-neutral-700",
    secondary: "bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white hover:border-neutral-600",
    danger: "bg-rose-950/40 text-rose-400 border-rose-900 hover:bg-rose-900 hover:text-white",
    success: "bg-emerald-950/40 text-emerald-400 border-emerald-900 hover:bg-emerald-900 hover:text-white",
    gold: "bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 text-neutral-950 border-amber-200 hover:brightness-110 shadow-amber-500/20"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
      ) : children}
    </button>
  );
};

export default Button;
