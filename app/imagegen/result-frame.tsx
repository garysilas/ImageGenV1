import type { GenerationState } from '../../lib/generation/types';
import styles from './result-frame.module.css';

interface ResultFrameProps {
  state: GenerationState;
}

export function ResultFrame({ state }: ResultFrameProps) {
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
    return (
      <section aria-label="Generated image" className={styles.frame}>
        <img
          alt={`Generated image: ${state.result.prompt}`}
          className={styles.image}
          src={state.result.imageUrl}
        />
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
