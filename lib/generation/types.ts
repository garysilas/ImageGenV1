export const DEFAULT_IMAGE_SIZE = '1024x1024' as const;

export const PROMPT_MAX_LENGTH = 1000;

export type ImageSize = typeof DEFAULT_IMAGE_SIZE;

export type GenerationOptions = {
  size: ImageSize;
};

export type GenerationRequest = {
  prompt: string;
  options?: {
    size?: string;
  };
};

export type GenerationSuccessResponse = {
  imageUrl: string;
  id: string;
  createdAt: string;
  options: GenerationOptions;
};

export type GenerationErrorResponse = {
  error: string;
};

export type GenerationResult = {
  id: string;
  prompt: string;
  options: GenerationOptions;
  status: 'success';
  imageUrl: string;
  createdAt: string;
};

export type GenerationState =
  | { status: 'idle' }
  | { status: 'loading'; prompt: string; options: GenerationOptions }
  | { status: 'success'; result: GenerationResult }
  | { status: 'error'; prompt: string; options: GenerationOptions; error: string };
