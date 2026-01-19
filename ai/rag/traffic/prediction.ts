/**
 * Traffic Prediction Functions
 *
 * Predictive traffic analysis based on time, season, and weather conditions.
 * Provides ETA estimates and traffic forecasting.
 *
 * @module ai/rag/traffic/prediction
 */

import { TrafficKnowledgeDoc } from './types';

/**
 * Traffic prediction input parameters
 */
export interface TrafficPredictionInput {
  locations: string[];
  timeOfDay: string;
  season?: string;
  weatherCondition?: 'clear' | 'light_rain' | 'moderate_rain' | 'heavy_rain' | 'typhoon';
  isHoliday?: boolean;
}

/**
 * Traffic prediction result
 */
export interface TrafficPrediction {
  expectedDelay: number; // percentage (0-100)
  estimatedSpeed: number; // km/h
  congestionLevel: 'low' | 'medium' | 'high' | 'severe';
  factors: string[];
  recommendations: string[];
}

/**
 * Predicts traffic conditions based on input parameters
 *
 * @param input - Prediction parameters
 * @param allDocs - All traffic knowledge documents
 * @returns Traffic prediction
 */
export function predictTrafficConditions(
  input: TrafficPredictionInput,
  allDocs: TrafficKnowledgeDoc[]
): TrafficPrediction {
  let delayFactor = 0;
  const factors: string[] = [];
  const recommendations: string[] = [];

  // Time-based predictions
  const hour = parseInt(input.timeOfDay.split(':')[0]);
  const isRushHour = (hour >= 6 && hour <= 9) || (hour >= 17 && hour <= 20);

  if (isRushHour) {
    delayFactor += 50;
    factors.push('Rush hour traffic');
    recommendations.push('Consider traveling outside rush hours (6-9 AM, 5-8 PM)');
  }

  // Season-based predictions
  if (input.season === 'rainy_season' || input.season === 'habagat') {
    delayFactor += 30;
    factors.push('Rainy season');
    recommendations.push('Allow extra travel time during rainy season');
  }

  if (input.season === 'christmas_season') {
    delayFactor += 40;
    factors.push('Christmas season traffic');
    recommendations.push('Expect heavy traffic near malls and markets');
  }

  // Weather impact
  if (input.weatherCondition === 'light_rain') {
    delayFactor += 20;
    factors.push('Light rain');
  } else if (input.weatherCondition === 'moderate_rain') {
    delayFactor += 50;
    factors.push('Moderate rain');
    recommendations.push('Avoid flood-prone areas');
  } else if (input.weatherCondition === 'heavy_rain' || input.weatherCondition === 'typhoon') {
    delayFactor += 100;
    factors.push('Heavy rain/typhoon');
    recommendations.push('Consider postponing non-essential trips');
  }

  // holiday impact
  if (input.isHoliday) {
    delayFactor -= 30; // Less traffic on holidays
    factors.push('Public holiday');
    recommendations.push('Good day for travel - lighter traffic expected');
  }

  // Location-specific adjustments
  const hasEDSA = input.locations.some(loc =>
    loc.toLowerCase().includes('edsa')
  );
  const hasC5 = input.locations.some(loc =>
    loc.toLowerCase().includes('c5')
  );

  if (hasEDSA && isRushHour) {
    delayFactor += 20;
    factors.push('EDSA rush hour');
    recommendations.push('Consider C5 as alternative to EDSA');
  }

  if (hasC5 && isRushHour) {
    delayFactor += 10;
    factors.push('C5 traffic');
  }

  // Calculate congestion level
  let congestionLevel: 'low' | 'medium' | 'high' | 'severe';
  if (delayFactor < 30) {
    congestionLevel = 'low';
  } else if (delayFactor < 60) {
    congestionLevel = 'medium';
  } else if (delayFactor < 100) {
    congestionLevel = 'high';
  } else {
    congestionLevel = 'severe';
  }

  // Estimate speed based on congestion
  const baseSpeed = 40; // km/h off-peak
  const speedReduction = Math.min(delayFactor, 80); // Cap at 80% reduction
  const estimatedSpeed = Math.round(baseSpeed * (1 - speedReduction / 100));

  return {
    expectedDelay: Math.min(delayFactor, 150),
    estimatedSpeed,
    congestionLevel,
    factors,
    recommendations: recommendations.slice(0, 5),
  };
}

/**
 * Estimates travel time with traffic considered
 *
 * @param distance - Distance in km
 * @param prediction - Traffic prediction
 * @returns Estimated travel time in minutes
 */
export function estimateTravelTime(
  distance: number,
  prediction: TrafficPrediction
): number {
  const baseTimeMinutes = (distance / prediction.estimatedSpeed) * 60;
  const delayMultiplier = 1 + prediction.expectedDelay / 100;
  return Math.round(baseTimeMinutes * delayMultiplier);
}

/**
 * Gets optimal departure time for arrival target
 *
 * @param targetArrivalTime - Target arrival time (timestamp)
 * @param distance - Distance in km
 * @param prediction - Traffic prediction
 * @returns Recommended departure time (timestamp)
 */
export function getOptimalDepartureTime(
  targetArrivalTime: number,
  distance: number,
  prediction: TrafficPrediction
): number {
  const travelTimeMinutes = estimateTravelTime(distance, prediction);
  const bufferMinutes = prediction.congestionLevel === 'severe' ? 30 : 15;
  const totalMinutesBefore = travelTimeMinutes + bufferMinutes;

  return targetArrivalTime - totalMinutesBefore * 60 * 1000;
}
