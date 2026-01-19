/**
 * VPN Detection Service
 *
 * Detects if VPN or proxy is active on the device
 * Used for fraud prevention - drivers shouldn't be able to spoof locations
 */
import { Platform, NativeModules, StatusBar } from 'react-native';

export class VPNDetector {
  private static isVPNActiveCache: boolean | null = null;
  private static lastCheckTime = 0;
  private static CACHE_DURATION = 30000; // 30 seconds

  /**
   * Check if VPN is currently active
   */
  static async isVPNActive(): Promise<boolean> {
    // Use cached result if still valid
    const now = Date.now();
    if (this.isVPNActiveCache !== null && now - this.lastCheckTime < this.CACHE_DURATION) {
      return this.isVPNActiveCache;
    }

    // Perform actual VPN detection
    const isVPN = await this.detectVPN();
    
    // Update cache
    this.isVPNActiveCache = isVPN;
    this.lastCheckTime = now;

    return isVPN;
  }

  /**
   * Core VPN detection logic
   */
  private static async detectVPN(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        return await this.detectVPNAndroid();
      } else if (Platform.OS === 'ios') {
        return await this.detectVPNIOS();
      }
      return false;
    } catch (error) {
      console.error('VPN detection failed:', error);
      return false; // Fail safe - don't block if detection fails
    }
  }

  /**
   * Android VPN detection
   */
  private static async detectVPNAndroid(): Promise<boolean> {
    try {
      // In production, use react-native-vpn-check or similar
      // const VPNChecker = NativeModules.VPNChecker;
      // if (VPNChecker) {
      //   return await VPNChecker.isVPNEnabled();
      // }

      // Fallback: Check network interface names
      // Common VPN interface names: tun, ppp, pptp, l2tp
      // This requires additional native modules
      
      // Simple implementation for demo
      return false;
    } catch (error) {
      console.error('Android VPN detection failed:', error);
      return false;
    }
  }

  /**
   * iOS VPN detection
   */
  private static async detectVPNIOS(): Promise<boolean> {
    try {
      // iOS VPN detection is challenging without proper entitlements
      // In production, use NetworkExtension framework or similar
      
      // Check for common VPN profile names (limited effectiveness)
      // This would need a native module
      
      return false;
    } catch (error) {
      console.error('iOS VPN detection failed:', error);
      return false;
    }
  }

  /**
   * Clear the VPN detection cache
   */
  static clearCache(): void {
    this.isVPNActiveCache = null;
    this.lastCheckTime = 0;
  }

  /**
   * Get VPN status with additional info
   */
  static async getVPNStatus(): Promise<{
    isActive: boolean;
    lastChecked: number;
    confidence: 'high' | 'medium' | 'low';
  }> {
    const isActive = await this.isVPNActive();
    
    return {
      isActive,
      lastChecked: this.lastCheckTime,
      confidence: 'medium', // In production, this would be based on detection method
    };
  }
}
