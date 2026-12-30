import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import styles from './Notice.module.css';

export interface NoticeProps {
  title?: string;
  tone?: 'neutral' | 'info' | 'success';
  icon?: ReactNode;
  children: ReactNode;
}

export function Notice({ title, tone = 'neutral', icon, children }: NoticeProps) {
  const cls = [styles.notice, tone !== 'neutral' ? styles[tone] : ''].filter(Boolean).join(' ');
  return (
    <div className={cls} role="note">
      <span className={styles.icon} aria-hidden="true">
        {icon ?? <Info size={16} strokeWidth={1.85} />}
      </span>
      <div className={styles.body}>
        {title && <span className={styles.title}>{title}</span>}
        <div>{children}</div>
      </div>
    </div>
  );
}
