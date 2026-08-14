import { expect, test } from '@playwright/test';

test.describe('ImageGen design foundation', () => {
  test('moves from an example prompt to the loading canvas', async ({ page }) => {
    await page.route('**/api/generate', () => {
      // Never fulfills: the request stays in flight so the loading state persists.
    });
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    const examplePrompt = 'A quiet glass cabin in a snow covered forest at blue hour';

    await page.getByRole('button', { name: examplePrompt }).click();
    await expect(prompt).toHaveValue(examplePrompt);

    await page.getByRole('button', { name: 'Generate' }).click();

    await expect(page.getByRole('status')).toHaveText('Creating your image');
    await expect(prompt).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Creating image' })).toBeDisabled();
  });

  test('keeps an invalid prompt available with an accessible error', async ({ page }) => {
    await page.goto('/');

    const prompt = page.getByLabel('Describe the image you want to create');
    await prompt.fill('   ');
    await page.getByRole('button', { name: 'Generate' }).click();

    await expect(prompt).toHaveValue('   ');
    await expect(prompt).toHaveAttribute('aria-invalid', 'true');
    await expect(prompt).toHaveAttribute('aria-describedby', 'prompt-hint prompt-error');
    await expect(page.getByText('Please enter a prompt to generate an image.')).toBeVisible();
  });
});
