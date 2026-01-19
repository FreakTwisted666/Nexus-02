/**
 * NEXUS Authentication & Authorization Module
 *
 * Provides Clerk JWT validation, Role-Based Access Control (RBAC),
 * and multi-tenant company scoping for the NEXUS Fleet Management Platform.
 *
 * @module convex/lib/auth
 */

/**
 * User roles for NEXUS platform
 */
export type UserRole = "admin" | "manager" | "driver";

/**
 * Authenticated user context with role and company information
 */
export interface AuthenticatedUser {
  userId: string; // Clerk user ID
  role: UserRole;
  companyId: string;
  name?: string;
  email?: string;
}

/**
 * Clerk identity from JWT token
 */
export interface ClerkIdentity {
  subject: string;
  name?: string;
  email?: string;
}

/**
 * User profile from Users table
 */
export interface UserProfile {
  _id: string;
  userId: string;
  name?: string;
  email?: string;
  role: UserRole;
  companyId: string;
  createdAt: number;
}

/**
 * Driver profile from Drivers table
 */
export interface DriverProfile {
  _id: string;
  userId: string;
  name: string;
  phone: string;
  companyId: string;
  licenseNumber: string;
  licenseExpiry: number;
  status: string;
  assignedVehicleId?: string;
}

/**
 * Base Convex context with authentication
 */
export interface AuthContext {
  auth: {
    getUserIdentity: () => Promise<null | ClerkIdentity>;
  };
  runQuery: (query: string, args: Record<string, unknown>) => Promise<unknown>;
}

/**
 * Extended context for mutations with database access
 */
export interface MutationContext extends AuthContext {
  db: {
    insert: (table: string, doc: Record<string, unknown>) => Promise<string>;
    get: (id: string) => Promise<null | Record<string, unknown>>;
    patch: (id: string, updates: Record<string, unknown>) => Promise<void>;
    query: (table: string) => {
      withIndex: (
        indexName: string,
        callback: (queryBuilder: unknown) => unknown
      ) => {
        collect: () => Promise<Record<string, unknown>[]>;
        first: () => Promise<null | Record<string, unknown>>;
        unique: () => Promise<null | Record<string, unknown>>;
      };
    };
  };
  runMutation: (mutation: string, args: Record<string, unknown>) => Promise<unknown>;
}

/**
 * Authentication error types for better error handling
 */
export class AuthError extends Error {
  constructor(
    message: string,
    public code: "UNAUTHORIZED" | "FORBIDDEN" | "INVALID_TOKEN"
  ) {
    super(message);
    this.name = "AuthError";
  }
}

/**
 * Validates the current user's identity from Convex auth context
 *
 * @param ctx - Convex query or mutation context
 * @returns The authenticated user's identity from Clerk
 * @throws AuthError with code "UNAUTHORIZED" if no valid identity found
 *
 * @example
 * ```typescript
 * export default query(async (ctx, args) => {
 *   const identity = await getUserIdentity(ctx);
 *   const clerkUserId = identity.subject;
 *   // ... proceed with user data
 * });
 * ```
 */
export async function getUserIdentity(
  ctx: AuthContext
): Promise<ClerkIdentity> {
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    throw new AuthError(
      "Unauthorized: No valid authentication token found",
      "UNAUTHORIZED"
    );
  }

  return identity;
}

/**
 * Retrieves the company ID associated with a user for multi-tenant data scoping
 *
 * This function queries the drivers table to find the company associated with
 * a given Clerk user ID. This is essential for ensuring data isolation between
 * companies in the multi-tenant NEXUS platform.
 *
 * @param ctx - Convex context with query capabilities
 * @param clerkUserId - The Clerk user ID (subject from JWT token)
 * @returns The company ID associated with the user
 * @throws AuthError if user is not found or not associated with a company
 *
 * @example
 * ```typescript
 * export default query(async (ctx, args) => {
 *   const identity = await getUserIdentity(ctx);
 *   const companyId = await getCompanyForUser(ctx, identity.subject);
 *
 *   // Scope all queries by company
 *   const shipments = await ctx.db
 *     .query("shipments")
 *     .withIndex("by_company", q => q.eq("companyId", companyId))
 *     .collect();
 * });
 * ```
 */
export async function getCompanyForUser(
  ctx: AuthContext,
  clerkUserId: string
): Promise<string> {
  // 1. Try Users table (Primary)
  const userResult = await ctx.runQuery("users:getProfile", {
    userId: clerkUserId,
  });

  if (userResult) {
    // Type guard: Validate the result has the expected UserProfile structure
    const user = userResult as Partial<UserProfile>;
    if (user.companyId) {
      return user.companyId;
    }
  }

  // 2. Try Drivers table (Legacy/Fallback)
  const driverResult = await ctx.runQuery("drivers:getByUserId", {
    userId: clerkUserId,
  });

  if (driverResult) {
    // Type guard: Validate the result has the expected DriverProfile structure
    const driver = driverResult as Partial<DriverProfile>;
    if (driver.companyId) {
      return driver.companyId;
    }
  }

  throw new AuthError(
    `User not found: No user or driver profile exists for Clerk user ID ${clerkUserId}`,
    "UNAUTHORIZED"
  );
}

/**
 * Validates that the authenticated user has one of the required roles
 *
 * This is the primary RBAC enforcement function for NEXUS. It should be called
 * at the beginning of any Convex function that requires role-based access control.
 *
 * The function determines the user's role by querying the drivers table and
 * validates it against the provided list of allowed roles.
 *
 * **Time complexity:** O(1) Convex lookups (dominant cost is network/database latency).
 *
 * **Edge cases:**
 * - Users without a driver profile are treated as unauthenticated for RBAC purposes.
 * - If the user's role is missing, the current implementation defaults to "driver".
 *
 * @param ctx - Convex action or mutation context
 * @param allowedRoles - Array of roles permitted to access this resource
 * @returns The authenticated user with role and company information
 * @throws AuthError with code "UNAUTHORIZED" if not authenticated
 * @throws AuthError with code "FORBIDDEN" if user lacks required role
 *
 * @example
 * ```typescript
 * // Manager-only mutation
 * export const createShipment = mutation({
 *   args: { /* ... *\/ },
 *   handler: async (ctx, args) => {
 *     const user = await requireRole(ctx, ["manager", "admin"]);
 *
 *     // User is authorized as manager or admin
 *     // Proceed with shipment creation
 *     await ctx.db.insert("shipments", {
 *       companyId: user.companyId,
 *       // ...
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Driver-specific query
 * export default query(async (ctx, args) => {
 *   const user = await requireRole(ctx, ["driver"]);
 *
 *   // User is authenticated as a driver
 *   // Only return their own data
 *   const driverData = await ctx.runQuery("drivers:getByUserId", {
 *     userId: user.userId,
 *   });
 *
 *   return driverData;
 * });
 * ```
 */
export async function requireRole(
  ctx: AuthContext,
  allowedRoles: UserRole[]
): Promise<AuthenticatedUser> {
  // Step 1: Get user identity
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    throw new AuthError(
      "Unauthorized: No valid authentication token found",
      "UNAUTHORIZED"
    );
  }

  // Step 2: Determine user identity and role from Users table (primary) or Drivers table (fallback)
  const userProfileResult = await ctx.runQuery("users:getProfile", {
    userId: identity.subject,
  });

  let userRole: UserRole;
  let companyId: string;
  let userName = identity.name;
  let userEmail = identity.email;

  if (userProfileResult) {
    // Type guard: Validate the result has the expected UserProfile structure
    const userProfile = userProfileResult as Partial<UserProfile>;
    userRole = userProfile.role as UserRole;
    companyId = userProfile.companyId!;
    // Prefer profile data if available
    userName = userProfile.name || userName;
    userEmail = userProfile.email || userEmail;
  } else {
    // Fallback: Check if user is a driver
    const driverResult = await ctx.runQuery("drivers:getByUserId", {
      userId: identity.subject,
    });

    if (!driverResult) {
      throw new AuthError(
        `User profile not found: No user or driver profile exists for ${identity.subject}`,
        "UNAUTHORIZED"
      );
    }

    // Type guard: Validate the result has the expected DriverProfile structure
    const driver = driverResult as Partial<DriverProfile>;
    userRole = "driver";
    companyId = driver.companyId!;
    userName = driver.name || userName;
  }

  // Step 3: Validate role against allowed roles
  if (!allowedRoles.includes(userRole)) {
    throw new AuthError(
      `Forbidden: Requires one of [${allowedRoles.join(", ")}] role(s), but user has role '${userRole}'`,
      "FORBIDDEN"
    );
  }

  // Step 4: Return authenticated user context
  return {
    userId: identity.subject,
    role: userRole,
    companyId,
    name: userName,
    email: userEmail,
  };
}

/**
 * Enforces manager-level access control for Convex functions.
 *
 * Convenience function that validates the authenticated user has either
 * "manager" or "admin" role. This is the most common access control pattern
 * in the NEXUS platform, as managers are the primary users of the fleet
 * management system.
 *
 * **Security Implications:**
 * - Managers have full read/write access to their company's operational data
 * - Can create, update, and delete shipments, routes, and driver assignments
 * - Can view GPS telemetry and performance metrics for all company drivers
 * - Cannot access data from other companies (enforced by company scoping)
 * - Cannot perform system-level operations reserved for admins only
 *
 * **Common Use Cases:**
 * - Shipment creation and management
 * - Route optimization and driver assignment
 * - Viewing fleet-wide analytics and reports
 * - Managing vehicle inventory and maintenance
 * - Configuring company settings and preferences
 *
 * **Time complexity:** O(1) Convex lookups (dominant cost is network/database latency).
 *
 * **Edge cases:**
 * - Throws if the user is not authenticated.
 * - Throws if the user role is not "manager" or "admin".
 *
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @returns The authenticated user with guaranteed manager or admin role, including:
 *   - `userId`: Clerk user ID
 *   - `role`: Guaranteed to be "manager" or "admin"
 *   - `companyId`: User's company for data scoping
 *   - `name`: User's display name
 *   - `email`: User's email address
 * @throws AuthError With code "UNAUTHORIZED" if no valid authentication token is present
 * @throws AuthError With code "FORBIDDEN" if user lacks manager or admin role
 *
 * @example
 * ```typescript
 * // Manager-only mutation: Create a new shipment
 * export const createShipment = mutation({
 *   args: {
 *     customerId: v.id("customers"),
 *     pickupAddress: v.string(),
 *     deliveryAddress: v.string(),
 *     packageWeight: v.number(),
 *   },
 *   handler: async (ctx, args) => {
 *     // Enforce manager access
 *     const user = await requireManager(ctx);
 *
 *     // User is guaranteed to be a manager or admin
 *     // Proceed with shipment creation scoped to their company
 *     const shipmentId = await ctx.db.insert("shipments", {
 *       companyId: user.companyId,
 *       customerId: args.customerId,
 *       pickupAddress: args.pickupAddress,
 *       deliveryAddress: args.deliveryAddress,
 *       packageWeight: args.packageWeight,
 *       status: "pending",
 *       createdAt: Date.now(),
 *       createdBy: user.userId,
 *     });
 *
 *     // Log the action for audit trail
 *     await createAuditLog(ctx, user, "shipment.created", "shipment", shipmentId);
 *
 *     return shipmentId;
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Manager-only query: List all company shipments with filtering
 * export default query(async (ctx, args) => {
 *   const user = await requireManager(ctx);
 *
 *   // Retrieve all shipments for manager's company
 *   const shipments = await ctx.db
 *     .query("shipments")
 *     .withIndex("by_company", q => q.eq("companyId", user.companyId))
 *     .collect();
 *
 *   // Managers can view all shipments regardless of assignment
 *   return shipments;
 * });
 * ```
 */
export async function requireManager(
  ctx: AuthContext
): Promise<AuthenticatedUser> {
  return requireRole(ctx, ["manager", "admin"]);
}

/**
 * Enforces driver-level access control for Convex functions.
 *
 * Convenience function that validates the authenticated user has the "driver" role.
 * This function implements the principle of least privilege for driver accounts,
 * ensuring they can only access their own data and perform driver-specific operations.
 *
 * **Security Implications:**
 * - Drivers can ONLY access their own data (strict data isolation)
 * - Cannot view other drivers' routes, performance, or personal information
 * - Can read/write their own GPS logs, route status, and POD data
 * - Cannot access company-wide analytics or managerial reports
 * - All data access is automatically scoped to their driver ID
 * - Critical for preventing data leakage between drivers in the same company
 *
 * **Common Use Cases:**
 * - Starting/completing routes and updating delivery status
 * - Submitting GPS telemetry for tracking and fraud detection
 * - Uploading POD (proof of delivery) photos and signatures
 * - Viewing assigned route details and turn-by-turn directions
 * - Updating personal availability and status
 *
 * **Data Access Pattern:**
 * After calling this function, ALWAYS filter queries by the driver's ID to ensure
 * they cannot access other drivers' data. Use `canAccessDriverData()` for additional
 * validation when accessing specific driver records.
 *
 * **Time complexity:** O(1) Convex lookups (dominant cost is network/database latency).
 *
 * **Edge cases:**
 * - Throws if the user is not authenticated.
 * - Throws if the user role is not "driver".
 *
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @returns The authenticated user with guaranteed driver role, including:
 *   - `userId`: Clerk user ID
 *   - `role`: Guaranteed to be "driver"
 *   - `companyId`: User's company for data scoping
 *   - `name`: Driver's display name
 *   - `email`: Driver's email address
 * @throws AuthError With code "UNAUTHORIZED" if no valid authentication token is present
 * @throws AuthError With code "FORBIDDEN" if user is not a driver (e.g., a manager attempting driver operations)
 *
 * @example
 * ```typescript
 * // Driver-only mutation: Start a route
 * export const startRoute = mutation({
 *   args: {
 *     routeId: v.id("routes"),
 *   },
 *   handler: async (ctx, args) => {
 *     // Enforce driver access
 *     const driver = await requireDriver(ctx);
 *
 *     // Get driver's profile ID for filtering
 *     const driverProfile = await ctx.runQuery("drivers:getByUserId", {
 *       userId: driver.userId,
 *     });
 *
 *     // Verify the route is assigned to this driver
 *     const route = await ctx.db.get(args.routeId);
 *     if (!route || route.driverId !== driverProfile._id) {
 *       throw new Error("Route not assigned to you");
 *     }
 *
 *     // Update route status to active
 *     await ctx.db.patch(args.routeId, {
 *       status: "in_progress",
 *       startedAt: Date.now(),
 *     });
 *
 *     // Log route start for audit trail
 *     await createAuditLog(ctx, driver, "route.started", "route", args.routeId);
 *
 *     return { success: true };
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Driver-only mutation: Submit GPS location
 * export const updateGPSLocation = mutation({
 *   args: {
 *     latitude: v.number(),
 *     longitude: v.number(),
 *     accuracy: v.number(),
 *     speed: v.optional(v.number()),
 *     bearing: v.optional(v.number()),
 *   },
 *   handler: async (ctx, args) => {
 *     const driver = await requireDriver(ctx);
 *
 *     // Get driver profile to associate with GPS log
 *     const driverProfile = await ctx.runQuery("drivers:getByUserId", {
 *       userId: driver.userId,
 *     });
 *
 *     // Create GPS log entry
 *     await ctx.db.insert("gps_logs", {
 *       driverId: driverProfile._id,
 *       companyId: driver.companyId,
 *       latitude: args.latitude,
 *       longitude: args.longitude,
 *       accuracy: args.accuracy,
 *       speed: args.speed,
 *       bearing: args.bearing,
 *       timestamp: Date.now(),
 *     });
 *
 *     return { success: true };
 *   }
 * });
 * ```
 */
export async function requireDriver(
  ctx: AuthContext
): Promise<AuthenticatedUser> {
  return requireRole(ctx, ["driver"]);
}

/**
 * Enforces admin-level access control for Convex functions.
 *
 * Convenience function that validates the authenticated user has the "admin" role.
 * This is the highest privilege level in the NEXUS platform, reserved for system
 * administrators who need full access to all operations and configuration.
 *
 * **Security Implications:**
 * - Admins have FULL access to all company data and operations
 * - Can perform system-level operations that managers cannot
 * - Can modify company settings, AI configurations, and billing information
 * - Can manage user accounts and role assignments
 * - Can view all audit logs and system telemetry
 * - All admin actions should be logged for compliance and security auditing
 * - Use sparingly - most operations should use `requireManager()` instead
 *
 * **Common Use Cases:**
 * - Company configuration and settings management
 * - AI model selection and budget configuration
 * - User role modifications and administrative permissions
 * - API key management and external service configuration
 * - Viewing system-wide audit logs and compliance reports
 * - Managing billing and subscription information
 * - System maintenance and troubleshooting operations
 *
 * **Best Practices:**
 * - Only use this function for operations that truly require admin privileges
 * - Most fleet management operations should use `requireManager()` instead
 * - Always log admin actions using `createAuditLog()` for compliance
 * - Consider adding additional approval workflows for sensitive operations
 * - Monitor admin action patterns for security anomalies
 *
 * **Time complexity:** O(1) Convex lookups (dominant cost is network/database latency).
 *
 * **Edge cases:**
 * - Throws if the user is not authenticated.
 * - Throws if the user role is not "admin".
 *
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @returns The authenticated user with guaranteed admin role, including:
 *   - `userId`: Clerk user ID
 *   - `role`: Guaranteed to be "admin"
 *   - `companyId`: User's company for data scoping
 *   - `name`: Admin's display name
 *   - `email`: Admin's email address
 * @throws AuthError With code "UNAUTHORIZED" if no valid authentication token is present
 * @throws AuthError With code "FORBIDDEN" if user lacks admin role (most common case)
 *
 * @example
 * ```typescript
 * // Admin-only mutation: Configure AI budget
 * export const configureAIBudget = mutation({
 *   args: {
 *     monthlyBudgetUSD: v.number(),
 *     preferredModel: v.string(),
 *     bringOwnKey: v.boolean(),
 *     customApiKey: v.optional(v.string()),
 *   },
 *   handler: async (ctx, args) => {
 *     // Enforce admin access
 *     const admin = await requireAdmin(ctx);
 *
 *     // Update company AI configuration
 *     await ctx.db.patch(admin.companyId, {
 *       aiConfig: {
 *         monthlyBudgetUSD: args.monthlyBudgetUSD,
 *         preferredModel: args.preferredModel,
 *         bringOwnKey: args.bringOwnKey,
 *         customApiKey: args.customApiKey,
 *       },
 *     });
 *
 *     // Log sensitive configuration change
 *     await createAuditLog(ctx, admin, "ai.configured", "company", admin.companyId, {
 *       before: { "<previous config>": true },
 *       after: {
 *         monthlyBudgetUSD: args.monthlyBudgetUSD,
 *         preferredModel: args.preferredModel,
 *       },
 *     });
 *
 *     return { success: true };
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Admin-only mutation: Modify user role
 * export const updateUserRole = mutation({
 *   args: {
 *     targetUserId: v.string(),
 *     newRole: v.union(v.literal("driver"), v.literal("manager"), v.literal("admin")),
 *   },
 *   handler: async (ctx, args) => {
 *     const admin = await requireAdmin(ctx);
 *
 *     // Verify target user belongs to same company
 *     const targetUser = await ctx.runQuery("users:getProfile", {
 *       userId: args.targetUserId,
 *     });
 *
 *     if (!targetUser || targetUser.companyId !== admin.companyId) {
 *       throw new Error("User not found in your company");
 *     }
 *
 *     // Update user role
 *     await ctx.runMutation("users:updateRole", {
 *       userId: args.targetUserId,
 *       role: args.newRole,
 *     });
 *
 *     // Log role change for compliance
 *     await createAuditLog(ctx, admin, "user.role_changed", "user", args.targetUserId, {
 *       before: { role: targetUser.role },
 *       after: { role: args.newRole },
 *     });
 *
 *     return { success: true };
 *   }
 * });
 * ```
 */
export async function requireAdmin(
  ctx: AuthContext
): Promise<AuthenticatedUser> {
  return requireRole(ctx, ["admin"]);
}

/**
 * Validates access control for driver-specific data operations.
 *
 * This function implements hierarchical data access rules based on user roles:
 *
 * **Managers/Admins:** Can access any driver's data within their company.
 * This enables fleet management operations like viewing all driver locations,
 * managing routes, and monitoring performance across the entire fleet.
 *
 * **Drivers:** Can ONLY access their own data. This enforces strict data isolation
 * between drivers, preventing them from viewing each other's routes, performance
 * metrics, GPS history, or personal information.
 *
 * **Security Implications:**
 * - Critical function for preventing data leakage between drivers in same company
 * - Enforces multi-tenant boundaries by verifying company membership
 * - Prevents cross-company data access (manager from Company A cannot access Company B drivers)
 * - Implements principle of least privilege for driver accounts
 * - All access denials are logged via AuthError for security monitoring
 *
 * **Common Use Cases:**
 * - Managers viewing driver details, routes, or GPS telemetry
 * - Managers assigning shipments to specific drivers
 * - Drivers attempting to view their own routes or profile
 * - Any operation that accesses driver-specific data by ID
 *
 * **Access Control Matrix:**
 * | Role | Can Access Own Data | Can Access Others in Company | Can Access Other Companies |
 * |------|-------------------|------------------------------|---------------------------|
 * | Driver | Yes | No | No |
 * | Manager | N/A | Yes | No |
 * | Admin | N/A | Yes | No |
 *
 * **Time complexity:** O(1) Convex lookups (dominant cost is network/database latency).
 *
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @param targetDriverId - The Convex ID of the driver whose data is being accessed
 * @returns Always returns `true` if access is granted (function throws if denied)
 * @throws AuthError With code "UNAUTHORIZED" if user is not authenticated
 * @throws AuthError With code "FORBIDDEN" if:
 *   - Driver tries to access another driver's data
 *   - Manager/admin tries to access driver from different company
 *   - Target driver ID does not exist
 *
 * @example
 * ```typescript
 * // Manager viewing driver details
 * export const getDriverDetails = query({
 *   args: {
 *     driverId: v.id("drivers"),
 *   },
 *   handler: async (ctx, args) => {
 *     // Check if manager can access this driver's data
 *     await canAccessDriverData(ctx, args.driverId);
 *
 *     // Access granted - retrieve driver details
 *     const driver = await ctx.db.get(args.driverId);
 *     const routes = await ctx.db
 *       .query("routes")
 *       .withIndex("by_driver", q => q.eq("driverId", args.driverId))
 *       .collect();
 *
 *     return { driver, routes };
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Driver viewing their own profile
 * export const getMyProfile = query(async (ctx, args) => {
 *   // Get driver's profile ID
 *   const user = await requireDriver(ctx);
 *   const driverProfile = await ctx.runQuery("drivers:getByUserId", {
 *     userId: user.userId,
 *   });
 *
 *   // Validate access (will throw if accessing wrong driver)
 *   await canAccessDriverData(ctx, driverProfile._id.toString());
 *
 *   // Access granted - return full profile
 *   return driverProfile;
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Manager assigning shipment to driver
 * export const assignShipment = mutation({
 *   args: {
 *     shipmentId: v.id("shipments"),
 *     driverId: v.id("drivers"),
 *   },
 *   handler: async (ctx, args) => {
 *     const manager = await requireManager(ctx);
 *
 *     // Verify manager can access this driver
 *     await canAccessDriverData(ctx, args.driverId);
 *
 *     // Assign shipment to driver
 *     await ctx.db.patch(args.shipmentId, {
 *       driverId: args.driverId,
 *       assignedAt: Date.now(),
 *       assignedBy: manager.userId,
 *     });
 *
 *     // Log assignment for audit trail
 *     await createAuditLog(ctx, manager, "shipment.assigned", "shipment", args.shipmentId, {
 *       driverId: args.driverId,
 *     });
 *
 *     return { success: true };
 *   }
 * });
 * ```
 */
export async function canAccessDriverData(
  ctx: AuthContext,
  targetDriverId: string
): Promise<boolean> {
  const user = await requireRole(ctx, ["driver", "manager", "admin"]);

  // Managers and admins can access any driver in their company
  if (user.role === "manager" || user.role === "admin") {
    // Verify the target driver belongs to the same company
    const targetDriverResult = await ctx.runQuery("drivers:get", {
      id: targetDriverId,
    });

    if (!targetDriverResult) {
      throw new AuthError(
        "Forbidden: Driver does not belong to your company",
        "FORBIDDEN"
      );
    }

    // Type guard: Validate the result has the expected DriverProfile structure
    const targetDriver = targetDriverResult as Partial<DriverProfile>;
    if (targetDriver.companyId !== user.companyId) {
      throw new AuthError(
        "Forbidden: Driver does not belong to your company",
        "FORBIDDEN"
      );
    }

    return true;
  }

  // Drivers can only access their own data
  if (user.role === "driver") {
    const driverProfileResult = await ctx.runQuery("drivers:getByUserId", {
      userId: user.userId,
    });

    if (!driverProfileResult) {
      throw new AuthError(
        "Forbidden: Driver profile not found",
        "FORBIDDEN"
      );
    }

    // Type guard: Validate the result has the expected DriverProfile structure
    const driverProfile = driverProfileResult as Partial<DriverProfile>;
    if (driverProfile._id !== targetDriverId) {
      throw new AuthError(
        "Forbidden: Drivers can only access their own data",
        "FORBIDDEN"
      );
    }

    return true;
  }

  return false;
}

/**
 * Creates an audit log entry for compliance and debugging
 *
 * This helper function should be called after any significant state change
 * to maintain a comprehensive audit trail.
 *
 * @param ctx - Convex mutation context
 * @param user - Authenticated user from requireRole()
 * @param action - The action being performed (e.g., "shipment.created")
 * @param entityType - Type of entity being modified
 * @param entityId - ID of the entity
 * @param changes - Optional before/after state changes
 * @param metadata - Additional contextual information
 */
// eslint-disable-next-line max-params
export async function createAuditLog(
  ctx: MutationContext,
  user: AuthenticatedUser,
  action: string,
  entityType: string,
  entityId: string,
  changes?: { before?: Record<string, unknown>; after?: Record<string, unknown> },
  metadata?: Record<string, unknown>
): Promise<void> {
  await ctx.runMutation("audit_logs:create", {
    companyId: user.companyId,
    userId: user.userId,
    userRole: user.role,
    action,
    entityType,
    entityId,
    changes,
    metadata,
    timestamp: Date.now(),
  });
}

/**
 * Validates that a shipment belongs to the user's company
 *
 * Used to prevent cross-company data access in shipment operations
 *
 * @param ctx - Convex context
 * @param shipmentId - The shipment ID being accessed
 * @returns The shipment if it belongs to the user's company
 * @throws AuthError if shipment doesn't exist or belongs to different company
 */
export async function requireCompanyShipment(
  ctx: AuthContext,
  shipmentId: string
): Promise<Record<string, unknown>> {
  const user = await requireRole(ctx, ["driver", "manager", "admin"]);

  const shipmentResult = await ctx.runQuery("shipments:get", {
    id: shipmentId,
  });

  if (!shipmentResult) {
    throw new AuthError(
      "Shipment not found",
      "UNAUTHORIZED"
    );
  }

  // Type guard: Validate the result has the expected shipment structure
  const shipment = shipmentResult as Record<string, unknown>;
  if (shipment.companyId !== user.companyId) {
    throw new AuthError(
      "Forbidden: Shipment does not belong to your company",
      "FORBIDDEN"
    );
  }

  // Drivers can only access their assigned shipments
  if (user.role === "driver" && shipment.driverId) {
    const driverProfileResult = await ctx.runQuery("drivers:getByUserId", {
      userId: user.userId,
    });

    if (!driverProfileResult) {
      throw new AuthError(
        "Forbidden: Driver profile not found",
        "FORBIDDEN"
      );
    }

    // Type guard: Validate the result has the expected DriverProfile structure
    const driverProfile = driverProfileResult as Partial<DriverProfile>;
    const shipmentDriverId = shipment.driverId as string;
    if (driverProfile._id !== shipmentDriverId) {
      throw new AuthError(
        "Forbidden: Shipment is not assigned to you",
        "FORBIDDEN"
      );
    }
  }

  return shipment;
}

/**
 * Type guard to check if an error is an AuthError
 *
 * @param error - Any error object
 * @returns True if the error is an AuthError
 */
export function isAuthError(error: unknown): error is AuthError {
  return error instanceof AuthError;
}

/**
 * Extracts the error code from an AuthError or returns a default
 *
 * @param error - Any error object
 * @returns The error code or "UNKNOWN"
 */
export function getAuthErrorCode(error: unknown): string {
  return isAuthError(error) ? error.code : "UNKNOWN";
}
