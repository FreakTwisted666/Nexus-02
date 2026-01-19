/**
 * SettingsScreen Unit Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import SettingsScreen from '../SettingsScreen';
import { renderWithNavigation, mockNavigation } from '../../__tests__/utils/navigationMocks';

// Mock React Navigation
vi.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
}));

describe('SettingsScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render without crashing', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Settings')).toBeTruthy();
      });
    });

    it('should display company name', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Demo Logistics Inc.')).toBeTruthy();
      });
    });

    it('should display admin badge when admin', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Admin')).toBeTruthy();
      });
    });
  });

  describe('AI Configuration', () => {
    it('should display AI Configuration section', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('AI Configuration')).toBeTruthy();
      });
    });

    it('should display model options', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Gemini 2.0 Flash')).toBeTruthy();
        expect(screen.getByText('Gemini 1.5 Pro')).toBeTruthy();
        expect(screen.getByText('Gemini 1.5 Flash')).toBeTruthy();
      });
    });

    it('should display temperature slider', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Temperature')).toBeTruthy();
        expect(screen.getByText('0.70')).toBeTruthy();
      });
    });

    it('should have temperature preset buttons', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Precise')).toBeTruthy();
        expect(screen.getByText('Balanced')).toBeTruthy();
        expect(screen.getByText('Creative')).toBeTruthy();
      });
    });

    it('should save AI config when save button pressed', async () => {
      const alertSpy = vi.spyOn(Alert, 'alert');
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        fireEvent.press(screen.getByText('Save AI Configuration'));
        expect(alertSpy).toHaveBeenCalledWith('Success', expect.any(String));
      });
    });
  });

  describe('Cost Monitoring', () => {
    it('should display Cost Monitoring section', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Cost Monitoring')).toBeTruthy();
      });
    });

    it('should display today\'s usage', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText(/\$2\.34/)).toBeTruthy();
      });
    });

    it('should display monthly budget progress', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Monthly Budget')).toBeTruthy();
      });
    });
  });

  describe('API Key Management', () => {
    it('should display API Key Management section', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('API Key Management')).toBeTruthy();
      });
    });

    it('should display bring your own key toggle', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Bring Your Own Key')).toBeTruthy();
      });
    });
  });

  describe('Company Settings', () => {
    it('should display Company Settings section', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Company Settings')).toBeTruthy();
      });
    });

    it('should display company name', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Demo Logistics Inc.')).toBeTruthy();
      });
    });

    it('should display fleet size', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Fleet Size')).toBeTruthy();
        expect(screen.getByText('24 Vehicles')).toBeTruthy();
      });
    });
  });

  describe('Audit Log Navigation', () => {
    it('should navigate to audit logs when pressed', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        fireEvent.press(screen.getByText('View Audit Logs'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('AuditLogViewer');
      });
    });
  });

  describe('Loading State', () => {
    it('should display loading indicator initially', () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      expect(screen.getByText('Loading settings...')).toBeTruthy();
    });
  });

  describe('Admin Features', () => {
    it('should display edit budget button for admin', async () => {
      renderWithNavigation(<SettingsScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(screen.getByText('Edit Monthly Budget')).toBeTruthy();
      });
    });
  });
});
