import { describe, expect, it } from 'vitest';
import { expectTypeOf } from 'vitest';
import {
  DEFAULT_IMAGE_SIZE,
  type GenerationErrorResponse,
  type GenerationOptions,
  type GenerationRequest,
  type GenerationResult,
  type GenerationState,
  type GenerationSuccessResponse,
  type ImageSize,
} from '../../lib/generation/types';

describe('generation types', () => {
  it('compiles a valid request with prompt and optional options', () => {
    const request: GenerationRequest = {
      prompt: 'a red apple on a wooden table',
      options: { size: '1024x1024' },
    };

    expect(request.prompt).toBe('a red apple on a wooden table');
    expect(request.options?.size).toBe('1024x1024');
  });

  it('compiles a request with no options', () => {
    const request: GenerationRequest = { prompt: 'a blue sky' };
    expect(request.options).toBeUndefined();
  });

  it('compiles a success response', () => {
    const response: GenerationSuccessResponse = {
      imageUrl: 'https://example.com/image.png',
      id: 'abc-123',
      createdAt: '2026-08-11T12:00:00.000Z',
      options: { size: DEFAULT_IMAGE_SIZE },
    };

    expect(response.options.size).toBe('1024x1024');
  });

  it('compiles an error response', () => {
    const response: GenerationErrorResponse = { error: 'Something went wrong.' };
    expect(response.error).toBe('Something went wrong.');
  });

  it('compiles a result record ready for a history list', () => {
    const result: GenerationResult = {
      id: 'abc-123',
      prompt: 'a red apple on a wooden table',
      options: { size: DEFAULT_IMAGE_SIZE },
      status: 'success',
      imageUrl: 'https://example.com/image.png',
      createdAt: '2026-08-11T12:00:00.000Z',
    };

    expect(result.status).toBe('success');
  });

  it('exhaustively handles every state variant', () => {
    const states: GenerationState[] = [
      { status: 'idle' },
      { status: 'loading', prompt: 'a cat', options: { size: DEFAULT_IMAGE_SIZE } },
      {
        status: 'success',
        result: {
          id: 'abc-123',
          prompt: 'a cat',
          options: { size: DEFAULT_IMAGE_SIZE },
          status: 'success',
          imageUrl: 'https://example.com/image.png',
          createdAt: '2026-08-11T12:00:00.000Z',
        },
      },
      {
        status: 'error',
        prompt: 'a cat',
        options: { size: DEFAULT_IMAGE_SIZE },
        error: 'failed',
      },
    ];

    const labels = states.map((state) => {
      switch (state.status) {
        case 'idle':
          return 'idle';
        case 'loading':
          return `loading: ${state.prompt}`;
        case 'success':
          return `success: ${state.result.imageUrl}`;
        case 'error':
          return `error: ${state.error}`;
        default:
          return state satisfies never;
      }
    });

    expect(labels).toEqual([
      'idle',
      'loading: a cat',
      'success: https://example.com/image.png',
      'error: failed',
    ]);
  });

  it('type checks the default image size', () => {
    expectTypeOf(DEFAULT_IMAGE_SIZE).toEqualTypeOf<ImageSize>();
    expectTypeOf<GenerationOptions>().toHaveProperty('size').toEqualTypeOf<ImageSize>();
  });
});
