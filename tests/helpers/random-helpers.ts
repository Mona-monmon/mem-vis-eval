// tests/helpers/random-helpers.ts

import { Page } from '@playwright/test';

/**
 * Get all available images from the dropdown
 */
export async function getAvailableImages(page: Page): Promise<string[]> {
  const dropdown = page.locator('select').first();
  const options = await dropdown.locator('option').all();
  
  const images: string[] = [];
  for (const option of options) {
    const value = await option.getAttribute('value');
    if (value && value !== '') {
      images.push(value);
    }
  }
  
  return images;
}

/**
 * Select a random image from the dropdown
 */
export async function selectRandomImage(page: Page): Promise<string> {
  const images = await getAvailableImages(page);
  
  if (images.length === 0) {
    throw new Error('No images available in dropdown');
  }
  
  const randomImage = images[Math.floor(Math.random() * images.length)];
  
  await page.locator('select').first().selectOption(randomImage);
  
  return randomImage;
}

/**
 * Get a random hexagon that has data (treemap)
 */
export async function getRandomHexagonWithData(page: Page, maxAttempts: number = 10): Promise<number | null> {
  const hexagons = page.locator('[data-testid="map-hexagon"]');
  const hexCount = await hexagons.count();
  
  if (hexCount === 0) {
    return null;
  }
  
  // Try random hexagons up to maxAttempts
  const attempted = new Set<number>();
  
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const randomIndex = Math.floor(Math.random() * hexCount);
    
    if (attempted.has(randomIndex)) {
      continue; // Skip if already tried
    }
    attempted.add(randomIndex);
    
    const hexagon = hexagons.nth(randomIndex);
    await hexagon.click();
    await page.waitForTimeout(500);
    
    // Check if treemap appeared
    const rectCount = await page.locator('[data-testid="treemap-rect"]').count();
    
    if (rectCount > 0) {
      return randomIndex;
    }
  }
  
  return null; // No hexagon with data found
}

/**
 * Get a random hexagon (any index)
 */
export async function getRandomHexagonIndex(page: Page): Promise<number | null> {
  const hexagons = page.locator('[data-testid="map-hexagon"]');
  const hexCount = await hexagons.count();
  
  if (hexCount === 0) {
    return null;
  }
  
  return Math.floor(Math.random() * hexCount);
}
