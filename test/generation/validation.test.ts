import { describe, expect, it } from 'vitest';
import { DEFAULT_IMAGE_SIZE } from '../../lib/generation/types';
import { validateGenerationRequest } from '../../lib/generation/validation';

describe('validateGenerationRequest', () => {
  it('accepts a valid prompt and applies the default size', () => {
    const result = validateGenerationRequest({ prompt: 'a red apple' });

    expect(result).toEqual({
      ok: true,
      prompt: 'a red apple',
      options: { size: DEFAULT_IMAGE_SIZE },
    });
  });

  it('accepts the supported size and trims the prompt', () => {
    const result = validateGenerationRequest({
      prompt: '  a red apple  ',
      options: { size: '1024x1024' },
    });

    expect(result).toEqual({
      ok: true,
      prompt: 'a red apple',
      options: { size: DEFAULT_IMAGE_SIZE },
    });
  });

  it('rejects a missing body', () => {
    const result = validateGenerationRequest(undefined);

    expect(result).toEqual({
      ok: false,
      error: 'Request body must be an object.',
    });
  });

  it('rejects a null body', () => {
    const result = validateGenerationRequest(null);

    expect(result).toEqual({
      ok: false,
      error: 'Request body must be an object.',
    });
  });

  it('rejects a non object body', () => {
    const result = validateGenerationRequest('not an object');

    expect(result).toEqual({
      ok: false,
      error: 'Request body must be an object.',
    });
  });

  it('rejects a missing prompt', () => {
    const result = validateGenerationRequest({});

    expect(result).toEqual({
      ok: false,
      error: 'Prompt must be a string.',
    });
  });

  it('rejects a non string prompt', () => {
    const result = validateGenerationRequest({ prompt: 123 });

    expect(result).toEqual({
      ok: false,
      error: 'Prompt must be a string.',
    });
  });

  it('rejects an empty prompt', () => {
    const result = validateGenerationRequest({ prompt: '' });

    expect(result).toEqual({
      ok: false,
      error: 'Please enter a prompt to generate an image.',
    });
  });

  it('rejects a whitespace only prompt', () => {
    const result = validateGenerationRequest({ prompt: '   ' });

    expect(result).toEqual({
      ok: false,
      error: 'Please enter a prompt to generate an image.',
    });
  });

  it('accepts a prompt of exactly 1000 characters', () => {
    const result = validateGenerationRequest({ prompt: 'a'.repeat(1000) });

    expect(result).toEqual({
      ok: true,
      prompt: 'a'.repeat(1000),
      options: { size: DEFAULT_IMAGE_SIZE },
    });
  });

  it('rejects a prompt longer than 1000 characters', () => {
    const result = validateGenerationRequest({ prompt: 'a'.repeat(1001) });

    expect(result).toEqual({
      ok: false,
      error: 'Prompt must be 1000 characters or fewer.',
    });
  });

  it('measures the length limit after trimming', () => {
    const result = validateGenerationRequest({ prompt: `  ${'a'.repeat(1000)}  ` });

    expect(result).toEqual({
      ok: true,
      prompt: 'a'.repeat(1000),
      options: { size: DEFAULT_IMAGE_SIZE },
    });
  });

  it('rejects an unsupported size', () => {
    const result = validateGenerationRequest({
      prompt: 'a red apple',
      options: { size: '512x512' },
    });

    expect(result).toEqual({
      ok: false,
      error: `Size must be one of the supported values: ${DEFAULT_IMAGE_SIZE}.`,
    });
  });

  it('rejects a size with extra whitespace', () => {
    const result = validateGenerationRequest({
      prompt: 'a red apple',
      options: { size: ' 1024x1024 ' },
    });

    expect(result).toEqual({
      ok: false,
      error: `Size must be one of the supported values: ${DEFAULT_IMAGE_SIZE}.`,
    });
  });

  it('rejects options that are not an object', () => {
    const result = validateGenerationRequest({
      prompt: 'a red apple',
      options: '1024x1024',
    });

    expect(result).toEqual({
      ok: true,
      prompt: 'a red apple',
      options: { size: DEFAULT_IMAGE_SIZE },
    });
  });

  it('rejects a non string size', () => {
    const result = validateGenerationRequest({
      prompt: 'a red apple',
      options: { size: 1024 },
    });

    expect(result).toEqual({
      ok: true,
      prompt: 'a red apple',
      options: { size: DEFAULT_IMAGE_SIZE },
    });
  });
});
