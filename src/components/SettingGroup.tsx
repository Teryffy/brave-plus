import type { ReactNode } from 'react';
import styles from './SettingGroup.module.css';

export interface SettingGroupProps {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
}

export function SettingGroup({ title, aside, children }: SettingGroupProps) {
  return (
    <section className={styles.group}>
      {(title || aside) && (
        <div className={styles.header}>
          {title ? <h3 className={styles.title}>{title}</h3> : <span />}
          {aside}
        </div>
      )}
      <div className={styles.card}>{children}</div>
    </section>
  );
}

export interface SettingRowProps {
  label: string;
  description?: string;
  icon?: ReactNode;
  control?: ReactNode;
  stacked?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

export function SettingRow({
  label,
  description,
  icon,
  control,
  stacked = false,
  disabled = false,
  children,
}: SettingRowProps) {
  const rowClass = [
    styles.row,
    stacked ? styles.rowStacked : '',
    disabled ? styles.rowDisabled : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rowClass}>
      <div className={styles.rowMeta}>
        {icon && (
          <span className={styles.iconBox} aria-hidden="true">
            {icon}
          </span>
        )}
        <div className={styles.text}>
          <span className={styles.label}>{label}</span>
          {description && <span className={styles.description}>{description}</span>}
        </div>
      </div>
      {control && <div className={styles.control}>{control}</div>}
      {children}
    </div>
  );
}
