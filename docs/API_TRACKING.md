# NEXUS Public Tracking API

> **Phase 2 Feature** - Customer-facing shipment tracking

## Overview

The NEXUS Public Tracking API allows end customers and B2B partners to track shipment status without requiring authentication. This enables logistics companies using NEXUS to provide transparency to their customers.

## Quick Start

```bash
# Public tracking endpoint (no auth required)
curl https://api.nexusfleet.com/v1/track/NXS-123456789

# Response
{
  "trackingNumber": "NXS-123456789",
  "status": "in_transit",
  "statusDescription": "Package is on the way / Nasa daan ang padala",
  "estimatedDelivery": "2025-01-21T15:00:00Z",
  "currentLocation": {
    "city": "Makati",
    "province": "Metro Manila"
  },
  "timeline": [...]
}
```

---

## Public API (No Authentication)

### GET /v1/track/:trackingNumber

Retrieve shipment status by tracking number. No authentication required.

#### URL Parameters

| Parameter | Type | Example | Description |
|-----------|------|---------|-------------|
| `trackingNumber` | string | `NXS-123456789` | Public tracking token |

#### Response Schema

```typescript
interface TrackingResponse {
  trackingNumber: string;
  status: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'failed' | 'cancelled';
  statusDescription: string; // Bilingual: Tagalog + English
  estimatedDelivery: string | null; // ISO 8601 timestamp
  currentLocation: {
    city: string;
    province: string;
  } | null;
  timeline: Array<{
    status: string;
    timestamp: number; // Unix timestamp
    description: string;
  }>;
  deliveredAt: number | null;
  proofOfDelivery: {
    photoUrl: string | null; // Signed URL, expires in 1 hour
    signature: boolean;
  } | null;
}
```

#### Status Descriptions (Bilingual)

| Status | English | Tagalog |
|--------|---------|---------|
| `pending` | "Waiting for driver assignment" | "Naghihintay ng driver" |
| `assigned` | "Driver assigned" | "May driver na" |
| `in_transit` | "Package is on the way" | "Nasa daan ang padala" |
| `delivered` | "Package delivered" | "Naihatid na ang padala" |
| `failed` | "Delivery attempted - will retry" | "Hindi maabot - muling subukan" |
| `cancelled` | "Delivery cancelled" | "Kinansela ang paghahatid" |

#### Error Responses

```typescript
// 404 - Tracking number not found
{
  "error": "not_found",
  "message": "No shipment found with this tracking number"
}

// 429 - Rate limit exceeded
{
  "error": "rate_limited",
  "message": "Too many requests. Please try again in 60 seconds.",
  "retryAfter": 60
}
```

---

## Partner API (API Key Required)

### GET /v1/shipments/:trackingNumber

Retrieve detailed shipment information for B2B partners. Requires API key authentication.

#### Headers

| Header | Value |
|--------|-------|
| `Authorization` | `Bearer <api_key>` |

#### Response Schema (Extended)

```typescript
interface B2BTrackingResponse extends TrackingResponse {
  customerName: string;
  deliveryAddress: string;
  customerPhone: string; // Last 4 digits only: ***-***-1234
  items: Array<{
    description: string;
    weight: number;
  }>;
  driver: {
    name: string;
    phone: string; // Last 4 digits only
  } | null;
  vehicle: {
    plateNumber: string;
    type: string;
  } | null;
}
```

---

## API Key Management

### Generate API Key (Manager App)

Managers can create API keys from the NEXUS Manager App:

1. Go to Settings → API Keys
2. Tap "Create New Key"
3. Enter a name (e.g., "Shopify Integration")
4. Select scopes: `read:tracking`, `read:shipments`
5. Copy the key (shown only once)

### API Key Scopes

| Scope | Description |
|-------|-------------|
| `read:tracking` | Access public tracking endpoint |
| `read:shipments` | Access detailed shipment info |
| `write:shipments` | Create/update shipments (future) |

### Security Best Practices

- Store API keys securely (environment variables, secret manager)
- Never expose API keys in client-side code
- Rotate keys every 90 days
- Revoke unused keys immediately
- Use least privilege principle (only required scopes)

---

## Tracking Widget

### Embed the Widget

Add the tracking widget to any website:

```html
<script
  src="https://track.nexusfleet.com/widget.js"
  data-tracking-number="NXS-123456789"
  data-language="en"
  data-theme="light"
  data-brand-color="#0EA5E9">
</script>
<div id="nexus-tracking-widget"></div>
```

### Widget Configuration

| Attribute | Values | Default | Description |
|-----------|--------|---------|-------------|
| `data-tracking-number` | Tracking ID | - | **Required** |
| `data-language` | `en`, `tl`, `both` | `both` | Language toggle visibility |
| `data-theme` | `light`, `dark`, `auto` | `auto` | Widget appearance |
| `data-brand-color` | Hex color | `#0EA5E9` | Brand accent color |
| `data-show-logo` | `true`, `false` | `true` | Show company logo |
| `data-refresh-interval` | Seconds (30-300) | `30` | Status refresh interval |

### Widget Events

The widget emits custom events for integration:

```javascript
document.addEventListener('nexus:tracking:loaded', (e) => {
  console.log('Widget loaded', e.detail);
});

document.addEventListener('nexus:tracking:status_change', (e) => {
  console.log('Status changed', e.detail.status);
});
```

---

## Rate Limiting

| Tier | Limit |
|------|-------|
| **Public (IP-based)** | 100 requests/minute |
| **Free Plan** | 1,000 requests/day |
| **Pro Plan** | 10,000 requests/day |
| **Enterprise** | Custom |

Rate limit headers are included in all responses:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705852800
```

---

## Security & Privacy

### Data Exposure Policy

The public API intentionally **excludes** sensitive information:

| Data Field | Public API | Partner API |
|------------|------------|-------------|
| Status | ✅ | ✅ |
| City/Province | ✅ | ✅ |
| Timeline | ✅ | ✅ |
| POD Photo | ✅ (signed URL) | ✅ |
| Customer Name | ❌ | ✅ |
| Full Address | ❌ | ✅ |
| Phone Number | ❌ | ✅ (last 4 digits) |
| GPS Coordinates | ❌ | ❌ |

### Signed URLs

POD photos are served via signed URLs that:
- Expire after 1 hour
- Are tied to the requesting IP
- Cannot be shared or bookmarked

---

## Error Handling

### Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| `not_found` | 404 | Tracking number not found |
| `rate_limited` | 429 | Rate limit exceeded |
| `invalid_key` | 401 | Invalid API key |
| `expired_key` | 401 | API key has expired |
| `insufficient_scope` | 403 | API key lacks required scope |

### Retry Strategy

For rate-limited requests, use the `retryAfter` header:

```javascript
const response = await fetch('https://api.nexusfleet.com/v1/track/NXS-123');

if (response.status === 429) {
  const retryAfter = response.headers.get('X-RateLimit-Reset');
  setTimeout(() => retry(), (retryAfter - Date.now() / 1000) * 1000);
}
```

---

## Integration Examples

### JavaScript/TypeScript

```typescript
const NEXUS_API_URL = 'https://api.nexusfleet.com/v1';

async function trackShipment(trackingNumber: string) {
  const response = await fetch(`${NEXUS_API_URL}/track/${trackingNumber}`);

  if (!response.ok) {
    throw new Error(await response.json().message);
  }

  return await response.json();
}

// Usage
const status = await trackShipment('NXS-123456789');
console.log(status.statusDescription);
```

### Python

```python
import requests

def track_shipment(tracking_number: str) -> dict:
    url = f"https://api.nexusfleet.com/v1/track/{tracking_number}"
    response = requests.get(url)
    response.raise_for_status()
    return response.json()

# Usage
status = track_shipment("NXS-123456789")
print(status["statusDescription"])
```

### PHP

```php
function trackShipment(string $trackingNumber): array {
    $url = "https://api.nexusfleet.com/v1/track/" . $trackingNumber;
    $response = file_get_contents($url);
    return json_decode($response, true);
}

// Usage
$status = trackShipment("NXS-123456789");
echo $status["statusDescription"];
```

---

## Webhooks (Future)

Partners can register webhooks to receive real-time shipment updates:

```typescript
// Webhook payload
interface WebhookPayload {
  event: 'shipment.status_changed' | 'shipment.delivered' | 'shipment.failed';
  trackingNumber: string;
  timestamp: number;
  data: {
    oldStatus: string;
    newStatus: string;
  };
}
```

**Coming in Phase 2, Sprint 3**

---

## Support

- **Documentation**: https://docs.nexusfleet.com
- **API Status**: https://status.nexusfleet.com
- **Support Email**: api-support@nexusfleet.com
- **Community**: https://github.com/nexusfleet/discussions

---

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Status**: Phase 2 - Design Complete, Implementation Pending
