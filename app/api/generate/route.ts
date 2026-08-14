import { generateImage } from 'ai';
import { fal } from '@ai-sdk/fal';
import {
  GENERATION_FAILED_MESSAGE,
  MISSING_FAL_KEY_MESSAGE,
} from '../../../lib/generation/messages';
import type {
  GenerationErrorResponse,
  GenerationSuccessResponse,
} from '../../../lib/generation/types';
import { validateGenerationRequest } from '../../../lib/generation/validation';

const PROVIDER_TIMEOUT_MS = 30_000;

function jsonError(status: 400 | 502, error: string) {
  const body: GenerationErrorResponse = { error };
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'Request body must be valid JSON.');
  }

  const validation = validateGenerationRequest(body);

  if (!validation.ok) {
    return jsonError(400, validation.error);
  }

  if (!process.env.FAL_KEY) {
    return jsonError(502, MISSING_FAL_KEY_MESSAGE);
  }

  try {
    const { image } = await generateImage({
      model: fal.image('fal-ai/flux/schnell'),
      prompt: validation.prompt,
      size: validation.options.size,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });

    const response: GenerationSuccessResponse = {
      imageUrl: `data:${image.mediaType};base64,${image.base64}`,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      options: validation.options,
    };

    return Response.json(response);
  } catch (error) {
    console.error('Image generation provider call failed:', {
      name: error instanceof Error ? error.name : 'unknown error',
      statusCode: (error as { statusCode?: number } | null)?.statusCode,
    });
    return jsonError(502, GENERATION_FAILED_MESSAGE);
  }
}
