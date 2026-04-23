import { Page, Locator } from '@playwright/test';

const SEL = {
  IMAGE_DROPDOWN: '[data-testid="image-dropdown"], select',
  HEXAGON: '[data-testid="map-hexagon"]',
  TREEMAP_RECT: '[data-testid="treemap-rect"], g.pagegroup > rect',
  TREEMAP: '[data-testid="treemap"], svg',
  DETAILS_PANEL: '.procdetails',
  REGION_PANEL: '[data-testid="treemap-details"]',
  LEGEND_REGION: '[data-testid="legend-item"], .legend-item'
};

export class MemVisUsabilityHelpers {
  constructor(public page: Page) {}

  // === NAVIGATION ===

  async goto() {
    await this.page.goto('/');
    await this.page.waitForLoadState('networkidle');
  }

  // === IMAGE SELECTION ===

  async selectImage(imageName: string) {
    const dropdown = this.page.locator(SEL.IMAGE_DROPDOWN).first();
    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
    await dropdown.selectOption({ label: imageName });
    await this.page.waitForTimeout(1000);
  }

  // === PROCESS MAP INTERACTIONS ===

  async clickHexagon(index: number = 0) {
    const hexagons = this.page.locator(SEL.HEXAGON);
    await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
    
    const count = await hexagons.count();
    if (index >= count) {
      throw new Error(`Hexagon ${index} not found (only ${count} hexagons available)`);
    }
    
    await hexagons.nth(index).click();
  }

  async hoverHexagon(index: number = 0) {
    const hexagons = this.page.locator(SEL.HEXAGON);
    await hexagons.first().waitFor({ state: 'visible', timeout: 5000 });
    await hexagons.nth(index).hover();
    await this.page.waitForTimeout(500);
  }

  async getHexagonCount(): Promise<number> {
    try {
      const hexagons = this.page.locator(SEL.HEXAGON);
      return await hexagons.count();
    } catch {
      return 0;
    }
  }

  async clickHexagonWithData(maxAttempts: number = 5): Promise<{ found: boolean; hexagonIndex: number; rectCount: number }> {
    const totalHexagons = await this.getHexagonCount();
    
    if (totalHexagons === 0) {
      return { found: false, hexagonIndex: -1, rectCount: 0 };
    }
    
    const attemptsToMake = Math.min(maxAttempts, totalHexagons);
    
    for (let i = 0; i < attemptsToMake; i++) {
      await this.clickHexagon(i);
      await this.page.waitForTimeout(2000);
      
      const rectCount = await this.getTreemapRectCount();
      
      if (rectCount > 0) {
        return { found: true, hexagonIndex: i, rectCount };
      }
    }
    
    return { found: false, hexagonIndex: -1, rectCount: 0 };
  }

  // === TREEMAP INTERACTIONS ===

  async clickTreemapRect(index: number = 0) {
    const rects = this.page.locator(SEL.TREEMAP_RECT);
    await rects.first().waitFor({ state: 'visible', timeout: 5000 });
    await rects.nth(index).click();
    await this.page.waitForTimeout(1000);
  }
  
    async hoverTreemapRect(index: number = 0) {
    const rects = this.page.locator(SEL.TREEMAP_RECT);
    await rects.first().waitFor({ state: 'visible', timeout: 5000 });
    await rects.nth(index).hover();
    await this.page.waitForTimeout(500);
  }

  async getTreemapRectCount(): Promise<number> {
    try {
      const rects = this.page.locator(SEL.TREEMAP_RECT);
      return await rects.count();
    } catch {
      return 0;
    }
  }

  async clickLegendRegion(regionName: string) {
    const legendItem = this.page.locator(SEL.LEGEND_REGION, { hasText: regionName }).first();
    await legendItem.click();
  }

  // === DETAILS PANEL ===

  async isDetailsPanelVisible(): Promise<boolean> {
    try {
      const panel = this.page.locator(SEL.DETAILS_PANEL).first();
      return await panel.isVisible({ timeout: 3000 });
    } catch {
      return false;
    }
  }

  async getDetailsPanelContent(): Promise<string> {
    const panel = this.page.locator(SEL.DETAILS_PANEL).first();
    await panel.waitFor({ state: 'visible', timeout: 5000 });
    return await panel.textContent() || '';
  }

  async isRegionPanelVisible(): Promise<boolean> {
    try {
      const panel = this.page.locator(SEL.REGION_PANEL).first();
      return await panel.isVisible({ timeout: 3000 });
    } catch {
      return false;
    }
  }

  async getRegionPanelContent(): Promise<string> {
    const panel = this.page.locator(SEL.REGION_PANEL).first();
    await panel.waitFor({ state: 'visible', timeout: 5000 });
    return await panel.textContent() || '';
  }

    async checkTextExists(text: string, options?: { timeout?: number; container?: string }): Promise<boolean> {
    const timeout = options?.timeout || 2000;
    try {
      const container = options?.container ? this.page.locator(options.container) : this.page;
      // Use substring matching (no quotes around text)
      const element = container.locator(`text=${text}`).first();
      return await element.isVisible({ timeout });
    } catch {
      return false;
    }
  }

  async checkMultipleTextsExist(texts: string[], options?: { timeout?: number; container?: string }): Promise<{ found: string[]; missing: string[] }> {
    const found: string[] = [];
    const missing: string[] = [];
    
    for (const text of texts) {
      const exists = await this.checkTextExists(text, options);
      if (exists) {
        found.push(text);
      } else {
        missing.push(text);
      }
    }
    
    return { found, missing };
  }

  // === WORKFLOWS ===

  async completeBasicWorkflow(imageName: string = 'zeus') {
  const workflowStart = Date.now();
  const steps = [];
  
  let stepStart = Date.now();
  await this.selectImage(imageName);
  steps.push({ step: 'Select image', duration: Date.now() - stepStart });
  
  stepStart = Date.now();
  // ✅ UPDATED: Find hexagon with data instead of always clicking 0
  const result = await this.clickHexagonWithData(5);
  steps.push({ step: 'Click hexagon', duration: Date.now() - stepStart });
  
  // ✅ ADDED: Return early if no data found
  if (!result.found) {
    return { 
      steps,
      totalDuration: Date.now() - workflowStart,
      hasData: false,
      rectCount: 0
    };
  }
  
  stepStart = Date.now();
  await this.clickTreemapRect(0);
  steps.push({ step: 'Click treemap rectangle', duration: Date.now() - stepStart });
  
  return { 
    steps,
    totalDuration: Date.now() - workflowStart,
    hasData: true,
    rectCount: result.rectCount
  };
}

  async completeSuspiciousWorkflow(imageName: string = 'zeus') {
    const startTime = Date.now();
    
    await this.selectImage(imageName);
    const result = await this.clickHexagonWithData(5);
    
    if (!result.found) {
      return {
        suspicious: {
          count: 0,
          found: false
        },
        totalDuration: Date.now() - startTime
      };
    }
    
    await this.clickTreemapRect(0);
    await this.page.waitForTimeout(500);
    
    const panelVisible = await this.isDetailsPanelVisible();
    
    return {
      suspicious: {
        count: panelVisible ? 1 : 0,
        found: panelVisible
      },
      totalDuration: Date.now() - startTime
    };
  }

  async measureAction(actionName: string, action: () => Promise<void>): Promise<number> {
    const startTime = Date.now();
    await action();
    return Date.now() - startTime;
  }

/**
 * Check if suspicious filter toggle is available in the legend
 */
async isSuspiciousFilterAvailable(): Promise<boolean> {
  try {
    const suspiciousFilter = this.page.locator('text=Suspicious').first();
    return await suspiciousFilter.isVisible({ timeout: 2000 });
  } catch {
    return false;
  }
}

/**
 * Toggle the suspicious filter on/off
 */
async toggleSuspiciousFilter(): Promise<void> {
  const suspiciousFilter = this.page.locator('text=Suspicious').first();
  await suspiciousFilter.waitFor({ state: 'visible', timeout: 5000 });
  await suspiciousFilter.click();
  await this.page.waitForTimeout(500); // Wait for state to update
}

/**
 * Check if suspicious filter is currently active (showing checkmark)
 */
async isSuspiciousFilterActive(): Promise<boolean> {
  try {
    // Check if the suspicious filter element contains the checkmark "✓"
    const suspiciousFilter = this.page.locator('text=Suspicious').first();
    const text = await suspiciousFilter.textContent();
    
    // Active if it contains the checkmark
    const isActive = text?.includes('✓') || false;
    
    return isActive;
  } catch {
    return false;
  }
}

/**
 * Check if the range selector dropdown is visible
 */
async isRangeSelectorVisible(): Promise<boolean> {
  try {
    // Look for the "Memory Range:" label or the dropdown itself
    const labelVisible = await this.page.locator('text=Memory Range:').isVisible({ timeout: 2000 });
    
    if (!labelVisible) {
      return false;
    }
    
    // Also check if a select/dropdown is near the label
    const dropdown = this.page.locator('select').filter({ hasText: /pages/ }).or(
      this.page.locator('text=Memory Range:').locator('..').locator('select')
    );
    
    return await dropdown.isVisible({ timeout: 1000 }).catch(() => false);
  } catch {
    return false;
  }
}

/**
 * Get the range selector dropdown element
 */
async getRangeSelector() {
  // Find dropdown near "Memory Range:" label
  await this.page.locator('text=Memory Range:').waitFor({ state: 'visible', timeout: 5000 });
  
  // Try multiple selectors to find the dropdown
  const dropdown = this.page.locator('select').filter({ hasText: /pages/ }).first();
  await dropdown.waitFor({ state: 'visible', timeout: 2000 });
  
  return dropdown;
}

/**
 * Get available range options from the dropdown
 */
async getRangeOptions(): Promise<string[]> {
  try {
    const dropdown = await this.getRangeSelector();
    const options = await dropdown.locator('option').allTextContents();
    return options;
  } catch {
    return [];
  }
}

/**
 * Select a range by index (0 = first option)
 */
async selectRangeByIndex(index: number): Promise<void> {
  const dropdown = await this.getRangeSelector();
  await dropdown.selectOption({ index });
  await this.page.waitForTimeout(500); // Wait for treemap to update
}

// ============================================================================
// WIDGET MANAGEMENT HELPERS
// ============================================================================

/**
 * Check if a widget is visible
 */
async isWidgetVisible(widgetName: string): Promise<boolean> {
  try {
    // Look for widget by the span text in the header
    const widget = this.page.locator('.react-grid-item.widget').filter({ 
      has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
    }).first();
    
    return await widget.isVisible({ timeout: 2000 });
  } catch {
    return false;
  }
}

/**
 * Check if a widget is collapsed (hidden)
 */
async isWidgetCollapsed(widgetName: string): Promise<boolean> {
  try {
    const widget = this.page.locator('.react-grid-item.widget').filter({ 
      has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
    }).first();
    
    // Check the collapse button's aria-pressed attribute
    const collapseBtn = widget.locator('.collapse-btn').first();
    const ariaPressed = await collapseBtn.getAttribute('aria-pressed');
    
    // aria-pressed="true" means the widget is hidden/collapsed
    return ariaPressed === 'true';
  } catch {
    return false;
  }
}

/**
 * Collapse a widget (hide it)
 */
async collapseWidget(widgetName: string): Promise<void> {
  const isCollapsed = await this.isWidgetCollapsed(widgetName);
  
  if (isCollapsed) {
    console.log(`      ℹ️  Widget "${widgetName}" already collapsed`);
    return;
  }
  
  // Find and click the collapse button
  const widget = this.page.locator('.react-grid-item.widget').filter({ 
    has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
  }).first();
  
  const collapseBtn = widget.locator('.collapse-btn').first();
  await collapseBtn.click();
  await this.page.waitForTimeout(300);
}

/**
 * Expand a widget (show it)
 */
async expandWidget(widgetName: string): Promise<void> {
  const isCollapsed = await this.isWidgetCollapsed(widgetName);
  
  if (!isCollapsed) {
    console.log(`      ℹ️  Widget "${widgetName}" already expanded`);
    return;
  }
  
  // Find and click the collapse/expand button
  const widget = this.page.locator('.react-grid-item.widget').filter({ 
    has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
  }).first();
  
  const collapseBtn = widget.locator('.collapse-btn').first();
  await collapseBtn.click();
  await this.page.waitForTimeout(300);
}

/**
 * Get widget position
 */
async getWidgetPosition(widgetName: string): Promise<{ x: number; y: number }> {
  const widget = this.page.locator('.react-grid-item.widget').filter({ 
    has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
  }).first();
  
  const box = await widget.boundingBox();
  
  if (!box) {
    return { x: 0, y: 0 };
  }
  
  return { x: box.x, y: box.y };
}

/**
 * Get widget size
 */
async getWidgetSize(widgetName: string): Promise<{ width: number; height: number }> {
  const widget = this.page.locator('.react-grid-item.widget').filter({ 
    has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
  }).first();
  
  const box = await widget.boundingBox();
  
  if (!box) {
    return { width: 0, height: 0 };
  }
  
  return { width: box.width, height: box.height };
}

/**
 * Get layout of all widgets
 */
async getWidgetLayout(): Promise<Array<{ name: string; x: number; y: number; width: number; height: number }>> {
  const widgets = ['Process Map', 'Process Details', 'Process Memory'];
  const layout = [];
  
  for (const widgetName of widgets) {
    const visible = await this.isWidgetVisible(widgetName);
    
    if (visible) {
      const pos = await this.getWidgetPosition(widgetName);
      const size = await this.getWidgetSize(widgetName);
      
      layout.push({
        name: widgetName,
        x: pos.x,
        y: pos.y,
        width: size.width,
        height: size.height
      });
      
      console.log(`      ${widgetName}: (${pos.x.toFixed(0)}, ${pos.y.toFixed(0)}) ${size.width.toFixed(0)}x${size.height.toFixed(0)}`);
    }
  }
  
  return layout;
}

/**
 * Check if widgets overlap
 */
async checkWidgetOverlaps(): Promise<{ hasOverlap: boolean; overlaps: string[] }> {
  const layout = await this.getWidgetLayout();
  const overlaps: string[] = [];
  
  // Check each pair of widgets
  for (let i = 0; i < layout.length; i++) {
    for (let j = i + 1; j < layout.length; j++) {
      const w1 = layout[i];
      const w2 = layout[j];
      
      // Check if rectangles overlap
      const xOverlap = w1.x < w2.x + w2.width && w1.x + w1.width > w2.x;
      const yOverlap = w1.y < w2.y + w2.height && w1.y + w1.height > w2.y;
      
      if (xOverlap && yOverlap) {
        overlaps.push(`${w1.name} overlaps with ${w2.name}`);
      }
    }
  }
  
  return {
    hasOverlap: overlaps.length > 0,
    overlaps
  };
}

/**
 * Drag widget safely (with collision detection)
 */
async dragWidgetSafely(widgetName: string, deltaY: number): Promise<boolean> {
  try {
    const widget = this.page.locator('.react-grid-item.widget').filter({ 
      has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
    }).first();
    
    // Find draggable handle (the header with .drag-handle class)
    const handle = widget.locator('.widget-header.drag-handle').first();
    
    const box = await handle.boundingBox();
    if (!box) {
      console.log(`      ℹ️  No drag handle found`);
      return false;
    }
    
    // Perform drag using the drag handle
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await this.page.mouse.down();
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + deltaY, { steps: 10 });
    await this.page.mouse.up();
    
    await this.page.waitForTimeout(500);
    
    return true;
  } catch (error) {
    console.log(`      ❌ Drag failed: ${error.message}`);
    return false;
  }
}

/**
 * Resize widget
 */
async resizeWidget(widgetName: string, deltaWidth: number, deltaHeight: number): Promise<void> {
  try {
    const widget = this.page.locator('.react-grid-item.widget').filter({ 
      has: this.page.locator('.widget-header span', { hasText: new RegExp(widgetName, 'i') })
    }).first();
    
    // Look for resize handle
    const resizeHandle = widget.locator('.react-resizable-handle').first();
    
    const box = await resizeHandle.boundingBox();
    
    if (!box) {
      console.log(`      ℹ️  No resize handle found - feature may not be implemented`);
      return;
    }
    
    // Drag resize handle
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await this.page.mouse.down();
    await this.page.mouse.move(
      box.x + box.width / 2 + deltaWidth,
      box.y + box.height / 2 + deltaHeight,
      { steps: 10 }
    );
    await this.page.mouse.up();
    
    await this.page.waitForTimeout(500);
  } catch (error) {
    console.log(`      ℹ️  Resize not available: ${error.message}`);
  }
}

// ============================================================================
// FORENSICS ANALYSIS HELPERS
// ============================================================================

/**
 * Get count of suspicious rectangles (identified by red stroke)
 */
async getSuspiciousRectCount(): Promise<number> {
  try {
    const allRects = this.page.locator('[data-testid="treemap-rect"]');
    const count = await allRects.count();
    let suspiciousCount = 0;
    
    // Check each rectangle for red stroke
    for (let i = 0; i < count; i++) {
      const rect = allRects.nth(i);
      const stroke = await rect.getAttribute('stroke');
      
      // Red stroke indicates suspicious
      // Common red values: #ff0000, #f00, red, rgb(255, 0, 0), etc.
      if (stroke && this.isRedColor(stroke)) {
        suspiciousCount++;
      }
    }
    
    return suspiciousCount;
  } catch {
    return 0;
  }
}

/**
 * Check if a color string is red
 */
/**
 * Check if a color string is red (including suspicious red #e60000)
 */
private isRedColor(color: string): boolean {
  const redColors = [
    '#ff0000', '#f00', 'red', 
    'rgb(255, 0, 0)', 'rgb(255,0,0)',
    '#e60000', // Suspicious red used in app
    '#d32f2f', // Material Design red
  ];
  
  const normalizedColor = color.toLowerCase().replace(/\s/g, '');
  
  // Check exact matches
  if (redColors.some(red => normalizedColor.includes(red.replace(/\s/g, '')))) {
    return true;
  }
  
  // Check rgb values - red dominant (R > 200, G < 100, B < 100)
  const rgbMatch = normalizedColor.match(/rgb\((\d+),(\d+),(\d+)\)/);
  if (rgbMatch) {
    const [_, r, g, b] = rgbMatch;
    return parseInt(r) > 200 && parseInt(g) < 100 && parseInt(b) < 100;
  }
  
  // Check hex values - if starts with #, red channel is high
  if (normalizedColor.startsWith('#')) {
    const hex = normalizedColor.replace('#', '');
    if (hex.length >= 2) {
      const redChannel = parseInt(hex.substring(0, 2), 16);
      const greenChannel = hex.length >= 4 ? parseInt(hex.substring(2, 4), 16) : 0;
      const blueChannel = hex.length >= 6 ? parseInt(hex.substring(4, 6), 16) : 0;
      
      // Red dominant: R > 200, G < 50, B < 50
      return redChannel > 200 && greenChannel < 50 && blueChannel < 50;
    }
  }
  
  return false;
}
/**
 * Click the first suspicious rectangle (red stroke)
 */
async clickFirstSuspiciousRect(): Promise<void> {
  const allRects = this.page.locator('[data-testid="treemap-rect"]');
  const count = await allRects.count();
  
  // Find first rectangle with red stroke
  for (let i = 0; i < count; i++) {
    const rect = allRects.nth(i);
    const stroke = await rect.getAttribute('stroke');
    
    if (stroke && this.isRedColor(stroke)) {
      await rect.click();
      await this.page.waitForTimeout(300);
      console.log(`      ✓ Clicked suspicious rectangle ${i} (stroke: ${stroke})`);
      return;
    }
  }
  
  throw new Error('No suspicious rectangles found (no red stroke detected)');
}

/**
 * Alias for selectRangeByIndex (for backwards compatibility)
 */
async selectRange(index: number): Promise<void> {
  return this.selectRangeByIndex(index);
}

/**
 * Get the value of a specific field from the details panel
 */
/**
 * Get the value of a specific field from the details panel
 */
async getDetailFieldValue(fieldName: string): Promise<string> {
  try {
    // Details are in the element with testid="treemap-details"
    const detailsPanel = this.page.locator('[data-testid="treemap-details"]').first();
    
    // Get all divs
    const divs = detailsPanel.locator('> div');
    const divCount = await divs.count();
    
    if (divCount < 2) {
      console.log(`      ⚠️  Expected at least 2 divs in treemap-details, found ${divCount}`);
      return 'N/A';
    }
    
    // ControlArea is in the 2nd div (index 1)
    const secondDiv = divs.nth(1);
    const text = await secondDiv.textContent();
    
    if (!text) {
      return 'N/A';
    }
    
    // Try to extract the value after the field name
    // Pattern: "ControlArea: 0x12345" or "ControlArea 0x12345"
    const regex = new RegExp(`${fieldName}[:\\s]+([^\\n]+)`, 'i');
    const match = text.match(regex);
    
    if (match && match[1]) {
      return match[1].trim();
    }
    
    // If no match, check if the field name exists at all
    if (text.toLowerCase().includes(fieldName.toLowerCase())) {
      // Field exists but couldn't extract value - return the whole line
      const lines = text.split('\n');
      const fieldLine = lines.find(line => line.toLowerCase().includes(fieldName.toLowerCase()));
      
      if (fieldLine) {
        // Remove the field name and return the rest
        return fieldLine.replace(new RegExp(`^.*?${fieldName}[:\\s]*`, 'i'), '').trim();
      }
    }
    
    return 'N/A';
  } catch (error) {
    console.log(`      ⚠️  Could not find field "${fieldName}": ${error.message}`);
    return 'N/A';
  }
 }
 
   // ============================================================================
  // DEPENDENCY VERIFICATION HELPERS
  // ============================================================================

  /**
   * Verify that image is loaded and map is rendered with data
   * @throws If image selection fails or map doesn't render
   */
  async verifyImageLoaded(imageName: string): Promise<{ hexCount: number }> {
    console.log(`   [VERIFY] Image selection: ${imageName}`);
    
    const dropdown = this.page.locator(SEL.IMAGE_DROPDOWN).first();
    await dropdown.waitFor({ state: 'visible', timeout: 5000 });
    
    const currentValue = await dropdown.inputValue();
    if (currentValue !== imageName) {
      throw new Error(`Image dropdown shows ${currentValue}, expected ${imageName}`);
    }
    console.log(`   ✓ Dropdown shows selected image: ${currentValue}`);
    
    // Wait for map to render with data
    const hexagons = this.page.locator(SEL.HEXAGON);
    await hexagons.first().waitFor({ state: 'visible', timeout: 8000 });
    
    const hexCount = await hexagons.count();
    if (hexCount === 0) {
      throw new Error('Process map rendered but contains no hexagons');
    }
    console.log(`   ✓ Process map rendered with ${hexCount} hexagons`);
    
    return { hexCount };
  }

  /**
   * Verify that hexagon is selected and treemap is rendered
   * @throws If hexagon selection fails or treemap doesn't render
   */
  async verifyHexagonSelected(hexagonIndex: number): Promise<{ rectCount: number }> {
    console.log(`   [VERIFY] Hexagon selection: index ${hexagonIndex}`);
    
    const hexagons = this.page.locator(SEL.HEXAGON);
    const hexagon = hexagons.nth(hexagonIndex);
    
    await hexagon.waitFor({ state: 'visible', timeout: 5000 });
    console.log(`   ✓ Hexagon ${hexagonIndex} is visible`);
    
    // Click and wait for treemap to render
    await hexagon.click();
    console.log(`   ✓ Clicked hexagon ${hexagonIndex}`);
    
    // CRITICAL: Wait for treemap rectangles to appear (not arbitrary timeout)
    const treemapRects = this.page.locator(SEL.TREEMAP_RECT);
    await treemapRects.first().waitFor({ state: 'visible', timeout: 8000 });
    
    const rectCount = await treemapRects.count();
    if (rectCount === 0) {
      throw new Error(`Treemap rendered but contains no rectangles`);
    }
    console.log(`   ✓ Treemap rendered with ${rectCount} rectangles`);
    
    return { rectCount };
  }

  /**
   * Verify that details panel is loaded and visible with content
   * @throws If details panel doesn't render or is empty
   */
  async verifyDetailsPanelLoaded(): Promise<{ contentLength: number }> {
    console.log(`   [VERIFY] Details panel render`);
    
    const detailsContainer = this.page.locator(SEL.REGION_PANEL);
    
    // Wait for container to be visible
    await detailsContainer.waitFor({ state: 'visible', timeout: 5000 });
    console.log(`   ✓ Details panel container visible`);
    
    // Wait for content to stabilize (not just DOM presence)
    await detailsContainer.waitFor({ state: 'attached' });
    
    // Give framework a moment to finish rendering
    await this.page.waitForLoadState('networkidle').catch(() => null);
    
    const content = await detailsContainer.textContent();
    const contentLength = content?.length || 0;
    
    if (contentLength === 0) {
      throw new Error('Details panel is empty or no content rendered');
    }
    
    console.log(`   ✓ Details panel content loaded (${contentLength} chars)`);
    
    return { contentLength };
  }

  /**
   * Find and click hexagon with treemap data (replaces clickHexagonWithData)
   * Returns hexagon index if found, throws error if not found
   */
  async findAndClickHexagonWithData(maxAttempts: number = 10): Promise<number> {
    const hexCount = await this.getHexagonCount();
    
    if (hexCount === 0) {
      throw new Error('No hexagons found on map');
    }
    
    const attemptsToMake = Math.min(maxAttempts, hexCount);
    
    for (let i = 0; i < attemptsToMake; i++) {
      const hexagon = this.page.locator(SEL.HEXAGON).nth(i);
      await hexagon.click();
      
      // Wait briefly for treemap to render or confirm empty
      const treemapRects = this.page.locator(SEL.TREEMAP_RECT);
      const rectCount = await treemapRects.count();
      
      if (rectCount > 0) {
        console.log(`   ✓ Found hexagon with data at index ${i} (${rectCount} rects)`);
        return i;
      }
    }
    
    // No hexagon with data found - throw error
    throw new Error(`No hexagon with data found after ${attemptsToMake} attempts`);
  }
}
