import { describe, it, expect } from 'vitest';

import {
  validateLatitude,
  validateLongitude,
  validateCoordinates,
  validateTimestamp,
  validateAccuracy,
  validateOptionalFields,
  validateGPSLog,
  isAccuracyAcceptable
} from '../validation';

describe('GPS Log Validation', () => {
  describe('validateCoordinates', () => {
    it('should accept valid coordinates (Manila)', () => {
      const result = validateCoordinates(14.5995, 120.9842);
      expect(result.isValid).toBe(true);
    });

    it('should reject latitude < -90', () => {
      const result = validateCoordinates(-91, 120);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Latitude');
    });

    it('should reject latitude > 90', () => {
      const result = validateCoordinates(91, 120);
      expect(result.isValid).toBe(false);
    });

    it('should reject longitude < -180', () => {
      const result = validateCoordinates(14, -181);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Longitude');
    });

    it('should reject longitude > 180', () => {
      const result = validateCoordinates(14, 181);
      expect(result.isValid).toBe(false);
    });

    it('should reject non-number coordinates', () => {
        expect(validateCoordinates(NaN, 120).isValid).toBe(false);
        expect(validateCoordinates(14, NaN).isValid).toBe(false);
    });
  });

  describe('validateTimestamp', () => {
    it('should accept current timestamp', () => {
      const now = Date.now();
      const result = validateTimestamp(now);
      expect(result.isValid).toBe(true);
    });

    it('should reject timestamp too far in past (> 5 mins)', () => {
      const oldTime = Date.now() - 6 * 60 * 1000;
      const result = validateTimestamp(oldTime);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('too old');
    });

    it('should reject timestamp in future (> 30s)', () => {
      const futureTime = Date.now() + 60 * 1000;
      const result = validateTimestamp(futureTime);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('in the future');
    });
    
    it('should accept timestamp slightly in future (clock skew)', () => {
        const slightFuture = Date.now() + 10 * 1000; 
        expect(validateTimestamp(slightFuture).isValid).toBe(true);
    });
  });

  describe('validateAccuracy', () => {
    it('should accept positive accuracy', () => {
      expect(validateAccuracy(10).isValid).toBe(true);
      expect(validateAccuracy(0.5).isValid).toBe(true);
    });

    it('should reject negative accuracy', () => {
      const result = validateAccuracy(-5);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('positive');
    });

    it('should accept poor accuracy (warning only)', () => {
      expect(validateAccuracy(200).isValid).toBe(true);
    });
  });
  
  describe('isAccuracyAcceptable', () => {
      it('should return true for good accuracy', () => {
          expect(isAccuracyAcceptable(10)).toBe(true);
      });
      
      it('should return true for poor but acceptable accuracy', () => {
          expect(isAccuracyAcceptable(200)).toBe(true);
      });

      it('should return false for unacceptable accuracy', () => {
          expect(isAccuracyAcceptable(600)).toBe(false);
      });
      
      it('should return false for negative accuracy', () => {
          expect(isAccuracyAcceptable(-1)).toBe(false);
      });
  });

  describe('validateOptionalFields', () => {
    it('should accept valid optional fields', () => {
      const result = validateOptionalFields(30, 180, 85);
      expect(result.isValid).toBe(true);
    });

    it('should reject negative speed', () => {
      const result = validateOptionalFields(-10);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Speed');
    });

    it('should reject invalid heading', () => {
      expect(validateOptionalFields(undefined, -1).isValid).toBe(false);
      expect(validateOptionalFields(undefined, 360).isValid).toBe(false);
    });

    it('should reject invalid battery', () => {
      expect(validateOptionalFields(undefined, undefined, -1).isValid).toBe(false);
      expect(validateOptionalFields(undefined, undefined, 101).isValid).toBe(false);
    });
    
    it('should ignore undefined fields', () => {
        expect(validateOptionalFields().isValid).toBe(true);
    });
  });

  describe('validateGPSLog', () => {
    it('should pass valid log', () => {
      const log = {
        lat: 14.5,
        lng: 121.0,
        timestamp: Date.now(),
        accuracy: 10
      };
      expect(validateGPSLog(log).isValid).toBe(true);
    });

    it('should fail if coordinates are invalid', () => {
        const log = {
            lat: 200, // invalid
            lng: 121.0,
            timestamp: Date.now(),
            accuracy: 10
        };
        expect(validateGPSLog(log).isValid).toBe(false);
    });
    
     it('should fail if timestamp is invalid', () => {
        const log = {
            lat: 14.5,
            lng: 121.0,
            timestamp: Date.now() - 1000 * 60 * 60, // Old
            accuracy: 10
        };
        expect(validateGPSLog(log).isValid).toBe(false);
    });
  });
});