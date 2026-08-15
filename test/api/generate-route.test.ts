import { generateImage } from 'ai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../app/api/generate/route';
import { GENERATION_FAILED_MESSAGE, MISSING_FAL_KEY_MESSAGE } from '../../lib/generation/messages';
import { DEFAULT_IMAGE_SIZE } from '../../lib/generation/types';

vi.mock('ai', () => ({
  generateImage: vi.fn(),
}));

const generateImageMock = vi.mocked(generateImage);

type GenerateImageResult = Awaited<ReturnType<typeof generateImage>>;

function mockGeneratedImage(): GenerateImageResult {
  return {
    image: {
      base64: 'aGVsbG8=',
      uint8Array: new Uint8Array([1, 2, 3]),
      mediaType: 'image/png',
    },
    images: [],
    warnings: [],
    usage: { imagesGenerated: 1 },
    responses: [],
  } as unknown as GenerateImageResult;
}

function postJson(body: string) {
  return POST(
    new Request('http://localhost/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
  );
}

describe('POST /api/generate', () => {
  beforeEach(() => {
    vi.stubEnv('FAL_KEY', 'test-fal-key');
    generateImageMock.mockReset();
    generateImageMock.mockResolvedValue(mockGeneratedImage());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns one image for a valid prompt', async () => {
    const response = await postJson(JSON.stringify({ prompt: '  a red apple  ' }));

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({
      imageUrl: 'data:image/png;base64,aGVsbG8=',
      id: expect.any(String),
      createdAt: expect.any(String),
      options: { size: DEFAULT_IMAGE_SIZE },
    });

    expect(generateImageMock).toHaveBeenCalledTimes(1);
    const call = generateImageMock.mock.calls[0][0];
    expect(call.prompt).toBe('a red apple');
    expect(call.size).toBe(DEFAULT_IMAGE_SIZE);
    expect(call.maxRetries).toBe(0);
    expect(call.abortSignal).toBeInstanceOf(AbortSignal);
    expect(call.model).toMatchObject({ modelId: 'fal-ai/flux/schnell' });
  });

  it('rejects malformed JSON with a 400', async () => {
    const response = await postJson('not json');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Request body must be valid JSON.' });
    expect(generateImageMock).not.toHaveBeenCalled();
  });

  it('rejects a missing prompt with a 400', async () => {
    const response = await postJson(JSON.stringify({}));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Prompt must be a string.' });
    expect(generateImageMock).not.toHaveBeenCalled();
  });

  it('rejects an empty prompt with a 400', async () => {
    const response = await postJson(JSON.stringify({ prompt: '   ' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Please enter a prompt to generate an image.',
    });
    expect(generateImageMock).not.toHaveBeenCalled();
  });

  it('rejects an overlong prompt with a 400', async () => {
    const response = await postJson(JSON.stringify({ prompt: 'a'.repeat(1001) }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Prompt must be 1000 characters or fewer.',
    });
    expect(generateImageMock).not.toHaveBeenCalled();
  });

  it('rejects an unsupported size with a 400', async () => {
    const response = await postJson(
      JSON.stringify({ prompt: 'a red apple', options: { size: '512x512' } })
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain(DEFAULT_IMAGE_SIZE);
    expect(generateImageMock).not.toHaveBeenCalled();
  });

  it('returns the setup message without calling the provider when FAL_KEY is missing', async () => {
    vi.stubEnv('FAL_KEY', '');

    const response = await postJson(JSON.stringify({ prompt: 'a red apple' }));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: MISSING_FAL_KEY_MESSAGE });
    expect(generateImageMock).not.toHaveBeenCalled();
  });

  it('returns a 502 without provider details when the provider fails', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    generateImageMock.mockRejectedValue(new Error('provider exploded with prompt: a red apple'));

    const response = await postJson(JSON.stringify({ prompt: 'a red apple' }));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: GENERATION_FAILED_MESSAGE });
    expect(consoleErrorSpy).toHaveBeenCalledWith('Image generation provider call failed:', 'Error');
    consoleErrorSpy.mockRestore();
  });

  it('returns a 502 when the provider call times out', async () => {
    generateImageMock.mockRejectedValue(
      new DOMException('The operation timed out', 'TimeoutError')
    );

    const response = await postJson(JSON.stringify({ prompt: 'a red apple' }));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: GENERATION_FAILED_MESSAGE });
  });
});
