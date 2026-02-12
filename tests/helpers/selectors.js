// CommonJS selectors used by existing tests (kept in JS to avoid TS/JS duplication issues)
module.exports = {
  // Image selection (support both data-testid and id)
  DB_SELECT:
    process.env.DB_SELECT ||
    '[data-testid="image-dropdown"], select#db-select, [id="db-select"]',
  DB_OPTION:
    process.env.DB_OPTION ||
    '[data-testid="image-option"], [role="option"], option',

  // Panels — avoid broad .widget-body which can match the wrong panel
  PROCESS_MAP:
    process.env.PROCESS_MAP ||
    '[data-testid="process-map"], #process-map, .process-map',

  // You placed data-testid="process-memory" on the widget-body that wraps TreeMap
  // Use that first; fallback to .treemapContainer if needed
  PROCESS_MEMORY:
    process.env.PROCESS_MEMORY ||
    '[data-testid="process-memory"], .treemapContainer',

  // Visualization elements
  // FIXED: Removed overly broad "svg path"
  MAP_HEXAGON:
    process.env.MAP_HEXAGON ||
    '[data-testid="map-hexagon"], path.hexbin-hex, g.hexagons path, svg.hexbin-chart path, .hexbin-hex',

  // Treemap: you tagged treemapWrap with data-testid="treemap" so it's always present
  TREEMAP:
    process.env.TREEMAP ||
    '[data-testid="treemap"], .treemapWrap, svg.treemapSVG',

  // FIXED: Only match actual treemap rectangles, not legend squares
  // Remove broad "svg rect" that matches legend color swatches
  TREEMAP_RECT:
    process.env.TREEMAP_RECT ||
    '[data-testid="treemap-rect"], g.pagegroup > rect',

  // Tooltip root (you tagged it with data-testid="treemap-tooltip")
  TREEMAP_TOOLTIP:
    process.env.TREEMAP_TOOLTIP ||
    '[data-testid="treemap-tooltip"], .treemapTooltip, .treemap-tooltip, .tooltip',

  // Legend container and range selector
  TREEMAP_LEGEND:
    process.env.TREEMAP_LEGEND ||
    '[data-testid="treemap-legend"], .legendSection',

  RANGE_SELECT:
    process.env.RANGE_SELECT ||
    'select.rangeSelect, [data-testid="treemap-range-select"]'
};
