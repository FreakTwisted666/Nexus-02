/**
 * Routes Module - Barrel Export
 *
 * Exports all route-related queries and mutations.
 *
 * @module convex/routes
 */

// Mutations
export { create } from "./create";
export { update, appendRoutePoint } from "./update";
export { deleteRoute, hardDelete } from "./delete";

// Queries
export { getActiveRoute, listByDriver, getWithShipments } from "./getByDriver";
export { listByCompany, listActive, getStats } from "./getByCompany";
