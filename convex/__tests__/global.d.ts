/**
 * NEXUS Fleet Management - Global Test Type Declarations
 *
 * Global type declarations for Convex backend tests.
 * These types are available in all test files without explicit import.
 *
 * USAGE:
 *   Tests can use MockConvexContext as a type without importing:
 *   let ctx: MockConvexContext;
 */

import type { Doc, Id } from '../_generated/dataModel';

/**
 * Mock query/mutation context for testing Convex functions
 * Provides spy functions for runQuery, runMutation, and auth
 *
 * Generic methods preserve return types when called with type parameter:
 * - runQuery<T>(query, args) -> Promise<T>
 * - runMutation<T>(mutation, args) -> Promise<T>
 * - db.get<T>(id) -> Promise<null | T>
 */
export interface MockConvexContext {
  runQuery: <T>(name: string, args: Record<string, unknown>) => Promise<T>;
  runMutation: <T>(name: string, args: Record<string, unknown>) => Promise<T>;
  auth: {
    getUserIdentity: () => Promise<null | {
      subject: string;
      tokenIdentifier?: string;
      name?: string;
      email?: string;
    }>;
    getToken: () => Promise<string | null>;
  };
  db: {
    get: <T>(id: string) => Promise<null | T>;
    query: (table: string) => {
      withIndex: (
        indexName: string,
        callback: (queryBuilder: unknown) => unknown
      ) => {
        collect: <T>() => Promise<T[]>;
        first: <T>() => Promise<null | T>;
        unique: <T>() => Promise<null | T>;
        take: (n: number) => { collect: <T>() => Promise<T[]> };
      };
    };
    insert: <T>(table: string, data: T) => Promise<Id<T>>;
    patch: (id: string, patches: Record<string, unknown>) => Promise<void>;
    replace: (id: string, doc: Record<string, unknown>) => Promise<void>;
    delete: (id: string) => Promise<void>;
  };
  scheduler?: {
    runAfter: (delayMs: number, mutation: string, args: Record<string, unknown>) => Promise<void>;
    cancel: (id: string) => Promise<void>;
  };
  storage?: {
    getUrl: (storageId: Id<"_storage">) => Promise<string | null>;
    store: (blob: Blob, name: string) => Promise<Id<"_storage">>;
    delete: (storageId: Id<"_storage">) => Promise<void>;
    getMetadata: (storageId: Id<"_storage">) => Promise<null | {
      size: number;
      uploaded: number;
      contentType?: string;
    }>;
  };
}
