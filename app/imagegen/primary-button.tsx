import type { ButtonHTMLAttributes } from 'react';
import styles from './primary-button.module.css';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: string;
}

export function PrimaryButton({ children, className, ...props }: PrimaryButtonProps) {
  const buttonClassName = [styles.button, className].filter(Boolean).join(' ');

  return (
    <button className={buttonClassName} type="button" {...props}>
      {children}
    </button>
  );
}
