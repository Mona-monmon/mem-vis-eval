/**
 * Domain-specific test scenarios for forensics analysts and students
 */

export interface TestScenario {
  id: string;
  name: string;
  description: string;
  userType: 'analyst' | 'student' | 'mixed';
  difficulty: 'easy' | 'medium' | 'hard';
  steps: ScenarioStep[];
  expectedDuration: number; // milliseconds
  expectedClicks: number;
  successCriteria: string[];
}

export interface ScenarioStep {
  step: number;
  action: string;
  selector?: string;
  expectedResult: string;
  optionalClicks?: number;
}

export const scenarios: Record<string, TestScenario> = {
  suspiciousRegionIdentification: {
    id: 'suspicious-region-id',
    name: 'Identify Suspicious Memory Regions',
    description: 'Find and analyze suspicious memory pages in a process',
    userType: 'mixed',
    difficulty: 'medium',
    expectedDuration: 45000, // 45 seconds
    expectedClicks: 8,
    steps: [
      {
        step: 1,
        action: 'Select memory image from dropdown',
        selector: '[data-testid="image-dropdown"]',
        expectedResult: 'Process map appears with hexagons',
        optionalClicks: 1
      },
      {
        step: 2,
        action: 'Click on a process hexagon',
        selector: '[data-testid="map-hexagon"]',
        expectedResult: 'Treemap loads showing memory regions',
        optionalClicks: 1
      },
      {
        step: 3,
        action: 'Enable "Suspicious Only" filter',
        expectedResult: 'Only suspicious regions are visible',
        optionalClicks: 1
      },
      {
        step: 4,
        action: 'Click on a suspicious rectangle (red border)',
        selector: '[data-testid="treemap-rect"]',
        expectedResult: 'Details panel shows suspicious page information',
        optionalClicks: 1
      },
      {
        step: 5,
        action: 'Verify base address and protection flags',
        expectedResult: 'Correct suspicious indicators are displayed',
        optionalClicks: 0
      }
    ],
    successCriteria: [
      'User identifies at least one suspicious region',
      'Details panel displays correct information',
      'User understands why the region is suspicious'
    ]
  },

  sharedMemoryAnalysis: {
    id: 'shared-memory-analysis',
    name: 'Analyze Shared Memory Between Processes',
    description: 'Find processes sharing memory regions',
    userType: 'analyst',
    difficulty: 'hard',
    expectedDuration: 60000, // 60 seconds
    expectedClicks: 10,
    steps: [
      {
        step: 1,
        action: 'Select memory image',
        selector: '[data-testid="image-dropdown"]',
        expectedResult: 'Process map loads',
        optionalClicks: 1
      },
      {
        step: 2,
        action: 'Click on a process',
        selector: '[data-testid="map-hexagon"]',
        expectedResult: 'Treemap appears',
        optionalClicks: 1
      },
      {
        step: 3,
        action: 'Filter by "Shared Memory" in legend',
        expectedResult: 'Only shared memory regions visible',
        optionalClicks: 1
      },
      {
        step: 4,
        action: 'Click on a shared memory rectangle',
        selector: '[data-testid="treemap-rect"]',
        expectedResult: 'Details panel opens',
        optionalClicks: 1
      },
      {
        step: 5,
        action: 'Check "Sharing Processes" section in details',
        expectedResult: 'List of PIDs sharing this memory region is displayed',
        optionalClicks: 0
      }
    ],
    successCriteria: [
      'User identifies shared memory regions',
      'User finds list of sharing PIDs',
      'User understands cross-process memory sharing'
    ]
  },

  memoryRangeExploration: {
    id: 'memory-range-exploration',
    name: 'Explore Different Memory Ranges',
    description: 'Navigate through different memory address ranges',
    userType: 'student',
    difficulty: 'easy',
    expectedDuration: 30000, // 30 seconds
    expectedClicks: 6,
    steps: [
      {
        step: 1,
        action: 'Select an image',
        selector: '[data-testid="image-dropdown"]',
        expectedResult: 'Process map appears',
        optionalClicks: 1
      },
      {
        step: 2,
        action: 'Click a process',
        selector: '[data-testid="map-hexagon"]',
        expectedResult: 'Treemap loads',
        optionalClicks: 1
      },
      {
        step: 3,
        action: 'Click on "Stack" in legend',
        expectedResult: 'Only stack regions shown',
        optionalClicks: 1
      },
      {
        step: 4,
        action: 'Open range dropdown (if multiple ranges)',
        selector: '.rangeSelect',
        expectedResult: 'Dropdown shows available memory ranges',
        optionalClicks: 1
      },
      {
        step: 5,
        action: 'Select a different range',
        expectedResult: 'Treemap updates to show new range',
        optionalClicks: 1
      }
    ],
    successCriteria: [
      'User navigates to a specific region',
      'User understands range selector purpose',
      'Treemap updates correctly'
    ]
  },

  completeForensicsWorkflow: {
    id: 'complete-forensics-workflow',
    name: 'Complete Forensic Analysis Workflow',
    description: 'Full analysis from image selection to suspicious region identification',
    userType: 'analyst',
    difficulty: 'hard',
    expectedDuration: 90000, // 90 seconds
    expectedClicks: 15,
    steps: [
      {
        step: 1,
        action: 'Select suspicious image (e.g., zeus)',
        expectedResult: 'Process map loads',
        optionalClicks: 1
      },
      {
        step: 2,
        action: 'Identify process with hidden flag',
        expectedResult: 'Hexagon with striped pattern found',
        optionalClicks: 3
      },
      {
        step: 3,
        action: 'Click suspicious process',
        expectedResult: 'Treemap shows memory layout',
        optionalClicks: 1
      },
      {
        step: 4,
        action: 'Enable suspicious filter',
        expectedResult: 'Only suspicious regions visible',
        optionalClicks: 1
      },
      {
        step: 5,
        action: 'Examine PAGE_EXECUTE_READWRITE regions',
        expectedResult: 'Find executable memory with suspicious permissions',
        optionalClicks: 3
      },
      {
        step: 6,
        action: 'Check for injected code in Data preview',
        expectedResult: 'Malicious code pattern identified',
        optionalClicks: 1
      },
      {
        step: 7,
        action: 'Document findings',
        expectedResult: 'Base address, protection, and data recorded',
        optionalClicks: 0
      }
    ],
    successCriteria: [
      'User identifies malicious process',
      'User finds code injection evidence',
      'User can explain findings to team'
    ]
  },

  firstTimeUserOnboarding: {
    id: 'first-time-onboarding',
    name: 'First-Time User Onboarding',
    description: 'Student user learns the interface',
    userType: 'student',
    difficulty: 'easy',
    expectedDuration: 120000, // 2 minutes
    expectedClicks: 20,
    steps: [
      {
        step: 1,
        action: 'Observe the main interface layout',
        expectedResult: 'User identifies three main panels',
        optionalClicks: 0
      },
      {
        step: 2,
        action: 'Hover over UI elements to discover tooltips',
        expectedResult: 'User learns element purposes',
        optionalClicks: 5
      },
      {
        step: 3,
        action: 'Select an image',
        expectedResult: 'Process map appears',
        optionalClicks: 1
      },
      {
        step: 4,
        action: 'Hover over hexagons to see process info',
        expectedResult: 'Tooltips show process names and parent IDs',
        optionalClicks: 3
      },
      {
        step: 5,
        action: 'Click hexagon and explore treemap',
        expectedResult: 'Memory visualization loads',
        optionalClicks: 1
      },
      {
        step: 6,
        action: 'Experiment with legend filters',
        expectedResult: 'User understands how filters work',
        optionalClicks: 5
      },
      {
        step: 7,
        action: 'Click rectangles and read details panel',
        expectedResult: 'User understands memory page properties',
        optionalClicks: 3
      }
    ],
    successCriteria: [
      'User can navigate independently',
      'User understands basic concepts',
      'User feels confident using the tool'
    ]
  }
};

// Helper to get scenario by user type
export function getScenariosByUserType(userType: 'analyst' | 'student'): TestScenario[] {
  return Object.values(scenarios).filter(
    s => s.userType === userType || s.userType === 'mixed'
  );
}

// Helper to get scenarios by difficulty
export function getScenariosByDifficulty(difficulty: 'easy' | 'medium' | 'hard'): TestScenario[] {
  return Object.values(scenarios).filter(s => s.difficulty === difficulty);
}

export default scenarios;
