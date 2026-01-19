/**
 * NEXUS Fleet Management Platform
 *
 * Test Fixtures: Users
 *
 * Pre-defined test users with various roles for testing authentication,
 * authorization, and role-based access control.
 *
 * @module convex/__tests__/fixtures/users
 */

import type { Doc, Id } from '../../_generated/dataModel';

/**
 * Test Manager User
 *
 * Role: manager
 * Full access to company operational data, can trigger AI mutations
 */
export const testManagerUser: Doc<'users'> & { role: 'manager' } = {
  _id: 'user_manager_001' as Id<'users'>,
  clerkUserId: 'clerk_manager_001',
  email: 'manager@nexus-test.ph',
  name: 'Roberto Reyes',
  role: 'manager',
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  phone: '+639171234567',
  createdAt: Date.now() - 90 * 24 * 60 * 60 * 1000, // 90 days ago
  updatedAt: Date.now() - 1 * 60 * 60 * 1000, // 1 hour ago
  status: 'active',
};

/**
 * Test Admin User
 *
 * Role: admin
 * Full manager access plus system configuration capabilities
 */
export const testAdminUser: Doc<'users'> & { role: 'admin' } = {
  _id: 'user_admin_001' as Id<'users'>,
  clerkUserId: 'clerk_admin_001',
  email: 'admin@nexus-test.ph',
  name: 'Antonio Santos',
  role: 'admin',
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  phone: '+639189876543',
  createdAt: Date.now() - 180 * 24 * 60 * 60 * 1000, // 180 days ago
  updatedAt: Date.now() - 30 * 60 * 1000, // 30 minutes ago
  status: 'active',
};

/**
 * Test Driver User 1
 *
 * Role: driver
 * Can only access own data, write GPS logs and POD updates
 */
export const testDriverUser1: Doc<'users'> & { role: 'driver' } = {
  _id: 'user_driver_001' as Id<'users'>,
  clerkUserId: 'clerk_driver_001',
  email: 'juan.driver@nexus-test.ph',
  name: 'Juan Dela Cruz',
  role: 'driver',
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  phone: '+639121234567',
  createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000, // 60 days ago
  updatedAt: Date.now() - 5 * 60 * 1000, // 5 minutes ago
  status: 'active',
};

/**
 * Test Driver User 2
 *
 * Role: driver
 * Second driver for multi-driver testing scenarios
 */
export const testDriverUser2: Doc<'users'> & { role: 'driver' } = {
  _id: 'user_driver_002' as Id<'users'>,
  clerkUserId: 'clerk_driver_002',
  email: 'pedro.driver@nexus-test.ph',
  name: 'Pedro Mendoza',
  role: 'driver',
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  phone: '+639122345678',
  createdAt: Date.now() - 45 * 24 * 60 * 60 * 1000, // 45 days ago
  updatedAt: Date.now() - 15 * 60 * 1000, // 15 minutes ago
  status: 'active',
};

/**
 * Test Driver User 3
 *
 * Role: driver
 * Third driver with different performance metrics for testing
 */
export const testDriverUser3: Doc<'users'> & { role: 'driver' } = {
  _id: 'user_driver_003' as Id<'users'>,
  clerkUserId: 'clerk_driver_003',
  email: 'carlos.driver@nexus-test.ph',
  name: 'Carlos Garcia',
  role: 'driver',
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  phone: '+639123456789',
  createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30 days ago
  updatedAt: Date.now() - 10 * 60 * 1000, // 10 minutes ago
  status: 'active',
};

/**
 * Inactive Driver User
 *
 * Role: driver
 * Status: inactive - for testing status filtering
 */
export const testInactiveDriverUser: Doc<'users'> & { role: 'driver' } = {
  _id: 'user_driver_inactive' as Id<'users'>,
  clerkUserId: 'clerk_driver_inactive',
  email: 'inactive.driver@nexus-test.ph',
  name: 'Inactive Driver',
  role: 'driver',
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  phone: '+639124567890',
  createdAt: Date.now() - 120 * 24 * 60 * 60 * 1000, // 120 days ago
  updatedAt: Date.now() - 7 * 24 * 60 * 60 * 1000, // 7 days ago
  status: 'inactive',
};

/**
 * All test users array
 * Useful for iterating over all user fixtures
 */
export const allTestUsers = [
  testManagerUser,
  testAdminUser,
  testDriverUser1,
  testDriverUser2,
  testDriverUser3,
  testInactiveDriverUser,
];

/**
 * Active users only
 */
export const activeTestUsers = allTestUsers.filter((user) => user.status === 'active');

/**
 * Users by role
 */
export const testUsersByRole = {
  manager: [testManagerUser],
  admin: [testAdminUser],
  driver: [testDriverUser1, testDriverUser2, testDriverUser3, testInactiveDriverUser],
};

/**
 * Get user by ID
 * @param userId - The user ID to find
 */
export function getTestUserById(userId: string): Doc<'users'> | undefined {
  return allTestUsers.find((user) => user._id === userId);
}

/**
 * Get user by email
 * @param email - The email to find
 */
export function getTestUserByEmail(email: string): Doc<'users'> | undefined {
  return allTestUsers.find((user) => user.email === email);
}

/**
 * Get users by role
 * @param role - The role to filter by
 */
export function getTestUsersByRole(role: string): Doc<'users'>[] {
  return allTestUsers.filter((user) => user.role === role);
}

/**
 * Get users by status
 * @param status - The status to filter by
 */
export function getTestUsersByStatus(status: string): Doc<'users'>[] {
  return allTestUsers.filter((user) => user.status === status);
}
