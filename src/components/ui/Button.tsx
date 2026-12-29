import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

export type ButtonVariant =
  | 'primary'
  | 'accent'
  | 'secondary'
  | 'subtle'
  | 'ghost'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  active?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#1C1B19] text-[#F6F5F0] border border-[#1C1B19] shadow-[0_4px_14px_-3px_rgba(28,27,25,0.28)] hover:bg-[#2B2926]',
  accent:
    'bg-[#4A6B63] text-white border border-[#426059] shadow-[0_4px_14px_-3px_rgba(74,107,99,0.35)] hover:bg-[#3F5D56]',
  secondary:
    'bg-white text-[#1C1B19] border border-[#1C1B19]/10 shadow-[0_1px_2px_rgba(28,27,25,0.06),inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-[#FAF9F5]',
  subtle:
    'bg-[#ECEAE3] text-[#1C1B19] border border-[#1C1B19]/6 hover:bg-[#E3E0D7]',
  ghost:
    'bg-transparent text-[#5E5B54] border border-transparent hover:bg-[#ECEAE3]/70 hover:text-[#1C1B19]',
  danger:
    'bg-[#FDF2F2] text-[#C64B4B] border border-[#C64B4B]/20 hover:bg-[#FCE6E6]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-xl gap-1.5 font-medium',
  md: 'h-10 px-4 text-sm rounded-2xl gap-2 font-semibold',
  lg: 'h-12 px-5 text-sm sm:text-base rounded-2xl gap-2.5 font-semibold',
  icon: 'h-10 w-10 rounded-2xl justify-center p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'secondary',
      size = 'md',
      leftIcon,
      rightIcon,
      fullWidth = false,
      active = false,
      disabled,
      className = '',
      type = 'button',
      ...props
    },
    ref
  ) => {
    const activeRing = active
      ? 'ring-2 ring-[#4A6B63]/40 border-[#4A6B63] bg-[#E6F0ED]/60 text-[#1C1B19]'
      : '';

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={[
          'inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6B63]/45 disabled:opacity-45 disabled:pointer-events-none',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth ? 'w-full' : '',
          activeRing,
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {leftIcon && <span className="shrink-0">{leftIcon}</span>}
        {children && <span>{children}</span>}
        {rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
