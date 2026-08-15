import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImageGenShell } from '../app/imagegen/imagegen-shell';
import { ResultFrame } from '../app/imagegen/result-frame';
import { GENERATION_FAILED_MESSAGE, MISSING_FAL_KEY_MESSAGE } from '../lib/generation/messages';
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

function successResponse(imageUrl = 'https://example.com/image.png') {
  return Response.json(
    {
      imageUrl,
      id: 'result-1',
      createdAt: '2026-08-14T00:00:00.000Z',
      options: { size: DEFAULT_IMAGE_SIZE },
    },
    { status: 200 }
  );
}

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status });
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
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {}))
    );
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
    expect(screen.getByRole('alert').textContent).toBe(
      'Please enter a prompt to generate an image.'
    );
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

  it('submits with Command Enter and disables generation controls while loading', async () => {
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
    expect(
      (
        screen.getByRole('button', {
          name: 'A quiet glass cabin in a snow covered forest at blue hour',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(
      (
        screen.getByRole('button', {
          name: 'A cinematic close up of a tomato plant after summer rain',
        }) as HTMLButtonElement
      ).disabled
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

  it('creates a new line with Enter alone instead of submitting', async () => {
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'First line{Enter}Second line');

    expect((composer as HTMLTextAreaElement).value).toBe('First line\nSecond line');
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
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

    render(<ResultFrame onRegenerate={() => {}} state={state} />);

    expect(screen.getByAltText('Generated image: A softly lit studio portrait')).toBeTruthy();
  });

  it('truncates the generated image alternative text prompt at 200 characters', () => {
    const longPrompt = 'a'.repeat(300);
    const state: GenerationState = {
      status: 'success',
      result: {
        id: 'result-1',
        prompt: longPrompt,
        options: { size: DEFAULT_IMAGE_SIZE },
        status: 'success',
        imageUrl: 'https://example.com/image.png',
        createdAt: '2026-08-13T00:00:00.000Z',
      },
    };

    render(<ResultFrame onRegenerate={() => {}} state={state} />);

    expect(screen.getByAltText(`Generated image: ${'a'.repeat(200)}`)).toBeTruthy();
  });
});

describe('ImageGen generation flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    stubSystemTheme(false);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('sends the trimmed prompt and renders the returned image', async () => {
    const fetchMock = vi.fn().mockResolvedValue(successResponse());
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, '  a red apple  ');
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    expect(await screen.findByAltText('Generated image: a red apple')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'a red apple' }),
    });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('does not send a request for an empty or overlong prompt', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.click(screen.getByRole('button', { name: 'Generate' }));
    expect(screen.getByRole('alert').textContent).toBe(
      'Please enter a prompt to generate an image.'
    );

    fireEvent.change(composer, { target: { value: 'a'.repeat(1001) } });
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    expect(screen.getByRole('alert').textContent).toBe('Prompt must be 1000 characters or fewer.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('regenerates with the preserved prompt and replaces the earlier image', async () => {
    let resolveSecond: ((response: Response) => void) | undefined;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(successResponse('https://example.com/first.png'))
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            resolveSecond = resolve;
          })
      );
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'a red apple');
    await user.click(screen.getByRole('button', { name: 'Generate' }));
    expect((await screen.findByRole('img')).getAttribute('src')).toBe(
      'https://example.com/first.png'
    );

    await user.click(screen.getByRole('button', { name: 'Regenerate' }));

    expect(screen.getByRole('status').textContent).toBe('Creating your image');
    expect(screen.queryByRole('img')).toBeNull();
    expect((composer as HTMLTextAreaElement).disabled).toBe(true);

    await act(async () => {
      resolveSecond?.(successResponse('https://example.com/second.png'));
    });

    expect((await screen.findByRole('img')).getAttribute('src')).toBe(
      'https://example.com/second.png'
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'a red apple' }),
    });
  });

  it('shows the retry message, preserves the prompt, and empties the frame on provider failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(GENERATION_FAILED_MESSAGE, 502));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'a red apple');
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    expect((await screen.findByRole('alert')).textContent).toBe(GENERATION_FAILED_MESSAGE);
    expect((composer as HTMLTextAreaElement).value).toBe('a red apple');
    expect(screen.getByText('Your image will appear here')).toBeTruthy();
    expect((composer as HTMLTextAreaElement).disabled).toBe(false);

    await user.type(composer, 's');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the setup message when generation is not configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(MISSING_FAL_KEY_MESSAGE, 502));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'a red apple');
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    expect((await screen.findByRole('alert')).textContent).toBe(MISSING_FAL_KEY_MESSAGE);
  });

  it('shows the retry message for a malformed success response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({}, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'a red apple');
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    expect((await screen.findByRole('alert')).textContent).toBe(GENERATION_FAILED_MESSAGE);
  });

  it('shows the retry message for a browser network failure', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('fetch failed'));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    await renderShell();
    const composer = screen.getByLabelText('Describe the image you want to create');

    await user.type(composer, 'a red apple');
    await user.click(screen.getByRole('button', { name: 'Generate' }));

    expect((await screen.findByRole('alert')).textContent).toBe(GENERATION_FAILED_MESSAGE);
  });
});
