# Detox Testing Quick Reference

Quick reference guide for writing Detox E2E tests for NEXUS mobile apps.

## Table of Contents

- [Element Matchers](#element-matchers)
- [Assertions](#assertions)
- [Actions](#actions)
- [Waiting Strategies](#waiting-strategies)
- [Test Helpers](#test-helpers)
- [Common Patterns](#common-patterns)
- [Test IDs](#test-ids)

## Element Matchers

### By Test ID (Recommended)

```typescript
// Single element
element(by.id('submit-button'))

// Multiple elements
element(by.id('list-item').atIndex(0))
```

### By Text

```typescript
// Exact match
element(by.text('Submit'))

// Partial match (regex)
element(by.text(/submit/i))

// Contains text
element(withText('Submit'))
```

### By Label (Accessibility)

```typescript
// Exact label
element(by.label('Submit Button'))

// Partial label
element(by.label(/button/i))
```

### By Traits

```typescript
// Single trait
element(by.traits(['button']))

// Multiple traits
element(by.traits(['button', 'selected']))
```

### Combined Matchers

```typescript
// With ancestor
element(by.id('submit-button').withAncestor(by.id('form')))

// With descendant
element(by.id('container').withDescendant(by.text('Submit')))

// Multiple conditions
element(by.text('Submit').and(by.id('button')))
```

## Assertions

### Visibility

```typescript
// Is visible
await expect(element).toBeVisible();

// Is not visible
await expect(element).not.toBeVisible();

// With timeout
await expect(element).toBeVisible().withTimeout(5000);
```

### Existence

```typescript
// Exists
await expect(element).toExist();

// Does not exist
await expect(element).not.toExist();
```

### Text Content

```typescript
// Exact text
await expect(element).toHaveText('Submit');

// Contains text
await expect(element).toHaveText(/submit/i);

// Not contain text
await expect(element).not.toHaveText('Cancel');
```

### Attributes

```typescript
// Label
await expect(element).toHaveLabel('Button');

// ID
await expect(element).toHaveId('submit-button');
```

## Actions

### Tap

```typescript
// Single tap
await element.tap();

// Tap at specific point
await element.tap({ x: 10, y: 20 });

// Multi-tap
await element.multiTap(3);
```

### Type Text

```typescript
// Type into text field
await element.typeText('Hello World');

// Replace text
await element.replaceText('New Text');

// Clear text
await element.clearText();
```

### Scroll

```typescript
// Scroll to bottom
await element.scrollTo('bottom');

// Scroll to top
await element.scrollTo('top');

// Scroll by amount
await element.scrollTo('bottom', 500, 0.5);
```

### Swipe

```typescript
// Swipe in direction
await element.swipe('left');
await element.swipe('right');
await element.swipe('up');
await element.swipe('down');

// Swipe with speed
await element.swipe('left', 'fast');
await element.swipe('left', 'slow');
```

## Waiting Strategies

### waitFor

```typescript
// Wait for visible
await waitFor(element).toBeVisible();

// With timeout
await waitFor(element).toBeVisible().withTimeout(10000);

// Wait while visible
while (await waitFor(element).toBeVisible().catch(() => false)) {
  await device.reloadReactNative();
}
```

### Polling

```typescript
// Custom polling
while (true) {
  try {
    await expect(element).toBeVisible();
    break;
  } catch {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}
```

## Test Helpers

### From `e2e/helpers.js`

```typescript
import { reloadApp, waitForElement, tapAndWait, isElementVisible, scrollIntoView } from '../../e2e/helpers';

// Reload app
await reloadApp();

// Wait for element
await waitForElement(element, 10000);

// Tap and wait for navigation
await tapAndWait(button);

// Check if visible
if (await isElementVisible(modal)) {
  await modal.tap();
}

// Scroll into view
await scrollIntoView(scrollableList, targetItem);
```

### From `e2e/types.ts`

```typescript
import { byTestID, byTextContent, expectVisible, Timeouts } from '../../e2e/types';

// Create element by testID
const button = byTestID('submit-button');

// Create element by text
const title = byTextContent('Welcome');

// Expect visible with timeout
await expectVisible(button, Timeouts.LONG);
```

## Common Patterns

### Login Flow

```typescript
it('should login successfully', async () => {
  const emailInput = element(by.id('email-input'));
  const passwordInput = element(by.id('password-input'));
  const loginButton = element(by.id('login-button'));

  await emailInput.typeText('test@example.com');
  await passwordInput.typeText('password123');
  await loginButton.tap();

  // Wait for dashboard
  const dashboard = element(by.id('dashboard-screen'));
  await waitForElement(dashboard, 10000);
});
```

### List Interaction

```typescript
it('should select item from list', async () => {
  const list = element(by.id('items-list'));
  const item = element(by.id('item-5'));

  // Scroll to item
  await scrollIntoView(list, item);

  // Tap item
  await item.tap();

  // Verify detail screen
  const detailScreen = element(by.id('item-detail-screen'));
  await waitForElement(detailScreen);
});
```

### Modal/Alert Interaction

```typescript
it('should handle confirmation modal', async () => {
  const deleteButton = element(by.id('delete-button'));
  await deleteButton.tap();

  // Wait for modal
  const modal = element(by.id('confirmation-modal'));
  await waitForElement(modal);

  // Confirm
  const confirmButton = element(by.id('confirm-button'));
  await confirmButton.tap();

  // Verify modal closed
  await waitFor(modal).not.toBeVisible();
});
```

### Form Validation

```typescript
it('should show validation error', async () => {
  const submitButton = element(by.id('submit-button'));
  await submitButton.tap();

  // Wait for error
  const errorMessage = element(by.id('error-message'));
  await waitForElement(errorMessage);

  // Verify error text
  await expect(errorMessage).toHaveText(/required/i);
});
```

### Navigation Testing

```typescript
it('should navigate between screens', async () => {
  const profileTab = element(by.id('tab-profile'));
  await profileTab.tap();

  const profileScreen = element(by.id('profile-screen'));
  await waitForElement(profileScreen);

  const settingsButton = element(by.id('settings-button'));
  await settingsButton.tap();

  const settingsScreen = element(by.id('settings-screen'));
  await waitForElement(settingsScreen);
});
```

### Async Operations

```typescript
it('should handle async data loading', async () => {
  const list = element(by.id('data-list'));
  const loadingIndicator = element(by.id('loading-indicator'));

  // Wait for loading to finish
  await waitFor(loadingIndicator).not.toBeVisible().withTimeout(15000);

  // Verify data loaded
  const firstItem = element(by.id('item-0'));
  await waitForElement(firstItem);
});
```

## Test IDs

### Naming Convention

Use lowercase with hyphens separating words:

```typescript
// Screens
'dashboard-screen'
'shipment-detail-screen'
'ai-command-screen'

// Components
'submit-button'
'driver-card'
'exception-list'

// Inputs
'email-input'
'password-input'
'search-field'

// Navigation
'tab-dashboard'
'tab-map'
'back-button'
```

### React Native Component

```typescript
<TouchableOpacity
  testID="submit-button"
  onPress={handleSubmit}
  accessibilityLabel="Submit Form"
  accessible={true}
>
  <Text>Submit</Text>
</TouchableOpacity>
```

### With Accessibility

```typescript
<View
  testID="driver-card"
  accessible={true}
  accessibilityLabel="Driver: John Doe"
  accessibilityHint="Tap to view driver details"
>
  {/* Content */}
</View>
```

## Debugging

### Pause Execution

```typescript
// Pause for manual inspection
await device.pause();

// Pause with timeout
await device.pause(10000); // 10 seconds
```

### Take Screenshot

```typescript
// Take screenshot
await device.takeScreenshot('test-scenario');

// With timestamp
await device.takeScreenshot(`test-${Date.now()}`);
```

### Get Attributes

```typescript
// Get text
const text = await element.getAttributes();
console.log(text.text);

// Get label
const label = await element.getAttributes();
console.log(label.label);
```

### Log Element Tree

```typescript
// Log all elements with testID
const allElements = element(by.label(/.*/));
console.log(await allElements.getAttributes());
```

## Best Practices

1. **Always use testID** instead of text-based selectors
2. **Wait for elements** explicitly instead of using hard delays
3. **Reset app state** between tests with `reloadApp()`
4. **Keep tests focused** - one assertion per test when possible
5. **Use descriptive test names** that explain what is being tested
6. **Clean up test data** in `afterAll` hooks
7. **Avoid flaky tests** by ensuring proper waiting strategies
8. **Use type definitions** for better IDE support

## Performance Tips

1. **Reuse element matchers** instead of creating new ones
2. **Use `beforeAll`** for setup that only needs to run once
3. **Avoid unnecessary waits** - only wait when needed
4. **Parallelize tests** where possible (different suites)
5. **Use test-specific data** to avoid conflicts
