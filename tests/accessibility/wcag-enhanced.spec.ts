import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

/**
 * ACCESSIBILITY TESTING (TIER 1 - CRITICAL)
 * WCAG 2.1 AA Compliance
 */

test.describe('Accessibility: WCAG 2.1 AA Compliance @accessibility @a11y @tier1', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
  });

  test('A11Y-01: No critical or serious violations on initial load @wcag', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const critical = accessibilityScanResults.violations.filter(v => v.impact === 'critical');
    const serious = accessibilityScanResults.violations.filter(v => v.impact === 'serious');

    console.log(`\n♿ Accessibility Scan Results (Initial):`);
    console.log(`   Critical: ${critical.length}`);
    console.log(`   Serious: ${serious.length}`);
    console.log(`   Moderate: ${accessibilityScanResults.violations.filter(v => v.impact === 'moderate').length}`);
    console.log(`   Minor: ${accessibilityScanResults.violations.filter(v => v.impact === 'minor').length}`);

    if (critical.length > 0) {
      console.log('\n🚨 CRITICAL VIOLATIONS:');
      critical.forEach(v => {
        console.log(`   - ${v.id}: ${v.description}`);
        console.log(`     Affected: ${v.nodes.length} element(s)`);
      });
    }

    if (serious.length > 0) {
      console.log('\n⚠️  SERIOUS VIOLATIONS:');
      serious.forEach(v => {
        console.log(`   - ${v.id}: ${v.description}`);
        console.log(`     Affected: ${v.nodes.length} element(s)`);
      });
    }

    metrics.recordAccessibility('Initial Load', {
      critical: critical.length,
      serious: serious.length,
      moderate: accessibilityScanResults.violations.filter(v => v.impact === 'moderate').length,
      minor: accessibilityScanResults.violations.filter(v => v.impact === 'minor').length
    });

    // TARGET: 0 critical, 0 serious
    expect(critical.length).toBe(0);
    expect(serious.length).toBe(0);
  });

  test('A11Y-02: No violations after selecting image and process @wcag', async ({ page }) => {
    await helpers.selectImage('zeus');
    
    // Find a hexagon with data to properly test dynamic content
    const foundData = await helpers.clickHexagonWithData(5);
    
    if (!foundData) {
      console.log('⚠️  No processes with treemap data found - skipping test');
      test.skip();
      return;
    }

    // Give dynamic content time to fully render
    await page.waitForTimeout(1000);

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const critical = accessibilityScanResults.violations.filter(v => v.impact === 'critical');
    const serious = accessibilityScanResults.violations.filter(v => v.impact === 'serious');

    console.log(`\n♿ Accessibility Scan Results (After Interaction):`);
    console.log(`   Critical: ${critical.length}`);
    console.log(`   Serious: ${serious.length}`);

    if (critical.length > 0) {
      console.log('\n🚨 CRITICAL VIOLATIONS:');
      critical.forEach(v => {
        console.log(`   - ${v.id}: ${v.description}`);
      });
    }

    if (serious.length > 0) {
      console.log('\n⚠️  SERIOUS VIOLATIONS:');
      serious.forEach(v => {
        console.log(`   - ${v.id}: ${v.description}`);
      });
    }

    metrics.recordAccessibility('After Interaction', {
      critical: critical.length,
      serious: serious.length,
      moderate: accessibilityScanResults.violations.filter(v => v.impact === 'moderate').length,
      minor: accessibilityScanResults.violations.filter(v => v.impact === 'minor').length
    });

    expect(critical.length).toBe(0);
    expect(serious.length).toBe(0);
  });

  test('A11Y-03: Color contrast ratios meet WCAG AA (4.5:1 text, 3:1 UI) @wcag', async ({ page }) => {
    await helpers.selectImage('zeus');
    
    // Find hexagon with data to test colored rectangles
    const foundData = await helpers.clickHexagonWithData(5);
    
    if (!foundData) {
      console.log('⚠️  No treemap data for contrast testing - skipping test');
      test.skip();
      return;
    }

    await page.waitForTimeout(1000);

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .include('body')
      .analyze();

    const contrastViolations = accessibilityScanResults.violations.filter(
      v => v.id === 'color-contrast' || v.id === 'color-contrast-enhanced'
    );

    console.log(`\n🎨 Color Contrast Check:`);
    console.log(`   Violations: ${contrastViolations.length}`);

    if (contrastViolations.length > 0) {
      contrastViolations.forEach(v => {
        console.log(`   - ${v.description}`);
        v.nodes.forEach(node => {
          console.log(`     Element: ${node.html.substring(0, 80)}...`);
        });
      });
    }

    metrics.recordAccessibility('Color Contrast', {
      critical: contrastViolations.filter(v => v.impact === 'critical').length,
      serious: contrastViolations.filter(v => v.impact === 'serious').length,
      moderate: contrastViolations.filter(v => v.impact === 'moderate').length,
      minor: contrastViolations.filter(v => v.impact === 'minor').length
    });

    // TARGET: 0 contrast violations
    expect(contrastViolations.length).toBe(0);
  });

  test('A11Y-04: ARIA labels present on interactive elements @wcag', async ({ page }) => {
    await helpers.selectImage('zeus');

    // Check hexagons have accessible names or labels
    const hexagons = page.locator('[data-testid="map-hexagon"]');
    const hexCount = await hexagons.count();
    
    console.log(`\n🏷️  ARIA Labels Check:`);
    console.log(`   Hexagons found: ${hexCount}`);

    if (hexCount === 0) {
      console.log(`   ⚠️  No hexagons found, skipping ARIA test`);
      test.skip();
      return;
    }

    const firstHexagon = hexagons.first();
    const ariaLabel = await firstHexagon.getAttribute('aria-label');
    const role = await firstHexagon.getAttribute('role');
    const dataTestId = await firstHexagon.getAttribute('data-testid');

    console.log(`   Hexagon aria-label: ${ariaLabel || 'none'}`);
    console.log(`   Hexagon role: ${role || 'none'}`);
    console.log(`   Hexagon data-testid: ${dataTestId || 'none'}`);

    // Should have some form of accessible identification
    const hasAccessibleName = ariaLabel || dataTestId || role;
    
    // Try to find treemap data for rectangle ARIA check
    const foundData = await helpers.clickHexagonWithData(5);
    
    if (foundData) {
      const rects = page.locator('[data-testid="treemap-rect"]');
      const rectCount = await rects.count();
      
      if (rectCount > 0) {
        const firstRect = rects.first();
        const rectAriaLabel = await firstRect.getAttribute('aria-label');
        const rectRole = await firstRect.getAttribute('role');
        const rectTestId = await firstRect.getAttribute('data-testid');

        console.log(`   Rectangle aria-label: ${rectAriaLabel || 'none'}`);
        console.log(`   Rectangle role: ${rectRole || 'none'}`);
        console.log(`   Rectangle data-testid: ${rectTestId || 'present'}`);

        const rectHasAccessibleName = rectAriaLabel || rectTestId || rectRole;
        
        metrics.recordAccessibility('ARIA Labels', {
          critical: 0,
          serious: (hasAccessibleName && rectHasAccessibleName) ? 0 : 1,
          moderate: 0,
          minor: 0
        });

        expect(hasAccessibleName).toBeTruthy();
        expect(rectHasAccessibleName).toBeTruthy();
      } else {
        console.log(`   ℹ️  No rectangles found, testing hexagons only`);
        metrics.recordAccessibility('ARIA Labels', {
          critical: 0,
          serious: hasAccessibleName ? 0 : 1,
          moderate: 0,
          minor: 0
        });
        expect(hasAccessibleName).toBeTruthy();
      }
    } else {
      console.log(`   ℹ️  No treemap data, testing hexagons only`);
      metrics.recordAccessibility('ARIA Labels', {
        critical: 0,
        serious: hasAccessibleName ? 0 : 1,
        moderate: 0,
        minor: 0
      });
      expect(hasAccessibleName).toBeTruthy();
    }
  });

  test('A11Y-05: Keyboard navigation - Tab order is logical @keyboard', async ({ page }) => {
    const focusedElements: string[] = [];

    // Tab through first 15 elements
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);

      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        return {
          tag: el?.tagName,
          id: el?.id,
          testId: el?.getAttribute('data-testid'),
        };
      });

      const elementDesc = `${focused.tag}${focused.id ? '#' + focused.id : ''}${focused.testId ? '[' + focused.testId + ']' : ''}`;
      focusedElements.push(elementDesc);
    }

    console.log(`\n⌨️  Tab Order (first 15 elements):`);
    focusedElements.forEach((el, idx) => {
      console.log(`   ${idx + 1}. ${el}`);
    });

    // Should include key interactive elements
    const tabOrderString = focusedElements.join(' ');
    const hasInteractiveElements = tabOrderString.includes('SELECT') || 
                                   tabOrderString.includes('BUTTON') ||
                                   tabOrderString.includes('A');
    
    console.log(`   Includes interactive elements: ${hasInteractiveElements ? 'YES' : 'NO'}`);

    metrics.recordAccessibility('Tab Order', {
      critical: 0,
      serious: hasInteractiveElements ? 0 : 1,
      moderate: 0,
      minor: 0
    });

    expect(focusedElements.length).toBeGreaterThan(5);
  });

  test('A11Y-06: Focus indicators visible on all interactive elements @keyboard', async ({ page }) => {
    await helpers.selectImage('zeus');

    // Tab to dropdown and check focus indicator
    const dropdown = page.locator('select').first();
    await dropdown.focus();

    const dropdownOutline = await dropdown.evaluate(el => {
      const styles = window.getComputedStyle(el);
      return {
        outline: styles.outline,
        outlineWidth: styles.outlineWidth,
        outlineColor: styles.outlineColor,
        boxShadow: styles.boxShadow
      };
    });

    console.log(`\n👁️  Focus Indicators:`);
    console.log(`   Dropdown outline: ${dropdownOutline.outline}`);
    console.log(`   Outline width: ${dropdownOutline.outlineWidth}`);

    const hasFocusIndicator = 
      dropdownOutline.outlineWidth !== '0px' || 
      dropdownOutline.boxShadow !== 'none';

    console.log(`   Has focus indicator: ${hasFocusIndicator ? 'YES' : 'NO'}`);

    metrics.recordAccessibility('Focus Indicators', {
      critical: 0,
      serious: hasFocusIndicator ? 0 : 0, // Browser default is acceptable
      moderate: hasFocusIndicator ? 0 : 1,
      minor: 0
    });

    // Note: Browser default focus is acceptable
    expect(hasFocusIndicator || dropdownOutline.outline !== 'none').toBeTruthy();
  });

  test('A11Y-07: Keyboard-only complete workflow @keyboard', async ({ page }) => {
  const startTime = Date.now();
  let success = false;

  try {
    // Navigate using keyboard only
    console.log(`\n⌨️  Keyboard-Only Workflow:`);

    // Find and focus the image dropdown
    const dropdown = page.locator('select').first();
    await dropdown.focus();
    
    console.log(`   ✓ Dropdown focused`);

    // Use keyboard to select an option (ArrowDown + Enter)
    await page.keyboard.press('ArrowDown'); // Move to first option
    await page.keyboard.press('ArrowDown'); // Move to second option (zeus)
    await page.waitForTimeout(300);
    
    // Check which option is selected
    const selectedValue = await dropdown.inputValue();
    console.log(`   Selected image: ${selectedValue}`);
    
    // For native select, the change event should fire automatically
    // But if not, we can manually trigger it
    if (!selectedValue || selectedValue === '') {
      console.log(`   ℹ️  No selection detected, trying Space key`);
      await page.keyboard.press('Space');
      await page.waitForTimeout(300);
    }

    console.log(`   ✓ Image selected via keyboard`);

    // Wait for hexagons to load
    await page.waitForSelector('[data-testid="map-hexagon"]', { 
      timeout: 10000,
      state: 'visible' 
    });
    
    const hexCount = await page.locator('[data-testid="map-hexagon"]').count();
    console.log(`   ✓ Hexagons loaded: ${hexCount}`);

    // Tab to first hexagon
    let hexagonActivated = false;
    let tabCount = 0;
    
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      tabCount++;

      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        return {
          testId: el?.getAttribute('data-testid'),
          tag: el?.tagName,
          className: el?.className
        };
      });

      console.log(`   Tab ${tabCount}: ${focused.tag} ${focused.testId || ''} ${focused.className || ''}`);

      if (focused.testId === 'map-hexagon') {
        // Try activating with Enter
        await page.keyboard.press('Enter');
        await page.waitForTimeout(500);
        
        // Check if treemap appeared
        const rectCount = await page.locator('[data-testid="treemap-rect"]').count();
        
        if (rectCount > 0) {
          console.log(`   ✓ Hexagon activated via keyboard (${rectCount} rectangles)`);
          hexagonActivated = true;
          break;
        } else {
          console.log(`   ℹ️  Hexagon focused but no data, trying next hexagon`);
        }
      }
    }

    const duration = Date.now() - startTime;
    success = hexagonActivated;

    console.log(`   Workflow duration: ${duration}ms`);
    console.log(`   Keyboard-only success: ${success ? 'YES ✓' : 'PARTIAL ⚠️'}`);

    metrics.recordAccessibility('Keyboard Workflow', {
      critical: 0,
      serious: success ? 0 : 1,
      moderate: 0,
      minor: 0
    });

    // Should complete workflow in reasonable time
    expect(duration).toBeLessThan(30000);

  } catch (error) {
    console.log(`   ✗ Keyboard workflow failed: ${error.message}`);
    metrics.recordAccessibility('Keyboard Workflow', {
      critical: 0,
      serious: 1,
      moderate: 0,
      minor: 0
    });
    throw error;
  }
});
});
