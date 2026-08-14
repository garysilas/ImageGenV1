# ImageGen

ImageGen is a local, single user creative canvas for generating one image from a text prompt. It uses Next.js, the Vercel AI SDK, and fal.ai's `fal-ai/flux/schnell` image model.

## Features

- Generate a 1024 × 1024 image from a prompt of up to 1,000 characters
- Submit with the Generate button, Command Enter, or Control Enter
- See loading, validation, configuration, and provider failure states
- Regenerate an image from the same prompt
- Start from example prompts
- Switch between light and dark themes, with the selection saved locally
- Use accessible semantic controls, visible focus states, inline errors, and descriptive image alternative text

## Requirements

- Node.js 24 LTS, as specified in `.nvmrc`
- npm
- A fal.ai API key

## Setup

Install dependencies:

```bash
npm install
```

Create your local environment file and add a fal.ai key:

```bash
cp .env.local.example .env.local
```

Set `FAL_KEY` in `.env.local`. Create a key in the [fal.ai dashboard](https://fal.ai/dashboard/keys).

```dotenv
FAL_KEY=your_fal_ai_key
```

`FAL_KEY` is read only by the server side `POST /api/generate` route and is never sent to the browser. Without it, the app runs normally but generation explains how to configure the key.

## Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Enter a prompt, then select **Generate**. The generated image appears in the result frame. Use **Regenerate** to create another image from the same prompt.

## Quality checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

Browser coverage uses Playwright:

```bash
npx playwright test
```

## Architecture

ImageGen is a single Next.js 16 App Router application. The browser sends a same origin `POST /api/generate` request containing a validated prompt. The route validates the request, verifies `FAL_KEY`, requests one image from fal.ai through the Vercel AI SDK, and returns either image data or a JSON error response.

Generated results are kept in client memory only. Image history, accounts, persistence, downloads, and multiple providers are intentionally outside this first version.

## Project structure

```text
app/
  api/generate/       Server route for image generation
  imagegen/           ImageGen UI components and styles
lib/generation/       Shared types, validation, and messages
test/                 Vitest unit and component tests
e2e/                  Playwright browser tests
docs/specs/           Architecture and feature specifications
```
