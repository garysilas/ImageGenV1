import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImageGenShell } from '../app/imagegen/imagegen-shell';
import { ResultFrame } from '../app/imagegen/result-frame';
import { DEFAULT_IMAGE_SIZE, type GenerationState } from '../lib/generation/types';

function stubSystemTheme(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation(() => ({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  );
}

async function renderShell() {
  const result = render(<ImageGenShell />);

  await act(async () => {
    await Promise.resolve();
  });

  return result;
}

describe('ImageGen design foundation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    stubSystemTheme(false);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('uses the system light theme before a manual choice and persists a manual theme choice', async () => {
    const user = userEvent.setup();
    const firstRender = await renderShell();
    expect(document.documentElement.classList.contains('theme-light')).toBe(true);

    const themeToggle = screen.getByRole('button', { name: 'Switch to dark theme' });
    expect(themeToggle.getAttribute('aria-pressed')).toBe('false');

    await user.click(themeToggle);

    expect(window.localStorage.getItem('imagegen-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('theme-light')).toBe(false);

    firstRender.unmount();
    await renderShell();

    expect(
      screen.getByRole('button', { name: 'Switch to light theme' }).getAttribute('aria-pressed')
    ).toBe('true');
  });

  it('fills the composer from an example chip without submitting', async () => {
    const user = userEvent.setup();
    await renderShell();
    const examplePrompt = 'A quiet glass cabin in a snow covered forest at blue hour';

    await user.click(screen.getByRole('button', { name: examplePrompt }));

    expect(
      (screen.getByLabelText('Describe the image you want to create') as HTMLTextAreaElement).value
    ).toBe(examplePrompt);
    expect((screen.getByRole('button', { name: 'Generate' }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it('keeps an invalid prompt visible and announces an inline error', async () => {
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.click(composer);
    await user.keyboard('   ');
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    expect((composer as HTMLTextAreaElement).value).toBe('   ');
    expect(screen.getByRole('alert').textContent).toBe('Prompt cannot be empty.');
    expect(composer.getAttribute('aria-invalid')).toBe('true');
    expect(composer.getAttribute('aria-describedby')).toBe('prompt-hint prompt-error');
  });

  it('clears the inline error when the user resumes editing the prompt', async () => {
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.click(screen.getByRole('button', { name: 'Generate' }));
    await user.type(composer, 'A fox in a sunlit meadow');

    expect(screen.queryByRole('alert')).toBeNull();
    expect(composer.getAttribute('aria-invalid')).toBe('false');
    expect(composer.getAttribute('aria-describedby')).toBe('prompt-hint');
  });

  it('submits a valid prompt with Command Enter and renders the loading state', async () => {
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'An orchard in morning fog');
    await user.keyboard('{Meta>}{Enter}{/Meta}');

    expect(screen.getByRole('status').textContent).toBe('Creating your image');
    expect((composer as HTMLTextAreaElement).disabled).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Creating image' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it('submits a valid prompt with Control Enter', async () => {
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'A lunar rover crossing a violet desert');
    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('exposes all controls in the shell to keyboard navigation', async () => {
    const user = userEvent.setup();
    await renderShell();

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Generate' }));
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', {
        name: 'A quiet glass cabin in a snow covered forest at blue hour',
      })
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', {
        name: 'A cinematic close up of a tomato plant after summer rain',
      })
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Switch to dark theme' })
    );
  });

  it('renders a generated result with descriptive alternative text', () => {
    const state: GenerationState = {
      status: 'success',
      result: {
        id: 'result-1',
        prompt: 'A softly lit studio portrait',
        options: { size: DEFAULT_IMAGE_SIZE },
        status: 'success',
        imageUrl: 'https://example.com/image.png',
        createdAt: '2026-08-13T00:00:00.000Z',
      },
    };

    render(<ResultFrame state={state} />);

    expect(screen.getByAltText('Generated image: A softly lit studio portrait')).toBeTruthy();
  });
});
