import { expect, test } from '@playwright/test';

const PIXEL_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function successBody(imageUrl: string) {
  return {
    imageUrl,
    id: 'e2e-result',
    createdAt: '2026-08-14T00:00:00.000Z',
    options: { size: '1024x1024' },
  };
}

test.describe('ImageGen first real generation', () => {
  test('generates one image from a prompt and shows it in the result frame', async ({ page }) => {
    await page.route('**/api/generate', async (route) => {
      await route.fulfill({ status: 200, json: successBody(PIXEL_PNG_DATA_URL) });
    });
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    await prompt.fill('a red apple on a wooden table');
    await page.getByRole('button', { name: 'Generate' }).click();

    const image = page.getByAltText('Generated image: a red apple on a wooden table');
    await expect(image).toBeVisible();
    await expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible();
    await expect(prompt).toBeEnabled();
  });

  test('submits with Command Enter and keeps Enter as a new line', async ({ page }) => {
    let requestBody: string | null = null;
    await page.route('**/api/generate', async (route) => {
      requestBody = route.request().postData();
      await route.fulfill({ status: 200, json: successBody(PIXEL_PNG_DATA_URL) });
    });
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    await prompt.click();
    await prompt.pressSequentially('first line');
    await prompt.press('Enter');
    await prompt.pressSequentially('second line');

    await expect(prompt).toHaveValue('first line\nsecond line');

    await prompt.press('Meta+Enter');

    await expect(page.getByRole('img')).toBeVisible();
    expect(JSON.parse(requestBody ?? '{}')).toEqual({ prompt: 'first line\nsecond line' });
  });

  test('regenerates with the preserved prompt and replaces the image', async ({ page }) => {
    const requests: Array<string | null> = [];
    await page.route('**/api/generate', async (route) => {
      requests.push(route.request().postData());
      await route.fulfill({
        status: 200,
        json: successBody(`${PIXEL_PNG_DATA_URL}#${requests.length}`),
      });
    });
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    await prompt.fill('  a lighthouse in fog  ');
    await page.getByRole('button', { name: 'Generate' }).click();
    await expect(page.getByRole('img')).toBeVisible();

    await page.getByRole('button', { name: 'Regenerate' }).click();
    await expect(page.getByRole('status')).toHaveText('Creating your image');
    await expect(page.getByRole('img')).toBeVisible();

    expect(requests.map((body) => JSON.parse(body ?? '{}'))).toEqual([
      { prompt: 'a lighthouse in fog' },
      { prompt: 'a lighthouse in fog' },
    ]);
  });

  test('shows the retry message, keeps the prompt, and clears the frame on provider failure', async ({
    page,
  }) => {
    await page.route('**/api/generate', async (route) => {
      await route.fulfill({ status: 502, json: { error: 'Generation failed. Please try again.' } });
    });
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    await prompt.fill('a red apple');
    await page.getByRole('button', { name: 'Generate' }).click();

    await expect(page.locator('#prompt-error')).toHaveText('Generation failed. Please try again.');
    await expect(prompt).toHaveValue('a red apple');
    await expect(page.getByText('Your image will appear here')).toBeVisible();

    await prompt.fill('a red apple, revised');
    await expect(page.locator('#prompt-error')).toBeEmpty();
  });

  test('shows the setup message when the route is not configured', async ({ page }) => {
    await page.route('**/api/generate', async (route) => {
      await route.fulfill({
        status: 502,
        json: { error: 'Image generation is not configured. Set FAL_KEY and try again.' },
      });
    });
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    await prompt.fill('a red apple');
    await page.getByRole('button', { name: 'Generate' }).click();

    await expect(page.locator('#prompt-error')).toHaveText(
      'Image generation is not configured. Set FAL_KEY and try again.'
    );
  });

  test('shows a live character count while typing', async ({ page }) => {
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    await prompt.pressSequentially('apple');

    await expect(page.getByText('5/1000')).toBeVisible();
  });
});
