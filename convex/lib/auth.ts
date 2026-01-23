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
 *
 * This is the actual identity object returned by Clerk's JWT validation.
 * It contains the subject (user ID) and optional profile information.
 */
export interface ClerkIdentity {
  subject: string;
  tokenIdentifier?: string;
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
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp: number;
    accuracy: number;
  };
  performanceMetrics: {
    completionRate: number;
    avgDeliveryTime: number;
    fraudIncidents: number;
  };
}

/**
 * Shipment document structure
 */
export interface ShipmentDocument {
  _id: string;
  companyId: string;
  driverId?: string;
  customerId?: string;
  status: string;
  pickup: {
    address: string;
    coordinates: { lat: number; lng: number };
    timeWindow: { start: number; end: number };
  };
  delivery: {
    address: string;
    coordinates: { lat: number; lng: number };
    timeWindow: { start: number; end: number };
    instructions?: string;
  };
  package: {
    weight: number;
    dimensions: { l: number; w: number; h: number };
    description?: string;
  };
  trackingNumber?: string;
  podId?: string;
  podSignature?: string;
  podTimestamp?: number;
  podLocation?: { lat: number; lng: number };
  podData?: unknown; // Legacy field support
  aiMetadata?: unknown;
  createdAt: number;
  updatedAt: number;
  pickupTimeWindow?: { start: number; end: number };
  deliveryTimeWindow?: { start: number; end: number };
  packageDetails?: { weight: number; dimensions: { length: number; width: number; height: number } };
  customerName?: string;
  customerPhone?: string;
  priority?: string;
}

/**
 * Base Convex context with authentication
 * Uses Generics to preserve return types of runQuery calls
 */
export interface AuthContext {
  auth: {
    getUserIdentity: () => Promise<null | ClerkIdentity>;
  };
  runQuery: <T>(query: string, args: Record<string, unknown>) => Promise<T>;
}

/**
 * Extended context for mutations with database access
 * Uses Generics to preserve return types of runMutation calls
 */
export interface MutationContext extends AuthContext {
  db: {
    insert: (table: string, doc: Record<string, unknown>) => Promise<string>;
    get: <T>(id: string) => Promise<null | T>;
    patch: (id: string, updates: Record<string, unknown>) => Promise<void>;
    query: (table: string) => {
      withIndex: (
        indexName: string,
        callback: (queryBuilder: unknown) => unknown
      ) => {
        collect: <T>() => Promise<T[]>;
        first: <T>() => Promise<null | T>;
        unique: <T>() => Promise<null | T>;
      };
    };
  };
  runMutation: <T>(mutation: string, args: Record<string, unknown>) => Promise<T>;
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
 * @param ctx - Convex context with query capabilities
 * @param clerkUserId - The Clerk user ID (subject from JWT token)
 * @returns The company ID associated with the user
 * @throws AuthError if user is not found or not associated with a company
 */
export async function getCompanyForUser(
  ctx: AuthContext,
  clerkUserId: string
): Promise<string> {
  // 1. Try Users table (Primary) - Generic specifies UserProfile return
  const userResult = await ctx.runQuery<Partial<UserProfile> | null>(
    "users:getProfile",
    { userId: clerkUserId }
  );

  if (userResult?.companyId) {
    return userResult.companyId;
  }

  // 2. Try Drivers table (Legacy/Fallback) - Generic specifies DriverProfile return
  const driverResult = await ctx.runQuery<Partial<DriverProfile> | null>(
    "drivers:getByUserId",
    { userId: clerkUserId }
  );

  if (driverResult?.companyId) {
    return driverResult.companyId;
  }

  throw new AuthError(
    `User not found: No user or driver profile exists for Clerk user ID ${clerkUserId}`,
    "UNAUTHORIZED"
  );
}

/**
 * Validates that the authenticated user has one of the required roles
 *
 * @param ctx - Convex action or mutation context
 * @param allowedRoles - Array of roles permitted to access this resource
 * @returns The authenticated user with role and company information
 * @throws AuthError with code "UNAUTHORIZED" if not authenticated
 * @throws AuthError with code "FORBIDDEN" if user lacks required role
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
  const userProfile = await ctx.runQuery<UserProfile | null>(
    "users:getProfile",
    { userId: identity.subject }
  );

  let userRole: UserRole;
  let companyId: string;
  let userName = identity.name;
  let userEmail = identity.email;

  if (userProfile) {
    userRole = userProfile.role;
    companyId = userProfile.companyId;
    // Prefer profile data if available
    userName = userProfile.name || userName;
    userEmail = userProfile.email || userEmail;
  } else {
    // Fallback: Check if user is a driver
    const driverProfile = await ctx.runQuery<DriverProfile | null>(
      "drivers:getByUserId",
      { userId: identity.subject }
    );

    if (!driverProfile) {
      throw new AuthError(
        `User profile not found: No user or driver profile exists for ${identity.subject}`,
        "UNAUTHORIZED"
      );
    }

    userRole = "driver";
    companyId = driverProfile.companyId;
    userName = driverProfile.name || userName;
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
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @returns The authenticated user with guaranteed manager or admin role
 * @throws AuthError With code "UNAUTHORIZED" if no valid authentication token is present
 * @throws AuthError With code "FORBIDDEN" if user lacks manager or admin role
 */
export async function requireManager(
  ctx: AuthContext
): Promise<AuthenticatedUser> {
  return requireRole(ctx, ["manager", "admin"]);
}

/**
 * Enforces driver-level access control for Convex functions.
 *
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @returns The authenticated user with guaranteed driver role
 * @throws AuthError With code "UNAUTHORIZED" if no valid authentication token is present
 * @throws AuthError With code "FORBIDDEN" if user is not a driver
 */
export async function requireDriver(
  ctx: AuthContext
): Promise<AuthenticatedUser> {
  return requireRole(ctx, ["driver"]);
}

/**
 * Enforces admin-level access control for Convex functions.
 *
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @returns The authenticated user with guaranteed admin role
 * @throws AuthError With code "UNAUTHORIZED" if no valid authentication token is present
 * @throws AuthError With code "FORBIDDEN" if user lacks admin role
 */
export async function requireAdmin(
  ctx: AuthContext
): Promise<AuthenticatedUser> {
  return requireRole(ctx, ["admin"]);
}

/**
 * Validates access control for driver-specific data operations.
 *
 * @param ctx - Convex action or mutation context containing auth info and query capabilities
 * @param targetDriverId - The Convex ID of the driver whose data is being accessed
 * @returns Always returns `true` if access is granted (function throws if denied)
 * @throws AuthError With code "UNAUTHORIZED" if user is not authenticated
 * @throws AuthError With code "FORBIDDEN" if access is denied
 */
export async function canAccessDriverData(
  ctx: AuthContext,
  targetDriverId: string
): Promise<boolean> {
  const user = await requireRole(ctx, ["driver", "manager", "admin"]);

  // Managers and admins can access any driver in their company
  if (user.role === "manager" || user.role === "admin") {
    // Verify the target driver belongs to the same company
    const targetDriver = await ctx.runQuery<Partial<DriverProfile> | null>(
      "drivers:get",
      { id: targetDriverId }
    );

    if (!targetDriver) {
      throw new AuthError(
        "Forbidden: Driver does not belong to your company",
        "FORBIDDEN"
      );
    }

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
    const driverProfile = await ctx.runQuery<DriverProfile | null>(
      "drivers:getByUserId",
      { userId: user.userId }
    );

    if (!driverProfile) {
      throw new AuthError(
        "Forbidden: Driver profile not found",
        "FORBIDDEN"
      );
    }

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
  await ctx.runMutation<void>("audit_logs:create", {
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
 * @param ctx - Convex context
 * @param shipmentId - The shipment ID being accessed
 * @returns The shipment if it belongs to the user's company
 * @throws AuthError if shipment doesn't exist or belongs to different company
 */
export async function requireCompanyShipment(
  ctx: AuthContext,
  shipmentId: string
): Promise<ShipmentDocument> {
  const user = await requireRole(ctx, ["driver", "manager", "admin"]);

  const shipment = await ctx.runQuery<ShipmentDocument | null>(
    "shipments:get",
    { id: shipmentId }
  );

  if (!shipment) {
    throw new AuthError(
      "Shipment not found",
      "UNAUTHORIZED"
    );
  }

  if (shipment.companyId !== user.companyId) {
    throw new AuthError(
      "Forbidden: Shipment does not belong to your company",
      "FORBIDDEN"
    );
  }

  // Drivers can only access their assigned shipments
  if (user.role === "driver" && shipment.driverId) {
    const driverProfile = await ctx.runQuery<DriverProfile | null>(
      "drivers:getByUserId",
      { userId: user.userId }
    );

    if (!driverProfile) {
      throw new AuthError(
        "Forbidden: Driver profile not found",
        "FORBIDDEN"
      );
    }

    if (driverProfile._id !== shipment.driverId) {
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