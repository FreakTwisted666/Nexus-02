/**
 * NEXUS Tracking Widget
 *
 * Embeddable JavaScript widget for displaying shipment tracking information
 * on external websites. Supports bilingual (English/Tagalog) display and
 * real-time polling for status updates.
 *
 * @module widget
 * @version 1.0.0
 *
 * @example
 * ```html
 * <script src="https://cdn.nexusfleet.com/widget.js"></script>
 * <script>
 *   NexusTracking.init({
 *     trackingNumber: 'NXS-2024-001',
 *     language: 'en',
 *     theme: 'light',
 *     pollInterval: 30000
 *   });
 * </script>
 * <div id="nexus-tracking-widget"></div>
 * ```
 */

(function (global) {
  'use strict';

  // ============================================================================
  // Configuration & Constants
  // ============================================================================

  const DEFAULT_CONFIG = {
    trackingNumber: '',
    language: 'en', // 'en' | 'tl'
    theme: 'light', // 'light' | 'dark'
    pollInterval: 30000, // 30 seconds
    apiEndpoint: 'https://api.nexusfleet.com/v1/track',
  };

  const TRANSLATIONS = {
    en: {
      tracking: 'Tracking',
      trackingNumber: 'Tracking Number',
      status: 'Status',
      estimatedDelivery: 'Estimated Delivery',
      currentLocation: 'Current Location',
      timeline: 'Timeline',
      deliveredAt: 'Delivered At',
      proofOfDelivery: 'Proof of Delivery',
      photo: 'Photo',
      signature: 'Signature',
      loading: 'Loading tracking information...',
      error: 'Unable to load tracking information',
      notFound: 'Tracking number not found',
      expired: 'Tracking number has expired',
      pending: 'Pending',
      assigned: 'Assigned',
      inTransit: 'In Transit',
      delivered: 'Delivered',
      failed: 'Failed',
      cancelled: 'Cancelled',
      justNow: 'Just now',
      minutesAgo: '{m}m ago',
      hoursAgo: '{h}h ago',
      daysAgo: '{d}d ago',
    },
    tl: {
      tracking: 'Pagsubaybay',
      trackingNumber: 'Tracking Number',
      status: 'Estado',
      estimatedDelivery: 'Tinatayong Pagkakahatid',
      currentLocation: 'Kasalukuyang Lokasyon',
      timeline: 'Timeline',
      deliveredAt: 'Naihatid Na',
      proofOfDelivery: 'Patunay ng Paghahatid',
      photo: 'Larawan',
      signature: 'Lagda',
      loading: 'Kinakarga ang impormasyon sa pagsubaybay...',
      error: 'Hindi ma-load ang impormasyon sa pagsubaybay',
      notFound: 'Hindi mahanap ang tracking number',
      expired: 'Nag-expire na ang tracking number',
      pending: 'Nakabinbin',
      assigned: 'Naitala',
      inTransit: 'Nasa Daan',
      delivered: 'Naihatid Na',
      failed: 'Nabigo',
      cancelled: 'Kanselado',
      justNow: 'Kakaraan lang',
      minutesAgo: '{m}m na ang nakalipas',
      hoursAgo: '{h}h na ang nakalipas',
      daysAgo: '{d}d na ang nakalipas',
    },
  };

  const STATUS_COLORS = {
    pending: '#64748B', // slate-500
    assigned: '#0EA5E9', // sky-500
    inTransit: '#F59E0B', // amber-500
    delivered: '#10B981', // emerald-500
    failed: '#EF4444', // red-500
    cancelled: '#94A3B8', // slate-400
  };

  // ============================================================================
  // State Management
  // ============================================================================

  let config = { ...DEFAULT_CONFIG };
  let pollTimer = null;
  let eventListeners = {};
  let currentData = null;

  // ============================================================================
  // Event Emitter
  // ============================================================================

  /**
   * Add event listener
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  function on(event, callback) {
    if (!eventListeners[event]) {
      eventListeners[event] = [];
    }
    eventListeners[event].push(callback);
  }

  /**
   * Remove event listener
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  function off(event, callback) {
    if (!eventListeners[event]) return;
    eventListeners[event] = eventListeners[event].filter(cb => cb !== callback);
  }

  /**
   * Emit event to all listeners
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  function emit(event, data) {
    if (!eventListeners[event]) return;
    eventListeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('[NexusTracking] Event listener error:', error);
      }
    });
  }

  // ============================================================================
  // Translation Helper
  // ============================================================================

  /**
   * Get translated string
   * @param {string} key - Translation key
   * @returns {string} Translated string
   */
  function t(key) {
    const lang = config.language;
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
  }

  /**
   * Format relative time
   * @param {number} timestamp - Unix timestamp
   * @returns {string} Formatted time string
   */
  function formatTime(timestamp) {
    const minutes = Math.floor((Date.now() - timestamp) / 60000);

    if (minutes < 1) return t('justNow');
    if (minutes < 60) return t('minutesAgo').replace('{m}', minutes);

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('hoursAgo').replace('{h}', hours);

    const days = Math.floor(hours / 24);
    return t('daysAgo').replace('{d}', days);
  }

  /**
   * Format date
   * @param {number} timestamp - Unix timestamp
   * @returns {string} Formatted date string
   */
  function formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString(config.language === 'tl' ? 'fil-PH' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  // ============================================================================
  // API Calls
  // ============================================================================

  /**
   * Fetch tracking data from API
   * @returns {Promise<Object>} Tracking data
   */
  async function fetchTrackingData() {
    const url = `${config.apiEndpoint}/${config.trackingNumber}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(t('notFound'));
      }
      if (response.status === 410) {
        throw new Error(t('expired'));
      }
      throw new Error(t('error'));
    }

    return await response.json();
  }

  // ============================================================================
  // Rendering
  // ============================================================================

  /**
   * Get status display name
   * @param {string} status - Status key
   * @returns {string} Display name
   */
  function getStatusDisplay(status) {
    const statusMap = {
      pending: 'pending',
      assigned: 'assigned',
      inTransit: 'inTransit',
      delivered: 'delivered',
      failed: 'failed',
      cancelled: 'cancelled',
    };
    return t(statusMap[status] || status);
  }

  /**
   * Render widget container
   */
  function renderContainer() {
    const container = document.getElementById('nexus-tracking-widget');
    if (!container) return;

    const isDark = config.theme === 'dark';
    const bgColor = isDark ? '#1e293b' : '#ffffff';
    const textColor = isDark ? '#f1f5f9' : '#0f172a';
    const borderColor = isDark ? '#334155' : '#e2e8f0';

    container.innerHTML = `
      <div class="nexus-tracking-widget" data-theme="${config.theme}">
        <style>
          .nexus-tracking-widget {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: ${bgColor};
            color: ${textColor};
            border-radius: 12px;
            border: 1px solid ${borderColor};
            padding: 20px;
            max-width: 400px;
            margin: 0 auto;
            box-sizing: border-box;
          }
          .nexus-tracking-widget * {
            box-sizing: border-box;
          }
          .nexus-tracking-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid ${borderColor};
          }
          .nexus-tracking-title {
            font-weight: 600;
            font-size: 16px;
          }
          .nexus-tracking-language-toggle {
            background: ${isDark ? '#334155' : '#e2e8f0'};
            border: none;
            padding: 4px 12px;
            border-radius: 16px;
            font-size: 12px;
            cursor: pointer;
            color: ${textColor};
          }
          .nexus-tracking-number {
            font-size: 14px;
            margin-bottom: 12px;
          }
          .nexus-tracking-number strong {
            font-weight: 600;
          }
          .nexus-tracking-status {
            display: flex;
            align-items: center;
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 16px;
          }
          .nexus-status-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            margin-right: 10px;
          }
          .nexus-timeline {
            margin-top: 16px;
          }
          .nexus-timeline-title {
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 12px;
          }
          .nexus-timeline-item {
            display: flex;
            padding: 8px 0;
            border-left: 2px solid ${borderColor};
            padding-left: 16px;
            margin-left: 4px;
            position: relative;
          }
          .nexus-timeline-item::before {
            content: '';
            position: absolute;
            left: -6px;
            top: 12px;
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: ${bgColor};
            border: 2px solid ${borderColor};
          }
          .nexus-timeline-time {
            font-size: 12px;
            opacity: 0.7;
          }
          .nexus-tracking-loading {
            text-align: center;
            padding: 40px 20px;
          }
          .nexus-tracking-spinner {
            border: 2px solid ${borderColor};
            border-top-color: #0EA5E9;
            border-radius: 50%;
            width: 32px;
            height: 32px;
            margin: 0 auto 12px;
            animation: nexus-spin 0.8s linear infinite;
          }
          .nexus-tracking-error {
            text-align: center;
            padding: 20px;
            color: #EF4444;
          }
          .nexus-tracking-empty {
            text-align: center;
            padding: 40px 20px;
            opacity: 0.6;
          }
          @keyframes nexus-spin {
            to { transform: rotate(360deg); }
          }
          .nexus-pod-section {
            margin-top: 16px;
            padding-top: 16px;
            border-top: 1px solid ${borderColor};
          }
          .nexus-pod-link {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            color: #0EA5E9;
            text-decoration: none;
            font-size: 14px;
          }
          .nexus-pod-link:hover {
            text-decoration: underline;
          }
        </style>
        <div id="nexus-tracking-content"></div>
      </div>
    `;
  }

  /**
   * Render loading state
   */
  function renderLoading() {
    const content = document.getElementById('nexus-tracking-content');
    if (!content) return;

    content.innerHTML = `
      <div class="nexus-tracking-loading">
        <div class="nexus-tracking-spinner"></div>
        <div>${t('loading')}</div>
      </div>
    `;
  }

  /**
   * Render error state
   * @param {string} message - Error message
   */
  function renderError(message) {
    const content = document.getElementById('nexus-tracking-content');
    if (!content) return;

    content.innerHTML = `
      <div class="nexus-tracking-error">
        <div>${message}</div>
      </div>
    `;
    emit('error', { message });
  }

  /**
   * Render tracking data
   * @param {Object} data - Tracking data
   */
  function renderData(data) {
    const content = document.getElementById('nexus-tracking-content');
    if (!content) return;

    const statusColor = STATUS_COLORS[data.status] || STATUS_COLORS.pending;
    const statusDisplay = getStatusDisplay(data.status);

    let timelineHTML = '';
    if (data.timeline && data.timeline.length > 0) {
      timelineHTML = `
        <div class="nexus-timeline">
          <div class="nexus-timeline-title">${t('timeline')}</div>
          ${data.timeline.map(item => `
            <div class="nexus-timeline-item">
              <div>
                <div style="font-weight: 500;">${item.description}</div>
                <div class="nexus-timeline-time">${formatTime(item.timestamp)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    let podHTML = '';
    if (data.proofOfDelivery && data.proofOfDelivery.photoUrl) {
      podHTML = `
        <div class="nexus-pod-section">
          <a href="${data.proofOfDelivery.photoUrl}" target="_blank" class="nexus-pod-link">
            📷 ${t('proofOfDelivery')}
          </a>
        </div>
      `;
    }

    content.innerHTML = `
      <div class="nexus-tracking-header">
        <div class="nexus-tracking-title">${t('tracking')}</div>
        <button class="nexus-tracking-language-toggle" onclick="NexusTracking.toggleLanguage()">
          ${config.language.toUpperCase()}
        </button>
      </div>

      <div class="nexus-tracking-number">
        <strong>${t('trackingNumber')}:</strong> ${data.trackingNumber}
      </div>

      <div class="nexus-tracking-status" style="background: ${statusColor}20;">
        <div class="nexus-status-dot" style="background: ${statusColor};"></div>
        <div>
          <div style="font-weight: 600;">${statusDisplay}</div>
          <div style="font-size: 13px; opacity: 0.8;">${data.statusDescription || ''}</div>
        </div>
      </div>

      ${data.estimatedDelivery ? `
        <div style="margin-bottom: 16px;">
          <div style="font-size: 13px; opacity: 0.7;">${t('estimatedDelivery')}</div>
          <div style="font-weight: 500;">${formatDate(data.estimatedDelivery)}</div>
        </div>
      ` : ''}

      ${timelineHTML}
      ${podHTML}
    `;

    currentData = data;
    emit('loaded', data);
  }

  // ============================================================================
  // Public API
  // ============================================================================

  /**
   * Initialize the tracking widget
   * @param {Object} options - Configuration options
   */
  function init(options) {
    // Merge config
    config = { ...DEFAULT_CONFIG, ...options };

    if (!config.trackingNumber) {
      console.error('[NexusTracking] trackingNumber is required');
      return;
    }

    // Render container
    renderContainer();

    // Initial load
    load();

    // Start polling
    startPolling();

    emit('initialized', config);
  }

  /**
   * Load tracking data
   */
  async function load() {
    try {
      emit('loading');
      renderLoading();

      const data = await fetchTrackingData();
      renderData(data);
      emit('success', data);
    } catch (error) {
      renderError(error.message);
      emit('error', error);
    }
  }

  /**
   * Start polling for updates
   */
  function startPolling() {
    stopPolling();

    if (config.pollInterval > 0) {
      pollTimer = setInterval(() => {
        load();
      }, config.pollInterval);
    }
  }

  /**
   * Stop polling for updates
   */
  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  /**
   * Set language
   * @param {string} language - 'en' | 'tl'
   */
  function setLanguage(language) {
    config.language = language;

    if (currentData) {
      renderData(currentData);
    }

    emit('languageChanged', language);
  }

  /**
   * Toggle between languages
   */
  function toggleLanguage() {
    setLanguage(config.language === 'en' ? 'tl' : 'en');
  }

  /**
   * Update tracking number
   * @param {string} trackingNumber - New tracking number
   */
  function setTrackingNumber(trackingNumber) {
    config.trackingNumber = trackingNumber;
    currentData = null;
    load();
  }

  /**
   * Set theme
   * @param {string} theme - 'light' | 'dark'
   */
  function setTheme(theme) {
    config.theme = theme;
    renderContainer();

    if (currentData) {
      renderData(currentData);
    }
  }

  /**
   * Destroy the widget
   */
  function destroy() {
    stopPolling();
    eventListeners = {};
    currentData = null;

    const container = document.getElementById('nexus-tracking-widget');
    if (container) {
      container.innerHTML = '';
    }

    emit('destroyed');
  }

  /**
   * Get current tracking data
   * @returns {Object|null} Current tracking data
   */
  function getData() {
    return currentData;
  }

  // ============================================================================
  // Export Public API
  // ============================================================================

  global.NexusTracking = {
    init,
    load,
    on,
    off,
    setLanguage,
    toggleLanguage,
    setTrackingNumber,
    setTheme,
    destroy,
    getData,
    // Internal methods for testing
    _config: () => config,
  };

  // Auto-initialize if data attribute is present
  document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('nexus-tracking-widget');
    if (container && container.dataset.trackingNumber) {
      init({
        trackingNumber: container.dataset.trackingNumber,
        language: container.dataset.language || 'en',
        theme: container.dataset.theme || 'light',
        pollInterval: parseInt(container.dataset.pollInterval || '30000', 10),
      });
    }
  });

})(typeof window !== 'undefined' ? window : global);
