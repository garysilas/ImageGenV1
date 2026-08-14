import type { GenerationState } from '../../lib/generation/types';
import styles from './result-frame.module.css';

const ALT_PROMPT_MAX_LENGTH = 200;

interface ResultFrameProps {
  onRegenerate: () => void;
  state: GenerationState;
}

export function ResultFrame({ onRegenerate, state }: ResultFrameProps) {
  if (state.status === 'loading') {
    return (
      <section aria-label="Generated image" className={styles.frame}>
        <div aria-hidden="true" className={styles.loadingBlock} />
        <div className={styles.copy}>
          <strong>Creating your image</strong>
          <span>It takes a little moment.</span>
        </div>
        <span className="sr-only" role="status">
          Creating your image
        </span>
      </section>
    );
  }

  if (state.status === 'success') {
    const altPrompt = state.result.prompt.slice(0, ALT_PROMPT_MAX_LENGTH);

    return (
      <section aria-label="Generated image" className={styles.frame}>
        <div className={styles.result}>
          <img
            alt={`Generated image: ${altPrompt}`}
            className={styles.image}
            src={state.result.imageUrl}
          />
          <button className={styles.regenerate} onClick={onRegenerate} type="button">
            Regenerate
          </button>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Generated image" className={styles.frame}>
      <div className={styles.copy}>
        <strong>Your image will appear here</strong>
        <span>Start with a prompt, then generate.</span>
      </div>
    </section>
  );
}
