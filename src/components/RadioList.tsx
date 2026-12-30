import styles from './RadioList.module.css';

export interface RadioOption<T extends string> {
  value: T;
  title: string;
  subtitle?: string;
  badge?: string;
}

export interface RadioListProps<T extends string> {
  value: T;
  options: readonly RadioOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  disabled?: boolean;
}

export function RadioList<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  disabled = false,
}: RadioListProps<T>) {
  return (
    <div className={styles.list} role="radiogroup" aria-label={ariaLabel}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          disabled={disabled}
          className={styles.option}
          onClick={() => onChange(opt.value)}
        >
          <span className={styles.left}>
            <span className={styles.radio} aria-hidden="true">
              <span className={styles.dot} />
            </span>
            <span className={styles.body}>
              <span className={styles.title}>{opt.title}</span>
              {opt.subtitle && <span className={styles.subtitle}>{opt.subtitle}</span>}
            </span>
          </span>
          {opt.badge && <span className={styles.badge}>{opt.badge}</span>}
        </button>
      ))}
    </div>
  );
}
