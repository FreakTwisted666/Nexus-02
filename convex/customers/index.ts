/**
 * Customers Module - Barrel Export
 *
 * Exports all customer-related queries and mutations.
 *
 * @module convex/customers
 */

// Queries
export { get, getByPhone } from "./get";
export { listByCompany, getCount } from "./listByCompany";

// Mutations
export { create } from "./create";
export { update } from "./update";
export { deleteCustomer } from "./delete";
