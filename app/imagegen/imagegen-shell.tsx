'use client';

import { useEffect, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { GENERATION_FAILED_MESSAGE, MISSING_FAL_KEY_MESSAGE } from '../../lib/generation/messages';
import {
  DEFAULT_IMAGE_SIZE,
  type GenerationOptions,
  type GenerationResult,
  type GenerationState,
} from '../../lib/generation/types';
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseSuccessResponse(body: unknown, prompt: string): GenerationResult | undefined {
  if (!isRecord(body) || !isRecord(body.options)) {
    return undefined;
  }

  const { imageUrl, id, createdAt } = body;
  const { size } = body.options;

  if (
    typeof imageUrl !== 'string' ||
    typeof id !== 'string' ||
    typeof createdAt !== 'string' ||
    size !== DEFAULT_IMAGE_SIZE ||
    imageUrl.length === 0
  ) {
    return undefined;
  }

  const options: GenerationOptions = { size };

  return {
    id,
    prompt,
    options,
    status: 'success',
    imageUrl,
    createdAt,
  };
}

function routeErrorMessage(body: unknown): string {
  if (isRecord(body) && body.error === MISSING_FAL_KEY_MESSAGE) {
    return MISSING_FAL_KEY_MESSAGE;
  }

  return GENERATION_FAILED_MESSAGE;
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

  async function requestGeneration(trimmedPrompt: string, options: GenerationOptions) {
    setState({ status: 'loading', prompt: trimmedPrompt, options });

    let response: Response;

    try {
      response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmedPrompt }),
      });
    } catch {
      setState({
        status: 'error',
        prompt: trimmedPrompt,
        options,
        error: GENERATION_FAILED_MESSAGE,
      });
      return;
    }

    let body: unknown;

    try {
      body = await response.json();
    } catch {
      body = undefined;
    }

    if (!response.ok) {
      setState({
        status: 'error',
        prompt: trimmedPrompt,
        options,
        error: routeErrorMessage(body),
      });
      return;
    }

    const result = parseSuccessResponse(body, trimmedPrompt);

    if (!result) {
      setState({
        status: 'error',
        prompt: trimmedPrompt,
        options,
        error: GENERATION_FAILED_MESSAGE,
      });
      return;
    }

    setState({ status: 'success', result });
  }

  function handleSubmit() {
    if (state.status === 'loading') {
      return;
    }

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

    void requestGeneration(validation.prompt, validation.options);
  }

  function handleRegenerate() {
    if (state.status !== 'success') {
      return;
    }

    void requestGeneration(state.result.prompt, state.result.options);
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
        <ResultFrame onRegenerate={handleRegenerate} state={state} />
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
