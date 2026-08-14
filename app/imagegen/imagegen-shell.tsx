'use client';

import { useEffect, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { DEFAULT_IMAGE_SIZE, type GenerationState } from '../../lib/generation/types';
import { validateGenerationRequest } from '../../lib/generation/validation';
import { ExamplePromptChip } from './example-prompt-chip';
import { PrimaryButton } from './primary-button';
import { PromptComposer } from './prompt-composer';
import { ResultFrame } from './result-frame';
import { ThemeToggle, type Theme } from './theme-toggle';
import styles from './imagegen-shell.module.css';

const THEME_STORAGE_KEY = 'imagegen-theme';
const EXAMPLE_PROMPTS = [
  'A quiet glass cabin in a snow covered forest at blue hour',
  'A cinematic close up of a tomato plant after summer rain',
] as const;

function getInitialTheme(): Theme {
  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);

  if (savedTheme === 'dark' || savedTheme === 'light') {
    return savedTheme;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ImageGenShell() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [prompt, setPrompt] = useState('');
  const [state, setState] = useState<GenerationState>({ status: 'idle' });

  useEffect(() => {
    queueMicrotask(() => setTheme(getInitialTheme()));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-light', theme === 'light');
  }, [theme]);

  function handleThemeToggle() {
    const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    setTheme(nextTheme);
  }

  function handlePromptChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setPrompt(event.target.value);

    if (state.status === 'error') {
      setState({ status: 'idle' });
    }
  }

  function handleSubmit() {
    const validation = validateGenerationRequest({ prompt });

    if (!validation.ok) {
      setState({
        status: 'error',
        prompt,
        options: { size: DEFAULT_IMAGE_SIZE },
        error: validation.error,
      });
      return;
    }

    setState({ status: 'loading', prompt: validation.prompt, options: validation.options });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      handleSubmit();
    }
  }

  const isLoading = state.status === 'loading';
  const error = state.status === 'error' ? state.error : undefined;

  return (
    <main className={styles.shell} id="main-content">
      <header className={styles.header}>
        <p className={styles.wordmark}>ImageGen</p>
      </header>
      <section aria-labelledby="workspace-heading" className={styles.workspace}>
        <div className={styles.workspaceHeading}>
          <p className={styles.eyebrow}>Creative canvas</p>
          <h1 id="workspace-heading">Turn a thought into an image.</h1>
          <p>Describe a scene, mood, or subject. Your generation will take center stage here.</p>
        </div>
        <ResultFrame state={state} />
        <PromptComposer
          disabled={isLoading}
          error={error}
          onChange={handlePromptChange}
          onKeyDown={handleKeyDown}
          value={prompt}
        />
        <PrimaryButton disabled={isLoading} onClick={handleSubmit}>
          {isLoading ? 'Creating image' : 'Generate'}
        </PrimaryButton>
        <section aria-label="Example prompts" className={styles.examples}>
          <p>Try a starting point</p>
          <ul>
            {EXAMPLE_PROMPTS.map((examplePrompt) => (
              <li key={examplePrompt}>
                <ExamplePromptChip disabled={isLoading} onSelect={setPrompt}>
                  {examplePrompt}
                </ExamplePromptChip>
              </li>
            ))}
          </ul>
        </section>
      </section>
      <aside className={styles.themeControl} aria-label="Theme settings">
        <ThemeToggle onToggle={handleThemeToggle} theme={theme} />
      </aside>
    </main>
  );
}
