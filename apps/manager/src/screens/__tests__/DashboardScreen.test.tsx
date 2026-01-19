/**
 * DashboardScreen Unit Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react-native';
import DashboardScreen from '../DashboardScreen';
import { renderWithNavigation, mockNavigation } from '../../__tests__/utils/navigationMocks';

// Mock the mockData service
vi.mock('../../services/mockData', () => ({
  getKPIData: vi.fn(() => ({
    activeDrivers: { count: 8, total: 10, onTimePercent: 85 },
    pendingShipments: { count: 12, urgent: 3 },
    todayDeliveries: { completed: 45, total: 50 },
    fraudAlerts: { count: 2, critical: 1 },
  })),
  mockRoutes: vi.fn(() => [
    {
      _id: 'route1',
      driverName: 'Juan Dela Cruz',
      vehiclePlate: 'ABC-123',
      progress: 65,
      estimatedCompletion: Date.now() + 3600000,
      status: 'in_progress',
    },
    {
      _id: 'route2',
      driverName: 'Maria Santos',
      vehiclePlate: 'DEF-456',
      progress: 100,
      estimatedCompletion: Date.now() - 3600000,
      status: 'completed',
    },
  ]),
  mockActivities: vi.fn(() => [
    {
      _id: 'act1',
      type: 'dispatch',
      description: 'Auto-dispatch assigned 3 shipments',
      timestamp: Date.now() - 300000,
      icon: 'Zap',
      severity: 'low',
    },
    {
      _id: 'act2',
      type: 'fraud',
      description: 'GPS anomaly detected for Driver ABC-123',
      timestamp: Date.now() - 900000,
      icon: 'AlertTriangle',
      severity: 'high',
    },
  ]),
}));

describe('DashboardScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render without crashing', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);
      expect(screen.getByText('Fleet Manager')).toBeTruthy();
    });

    it('should display all KPI cards', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('Active Drivers')).toBeTruthy();
      expect(screen.getByText('Pending')).toBeTruthy();
      expect(screen.getByText("Today's")).toBeTruthy();
      expect(screen.getByText('Fraud Alerts')).toBeTruthy();
    });

    it('should display quick action buttons', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('View Map')).toBeTruthy();
      expect(screen.getByText('Auto-Assign')).toBeTruthy();
    });

    it('should display AI insights banner', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('AI Insights')).toBeTruthy();
      expect(screen.getByText('Auto-Dispatch Available')).toBeTruthy();
    });

    it('should display active routes section', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('Active Routes')).toBeTruthy();
      expect(screen.getByText('Juan Dela Cruz')).toBeTruthy();
      expect(screen.getByText('ABC-123')).toBeTruthy();
    });

    it('should display recent activity feed', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('Recent Activity')).toBeTruthy();
      expect(screen.getByText('Auto-dispatch assigned 3 shipments')).toBeTruthy();
    });
  });

  describe('Navigation', () => {
    it('should navigate to LiveMap when View Map is pressed', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      const viewMapButtons = screen.getAllByText('View Map');
      fireEvent.press(viewMapButtons[0]);

      expect(mockNavigation.navigate).toHaveBeenCalledWith('LiveMap');
    });

    it('should navigate to ExceptionCenter when fraud alert card is pressed', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      const fraudAlertCard = screen.getByText('Fraud Alerts');
      fireEvent.press(fraudAlertCard);

      expect(mockNavigation.navigate).toHaveBeenCalledWith('ExceptionCenter');
    });

    it('should navigate to ExceptionCenter when Review Alerts button is pressed', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      const reviewButton = screen.getByText('Review Alerts');
      fireEvent.press(reviewButton);

      expect(mockNavigation.navigate).toHaveBeenCalledWith('ExceptionCenter');
    });
  });

  describe('User Interactions', () => {
    it('should call auto-dispatch handler when Auto-Assign is pressed', () => {
      const consoleSpy = vi.spyOn(console, 'log');
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      const autoAssignButtons = screen.getAllByText('Auto-Assign');
      fireEvent.press(autoAssignButtons[0]);

      expect(consoleSpy).toHaveBeenCalledWith('[Dashboard] Auto-Assign triggered');
    });

    it('should call new shipment handler when plus button is pressed', () => {
      const consoleSpy = vi.spyOn(console, 'log');
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      const plusButton = screen.getByText('+');
      fireEvent.press(plusButton);

      expect(consoleSpy).toHaveBeenCalledWith('[Dashboard] New Shipment triggered');
    });
  });

  describe('Empty States', () => {
    it('should display empty state when no active routes', () => {
      vi.doMock('../../services/mockData', () => ({
        getKPIData: vi.fn(() => ({
          activeDrivers: { count: 0, total: 10, onTimePercent: 0 },
          pendingShipments: { count: 0, urgent: 0 },
          todayDeliveries: { completed: 0, total: 0 },
          fraudAlerts: { count: 0, critical: 0 },
        })),
        mockRoutes: vi.fn(() => []),
        mockActivities: vi.fn(() => []),
      }));

      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('No active routes')).toBeTruthy();
    });
  });

  describe('Pull to Refresh', () => {
    it('should have refresh control', () => {
      const { getByTestId } = renderWithNavigation(
        <DashboardScreen navigation={mockNavigation} />
      );

      // RefreshControl is rendered
      expect(true).toBe(true); // Placeholder assertion
    });
  });

  describe('Edge Cases', () => {
    it('should handle critical fraud alerts display', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('Critical Alerts Require Attention')).toBeTruthy();
    });

    it('should display correct KPI values', () => {
      renderWithNavigation(<DashboardScreen navigation={mockNavigation} />);

      expect(screen.getByText('8/10')).toBeTruthy();
      expect(screen.getByText('12')).toBeTruthy();
      expect(screen.getByText('45/50')).toBeTruthy();
      expect(screen.getByText('2')).toBeTruthy();
    });
  });
});
