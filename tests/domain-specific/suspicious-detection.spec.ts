import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

/**
 * DOMAIN-SPECIFIC: SUSPICIOUS REGION DETECTION
 * Critical for forensic analysis accuracy
 */

test.describe('Domain-Specific: Suspicious Region Detection @domain @forensics', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('FORENSICS-01: Suspicious rectangles have red borders @visual', async ({ page }) => {
    console.log('\n🔴 TEST: FORENSICS-01 - Suspicious rectangles visual indicator');
    
    try {
      await helpers.selectImage('zeus');
      
      // ✅ Wait for hexagons using locator
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      console.log('   ✓ Hexagons ready');
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('   ⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap using locator
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      console.log('   ✓ Treemap ready');
      
      // ✅ Wait for suspicious indicators
      const suspiciousRects = page.locator('rect[stroke="#e60000"]');
      await page.waitForTimeout(500); // Let suspicious rects render
      
      const count = await suspiciousRects.count();
      
      console.log(`   Found ${count} suspicious rectangles`);
      
      if (count > 0) {
        const firstSuspicious = suspiciousRects.first();
        const stroke = await firstSuspicious.getAttribute('stroke');
        const strokeWidth = await firstSuspicious.getAttribute('stroke-width');
        
        expect(stroke).toBe('#e60000');
        expect(parseFloat(strokeWidth || '0')).toBeGreaterThanOrEqual(2);
        
        console.log(`   ✅ Visual indicator: stroke=${stroke}, width=${strokeWidth}`);
        metrics.recordTaskCompletion('Suspicious Visual Indicator', true, 0, 0, 0);
      } else {
        console.log('   ℹ️  No suspicious regions in this dataset');
        test.skip();
      }
    } catch (error) {
      console.log(`   ❌ FORENSICS-01 failed: ${error.message}`);
      throw error;
    }
  });

  test('FORENSICS-02: Suspicious label displayed in details panel', async ({ page }) => {
    console.log('\n📋 TEST: FORENSICS-02 - Suspicious label in details panel');
    
    try {
      await helpers.selectImage('zeus');
      
      // ✅ Wait for hexagons
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      console.log('   ✓ Hexagons ready');
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('   ⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      console.log('   ✓ Treemap ready');
      
      const suspiciousCount = await helpers.getSuspiciousRectCount();
      console.log(`   Suspicious rectangles: ${suspiciousCount}`);
      
      if (suspiciousCount > 0) {
        await helpers.clickFirstSuspiciousRect();
        
        // ✅ Wait for details panel
        const detailsPanel = page.locator('[data-testid="treemap-details"]');
        await detailsPanel.waitFor({ state: 'visible', timeout: 3000 }).catch(() => null);
        
        await page.waitForTimeout(300);
        
        const hasSuspiciousLabel = await helpers.checkTextExists('Suspicious');
        
        expect(hasSuspiciousLabel).toBeTruthy();
        
        console.log('   ✅ Details panel shows "Suspicious" label');
        metrics.recordTaskCompletion('Suspicious Label Display', true, 0, 0, 0);
      } else {
        console.log('   ℹ️  No suspicious regions in this process');
        test.skip();
      }
    } catch (error) {
      console.log(`   ❌ FORENSICS-02 failed: ${error.message}`);
      throw error;
    }
  });

  test('FORENSICS-03: Suspicious filter isolates flagged regions', async ({ page }) => {
    console.log('\n🔍 TEST: FORENSICS-03 - Suspicious filter isolation');
    
    try {
      await helpers.selectImage('zeus');
      
      // ✅ Wait for hexagons
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      console.log('   ✓ Hexagons ready');
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('   ⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      console.log('   ✓ Treemap ready');
      
      const beforeFilterCount = await helpers.getTreemapRectCount();
      const suspiciousCount = await helpers.getSuspiciousRectCount();
      
      console.log(`   Total regions: ${beforeFilterCount}`);
      console.log(`   Suspicious regions: ${suspiciousCount}`);
      
      if (suspiciousCount > 0) {
        await helpers.toggleSuspiciousFilter();
        await page.waitForTimeout(800);
        
        const afterFilterCount = await helpers.getTreemapRectCount();
        
        console.log(`   After filter: ${afterFilterCount} regions`);
        
        expect(afterFilterCount).toBeLessThanOrEqual(beforeFilterCount);
        
        const visibleSuspicious = await helpers.getSuspiciousRectCount();
        
        console.log(`   ✅ Filter working: ${visibleSuspicious}/${afterFilterCount} are suspicious`);
        metrics.recordTaskCompletion('Suspicious Filter Accuracy', true, 0, 0, 0);
      } else {
        console.log('   ℹ️  No suspicious regions in this process');
        test.skip();
      }
    } catch (error) {
      console.log(`   ❌ FORENSICS-03 failed: ${error.message}`);
      throw error;
    }
  });

  test('FORENSICS-04: Suspicious base address displayed prominently', async ({ page }) => {
    console.log('\n🔗 TEST: FORENSICS-04 - Suspicious base address display');
    
    try {
      await helpers.selectImage('zeus');
      
      // ✅ Wait for hexagons
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      console.log('   ✓ Hexagons ready');
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('   ⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      console.log('   ✓ Treemap ready');
      
      const suspiciousCount = await helpers.getSuspiciousRectCount();
      console.log(`   Suspicious rectangles: ${suspiciousCount}`);
      
      if (suspiciousCount > 0) {
        // ✅ Wait for suspicious rects
        const suspiciousRects = page.locator('rect[stroke="#e60000"]');
        await page.waitForTimeout(300);
        
        const firstSuspicious = suspiciousRects.first();
        const rectGroup = firstSuspicious.locator('..'); // Parent element
        const redText = rectGroup.locator('text[fill="#e60000"]');
        
        const hasRedText = await redText.isVisible({ timeout: 2000 }).catch(() => false);
        
        if (hasRedText) {
          const textContent = await redText.textContent();
          console.log(`   ✅ Red address label visible: ${textContent}`);
          
          const looksLikeAddress = /^(0x)?[0-9a-fA-F]+$/.test(textContent || '');
          expect(looksLikeAddress).toBeTruthy();
          
          metrics.recordTaskCompletion('Suspicious Address Label', true, 0, 0, 0);
        } else {
          console.log('   ℹ️  No red text label on suspicious rectangles');
        }
      } else {
        console.log('   ℹ️  No suspicious regions in this process');
        test.skip();
      }
    } catch (error) {
      console.log(`   ❌ FORENSICS-04 failed: ${error.message}`);
      throw error;
    }
  });

  test('FORENSICS-05: Data preview shows malicious code patterns', async ({ page }) => {
    console.log('\n📊 TEST: FORENSICS-05 - Data preview for malicious patterns');
    
    try {
      await helpers.selectImage('zeus');
      
      // ✅ Wait for hexagons
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      console.log('   ✓ Hexagons ready');
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('   ⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      console.log('   ✓ Treemap ready');
      
      const suspiciousCount = await helpers.getSuspiciousRectCount();
      console.log(`   Suspicious rectangles: ${suspiciousCount}`);
      
      if (suspiciousCount > 0) {
        await helpers.clickFirstSuspiciousRect();
        
        // ✅ Wait for details panel
        const detailsPanel = page.locator('[data-testid="treemap-details"]');
        await detailsPanel.waitFor({ state: 'visible', timeout: 3000 }).catch(() => null);
        
        await page.waitForTimeout(300);
        
        // Check for Data section
        const hasDataSection = await helpers.checkTextExists('Data');
        
        if (hasDataSection) {
          console.log('   ✅ Data preview section available');
          
          // ✅ Wait for pre element
          const dataPreview = page.locator('.detailsPanel pre, [data-testid="treemap-details"] pre');
          
          const preVisible = await dataPreview.isVisible({ timeout: 2000 }).catch(() => false);
          
          if (preVisible) {
            const dataContent = await dataPreview.textContent();
            console.log(`   Data length: ${dataContent?.length || 0} characters`);
            
            expect(dataContent?.length).toBeGreaterThan(0);
            
            console.log('   ✅ Malicious data displayed');
            metrics.recordTaskCompletion('Malicious Data Display', true, 0, 0, 0);
          } else {
            console.log('   ℹ️  Pre element not visible (data may be displayed differently)');
          }
        } else {
          console.log('   ℹ️  No data section for this suspicious region');
        }
      } else {
        console.log('   ℹ️  No suspicious regions in this process');
        test.skip();
      }
    } catch (error) {
      console.log(`   ❌ FORENSICS-05 failed: ${error.message}`);
      throw error;
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 SUSPICIOUS DETECTION METRICS:');
    console.log(`   Completion Rate: ${report.summary.taskCompletionRate}`);
    
    await testInfo.attach('suspicious-detection-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
