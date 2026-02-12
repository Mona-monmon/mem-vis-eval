// CommonJS helper to match existing tests that previously worked
const { expect } = require('@playwright/test');
const SEL = require('../selectors');

async function selectImageFromDbDropdown(page) {
  const dropdown = page.locator(SEL.DB_SELECT).first();
  await expect(dropdown, `Image dropdown should be visible via ${SEL.DB_SELECT}`).toBeVisible({ timeout: 15000 });

  // If native <select>, prefer selectOption for reliability
  const tag = await dropdown.evaluate(el => el.tagName.toLowerCase());
  if (tag === 'select') {
    const options = dropdown.locator('option');
    const count = await options.count();
    if (count < 2) {
      throw new Error('No selectable images found (need at least one non-placeholder option).');
    }
    await dropdown.selectOption({ index: 1 }); // first real option
    return;
  }

  // Custom dropdown fallback
  await dropdown.click();
  const option = page.locator(SEL.DB_OPTION).first();
  await expect(option, `At least one image option should be visible via ${SEL.DB_OPTION}`).toBeVisible({ timeout: 10000 });
  await option.click();
}

module.exports = { selectImageFromDbDropdown };
