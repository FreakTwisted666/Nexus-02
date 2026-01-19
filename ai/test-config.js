// Simple test to verify Genkit configuration loads
import { ai, getConfigStatus, models } from './genkit.config.js';

console.log('Testing Genkit Configuration...\n');

try {
  const config = getConfigStatus();
  console.log('✓ Configuration loaded successfully');
  console.log('Environment:', config.environment);
  console.log('Primary Model:', config.primaryModel);
  console.log('Fallback Model:', config.fallbackModel);
  console.log('\n✓ All checks passed!');
} catch (error) {
  console.error('✗ Configuration failed to load:', error.message);
  process.exit(1);
}
