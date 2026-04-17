import React from 'react';
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

export const Button = ({ children, isLoading, disabled, className, ...props }) => {
  return (
    <button 
      className={clsx('btn-primary', className)} 
      disabled={isLoading || disabled} 
      {...props}
    >
      {isLoading && <Loader2 className="spinner" size={20} />}
      {children}
    </button>
  );
};
