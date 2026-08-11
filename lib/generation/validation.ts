import {
  DEFAULT_IMAGE_SIZE,
  type GenerationErrorResponse,
  type GenerationOptions,
  type ImageSize,
} from './types';

const ALLOWED_SIZES: readonly ImageSize[] = [DEFAULT_IMAGE_SIZE];

export type ValidationResult =
  | { ok: true; prompt: string; options: GenerationOptions }
  | { ok: false; error: GenerationErrorResponse['error'] };

export function validateGenerationRequest(input: unknown): ValidationResult {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: 'Request body must be an object.' };
  }

  const { prompt, options } = input as { prompt: unknown; options?: unknown };

  if (typeof prompt !== 'string') {
    return { ok: false, error: 'Prompt must be a string.' };
  }

  const trimmedPrompt = prompt.trim();

  if (trimmedPrompt.length === 0) {
    return { ok: false, error: 'Prompt cannot be empty.' };
  }

  const requestedSize =
    typeof options === 'object' &&
    options !== null &&
    typeof (options as { size?: unknown }).size === 'string'
      ? (options as { size: string }).size
      : undefined;

  const matchedSize = ALLOWED_SIZES.find((allowed) => allowed === requestedSize);

  if (requestedSize !== undefined && matchedSize === undefined) {
    return {
      ok: false,
      error: `Size must be one of the supported values: ${ALLOWED_SIZES.join(', ')}.`,
    };
  }

  const size: ImageSize = matchedSize ?? DEFAULT_IMAGE_SIZE;

  return {
    ok: true,
    prompt: trimmedPrompt,
    options: { size },
  };
}
