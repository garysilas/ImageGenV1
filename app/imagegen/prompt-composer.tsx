import type { ChangeEventHandler, KeyboardEventHandler } from 'react';
import styles from './prompt-composer.module.css';

interface PromptComposerProps {
  disabled?: boolean;
  error?: string;
  onChange: ChangeEventHandler<HTMLTextAreaElement>;
  onKeyDown?: KeyboardEventHandler<HTMLTextAreaElement>;
  value: string;
}

export function PromptComposer({
  disabled = false,
  error,
  onChange,
  onKeyDown,
  value,
}: PromptComposerProps) {
  const errorId = 'prompt-error';
  const hintId = 'prompt-hint';

  return (
    <div className={styles.wrapper}>
      <label className={styles.label} htmlFor="generation-prompt">
        Describe the image you want to create
      </label>
      <div className={[styles.composer, error ? styles.error : ''].filter(Boolean).join(' ')}>
        <textarea
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          aria-invalid={Boolean(error)}
          className={styles.field}
          disabled={disabled}
          id="generation-prompt"
          onChange={onChange}
          onKeyDown={onKeyDown}
          placeholder="A quiet cabin under a sky full of stars"
          value={value}
        />
        <div className={styles.meta}>
          <span id={hintId}>Be specific about mood, subject, and setting.</span>
          <span>{value.length}/1000</span>
        </div>
      </div>
      <p
        aria-live="polite"
        className={styles.errorMessage}
        id={errorId}
        role={error ? 'alert' : undefined}
      >
        {error}
      </p>
    </div>
  );
}
