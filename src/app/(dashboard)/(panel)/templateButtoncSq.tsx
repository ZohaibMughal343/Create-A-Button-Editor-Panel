import { cn } from '@/lib/utils';
import React from 'react';

interface ButtonProps extends React.HTMLAttributes<HTMLDivElement> {
  imgSrc: string;
  className?: string;
  dark?: boolean;
}

export const TemplateButtonSq: React.FC<ButtonProps> = ({ imgSrc, className, dark = false, ...props }) => {
  return (
    <div
      className={cn(
        'relative pointer-events-none z-50 overflow-hidden',
        className
      )}
      {...props}
    >
      <img
        src={dark ? '/square_shape.png' : '/square_shape.png'}
        className='pointer-events-none z-50 select-none w-full'
        alt='phone image'
      />

      <div className='absolute overflow-hidden -z-10 inset-0'>
        <img
          className='object-cover object-center min-w-full h-full'
          src={imgSrc}
          alt='overlaying phone image'
        />
      </div>
    </div>
  );
};
