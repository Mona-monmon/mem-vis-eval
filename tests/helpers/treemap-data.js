// Helper utilities for treemap interactions (CommonJS)
// Ensures treemap container is visible and that data (rectangles) have loaded
// before running hover/click assertions.

const { expect } = require('@playwright/test');
const SEL = require('../selectors');

/**
 * Ensure the treemap container is visible (inside Process Memory or globally as fallback).
 * @param {import('@playwright/test').Page} page
 * @param {number} timeoutMs
 */
async function waitForTreemapContainerVisible(page, timeoutMs = 15000) {
  const memPanel = page.locator(SEL.PROCESS_MEMORY).first();
  const treemapInPanel = memPanel.locator(SEL.TREEMAP).first();

  try {
    await expect(treemapInPanel, `Treemap should be visible via ${SEL.TREEMAP}`).toBeVisible({
      timeout: timeoutMs,
    });
    return;
  } catch {
    const treemapGlobal = page.locator(SEL.TREEMAP).first();
    await expect(
      treemapGlobal,
      `Treemap should be visible via ${SEL.TREEMAP} (global)`
    ).toBeVisible({ timeout: timeoutMs });
  }
}

/**
 * Collect visible rectangle candidates with bounding boxes, largest area first.
 * @param {import('@playwright/test').Page} page
 * @param {number} maxScan
 * @returns {Promise<Array<{ idx: number, rect: import('@playwright/test').Locator, box: NonNullable<Awaited<ReturnType<import('@playwright/test').Locator['boundingBox']>>>, area: number }>>}
 */
async function findRectCandidates(page, maxScan = 200) {
  const rects = page.locator(SEL.TREEMAP_RECT);
  const count = await rects.count();
  const scan = Math.min(count, maxScan);

  const candidates = [];
  for (let i = 0; i < scan; i++) {
    const r = rects.nth(i);
    const visible = await r.isVisible().catch(() => false);
    const box = await r.boundingBox();
    if (visible && box && box.width > 0 && box.height > 0) {
      candidates.push({ idx: i, rect: r, box, area: box.width * box.height });
    }
  }
  candidates.sort((a, b) => b.area - a.area);
  return candidates;
}

/**
 * Wait until treemap has data (at least one reasonably sized rectangle). Returns candidates.
 * minArea is an area threshold to avoid tiny placeholder rects.
 * @param {import('@playwright/test').Page} page
 * @param {number} minArea
 * @param {number} timeoutMs
 * @param {number} pollIntervalMs
 */
async function waitForTreemapData(page, minArea = 100, timeoutMs = 15000, pollIntervalMs = 200) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const candidates = await findRectCandidates(page);
    if (candidates.length > 0 && candidates[0].area >= minArea) {
      return candidates;
    }
    await page.waitForTimeout(pollIntervalMs);
  }

  return [];
}

/**
 * Pick the largest visible rectangle as the interaction target.
 * @param {Array<{ idx: number, rect: import('@playwright/test').Locator, box: any, area: number }>} candidates
 */
function pickLargestRect(candidates) {
  if (!candidates || candidates.length === 0) return null;
  return candidates[0];
}

/**
 * Wait for the right-side static tooltip/details panel after clicking a rect.
 * Your tooltip sets data-testid="treemap-details" when staticMode=true.
 * @param {import('@playwright/test').Page} page
 * @param {number} timeoutMs
 * @returns {Promise<import('@playwright/test').Locator>}
 */
async function waitForDetailsPanel(page, timeoutMs = 10000) {
  const details = page
    .locator('[data-testid="treemap-details"], .detailsPanel, .treemap-page-details')
    .first();
  await expect(details, 'Details panel should appear after rectangle click').toBeVisible({
    timeout: timeoutMs,
  });
  return details;
}

module.exports = {
  waitForTreemapContainerVisible,
  findRectCandidates,
  waitForTreemapData,
  pickLargestRect,
  waitForDetailsPanel,
};
