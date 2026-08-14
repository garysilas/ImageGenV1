import styles from './example-prompt-chip.module.css';

interface ExamplePromptChipProps {
  children: string;
  disabled?: boolean;
  onSelect: (prompt: string) => void;
}

export function ExamplePromptChip({
  children,
  disabled = false,
  onSelect,
}: ExamplePromptChipProps) {
  return (
    <button
      className={styles.chip}
      disabled={disabled}
      onClick={() => onSelect(children)}
      type="button"
    >
      {children}
    </button>
  );
}
