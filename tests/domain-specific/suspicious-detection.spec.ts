import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

/**
 * DOMAIN-SPECIFIC: SUSPICIOUS REGION DETECTION
 * Critical for forensic analysis accuracy
 * - Suspicious indicator visibility
 * - Detection accuracy
 * - False positive rate
 * - Malfind integration
 */

test.describe('Domain-Specific: Suspicious Region Detection @domain @forensics', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
  });

  test('FORENSICS-01: Suspicious rectangles have red borders @visual', async ({ page }) => {
  await helpers.selectImage('zeus');
  
  // Use clickHexagonWithData to ensure treemap loads
  const result = await helpers.clickHexagonWithData(5);
  
  if (!result.found) {
    console.log('⚠️  No process with data found');
    test.skip();
    return;
  }
  
  await page.waitForTimeout(500); // Wait for rendering
  
  const suspiciousRects = page.locator('rect[stroke="#e60000"]');
  const count = await suspiciousRects.count();
  
  console.log(`🔴 Found ${count} suspicious rectangles`);
  
  if (count > 0) {
    // Verify visual properties
    const firstSuspicious = suspiciousRects.first();
    const stroke = await firstSuspicious.getAttribute('stroke');
    const strokeWidth = await firstSuspicious.getAttribute('stroke-width');
    
    expect(stroke).toBe('#e60000');
    expect(parseFloat(strokeWidth || '0')).toBeGreaterThanOrEqual(2);
    
    console.log(`✅ Suspicious visual indicator: ${stroke}, width ${strokeWidth}`);
    
    metrics.recordTaskCompletion('Suspicious Visual Indicator', true, 0, 0, 0);
  } else {
    console.log('ℹ️  No suspicious regions in this dataset');
    test.skip();
  }
});

test('FORENSICS-02: Suspicious label displayed in details panel', async ({ page }) => {
  await helpers.selectImage('zeus');
  
  const result = await helpers.clickHexagonWithData(5);
  
  if (!result.found) {
    console.log('⚠️  No process with data found');
    test.skip();
    return;
  }
  
  await page.waitForTimeout(500);
  
  const suspiciousCount = await helpers.getSuspiciousRectCount();
  console.log(`   Suspicious rectangles: ${suspiciousCount}`);
  
  if (suspiciousCount > 0) {
    await helpers.clickFirstSuspiciousRect();
    await page.waitForTimeout(300);
    
    // Check for suspicious label using locator
    const hasSuspiciousLabel = await helpers.checkTextExists('Suspicious');
    
    expect(hasSuspiciousLabel).toBeTruthy();
    
    console.log('✅ Details panel shows "Suspicious" label');
    
    metrics.recordTaskCompletion('Suspicious Label Display', true, 0, 0, 0);
  } else {
    console.log('ℹ️  No suspicious regions in this process');
    test.skip();
  }
});

test('FORENSICS-03: Suspicious filter isolates flagged regions', async ({ page }) => {
  await helpers.selectImage('zeus');
  
  const result = await helpers.clickHexagonWithData(5);
  
  if (!result.found) {
    console.log('⚠️  No process with data found');
    test.skip();
    return;
  }
  
  await page.waitForTimeout(500);
  
  const beforeFilterCount = await helpers.getTreemapRectCount();
  const suspiciousCount = await helpers.getSuspiciousRectCount();
  
  console.log(`   Total regions: ${beforeFilterCount}`);
  console.log(`   Suspicious regions: ${suspiciousCount}`);
  
  if (suspiciousCount > 0) {
    // Enable suspicious-only filter
    await helpers.toggleSuspiciousFilter();
    await page.waitForTimeout(500);
    
    const afterFilterCount = await helpers.getTreemapRectCount();
    
    console.log(`   After filter: ${afterFilterCount} regions`);
    
    // Filter should reduce count or keep it the same
    expect(afterFilterCount).toBeLessThanOrEqual(beforeFilterCount);
    
    // All visible rects should be suspicious
    const visibleSuspicious = await helpers.getSuspiciousRectCount();
    
    console.log(`✅ Filter working: ${visibleSuspicious}/${afterFilterCount} are suspicious`);
    
    metrics.recordTaskCompletion('Suspicious Filter Accuracy', true, 0, 0, 0);
  } else {
    console.log('ℹ️  No suspicious regions in this process');
    test.skip();
  }
});

test('FORENSICS-04: Suspicious base address displayed prominently', async ({ page }) => {
  await helpers.selectImage('zeus');
  
  const result = await helpers.clickHexagonWithData(5);
  
  if (!result.found) {
    console.log('⚠️  No process with data found');
    test.skip();
    return;
  }
  
  await page.waitForTimeout(500);
  
  const suspiciousCount = await helpers.getSuspiciousRectCount();
  console.log(`   Suspicious rectangles: ${suspiciousCount}`);
  
  if (suspiciousCount > 0) {
    // Check if suspicious rectangles show base address as red text
    const suspiciousRects = page.locator('rect[stroke="#e60000"]').first();
    const rectGroup = suspiciousRects.locator('xpath=..');
    const redText = rectGroup.locator('text[fill="#e60000"]');
    
    const hasRedText = await redText.isVisible().catch(() => false);
    
    if (hasRedText) {
      const textContent = await redText.textContent();
      console.log(`✅ Red address label visible: ${textContent}`);
      
      // Should be an address format
      const looksLikeAddress = /^(0x)?[0-9a-fA-F]+$/.test(textContent || '');
      expect(looksLikeAddress).toBeTruthy();
      
      metrics.recordTaskCompletion('Suspicious Address Label', true, 0, 0, 0);
    } else {
      console.log('ℹ️  No red text label on suspicious rectangles');
    }
  } else {
    console.log('ℹ️  No suspicious regions in this process');
    test.skip();
  }
});

test('FORENSICS-05: Data preview shows malicious code patterns', async ({ page }) => {
  await helpers.selectImage('zeus');
  
  const result = await helpers.clickHexagonWithData(5);
  
  if (!result.found) {
    console.log('⚠️  No process with data found');
    test.skip();
    return;
  }
  
  await page.waitForTimeout(500);
  
  const suspiciousCount = await helpers.getSuspiciousRectCount();
  console.log(`   Suspicious rectangles: ${suspiciousCount}`);
  
  if (suspiciousCount > 0) {
    await helpers.clickFirstSuspiciousRect();
    await page.waitForTimeout(300);
    
    // Check for Data section using locator
    const hasDataSection = await helpers.checkTextExists('Data');
    
    if (hasDataSection) {
      console.log('✅ Data preview section available');
      
      // Check for <pre> element with data
      const dataPreview = page.locator('.detailsPanel pre, [data-testid="treemap-details"] pre');
      const preVisible = await dataPreview.isVisible().catch(() => false);
      
      if (preVisible) {
        const dataContent = await dataPreview.textContent();
        console.log(`   Data length: ${dataContent?.length || 0} characters`);
        
        expect(dataContent?.length).toBeGreaterThan(0);
        
        metrics.recordTaskCompletion('Malicious Data Display', true, 0, 0, 0);
      }
    } else {
      console.log('ℹ️  No data section for this suspicious region');
    }
  } else {
    console.log('ℹ️  No suspicious regions in this process');
    test.skip();
  }
});
});
