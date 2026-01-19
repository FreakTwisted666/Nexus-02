const fs = require('fs');

const tasks = [
  // [Extracted from AgentOS - will be processed]
];

const checks = {
  duplicates: [],
  inconsistencies: [],
  missingInfo: [],
  priorityIssues: []
};

// Check for duplicate task IDs
const seenIds = new Set();

// Check for duplicate descriptions
const seenDescriptions = new Set();

// Check priority distribution
const priorityCount = { critical: 0, high: 0, normal: 0, low: 0 };

console.log("Validation checks loaded");
