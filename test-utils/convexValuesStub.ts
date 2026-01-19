/**
 * Minimal stub for `convex/values` used by Convex function definitions.
 *
 * The real Convex runtime provides rich validators. For unit tests that call
 * mutation/query `handler` functions directly, we only need these imports to
 * resolve (the validators are not executed).
 */

type Validator = unknown;

export const v = {
  any(): Validator {
    return {};
  },
  number(): Validator {
    return {};
  },
  string(): Validator {
    return {};
  },
  boolean(): Validator {
    return {};
  },
  id(_tableName: string): Validator {
    return {};
  },
  object(_schema: Record<string, Validator>): Validator {
    return {};
  },
  array(_validator: Validator): Validator {
    return {};
  },
  optional(_validator: Validator): Validator {
    return {};
  },
  union(..._validators: Validator[]): Validator {
    return {};
  },
  literal(_value: unknown): Validator {
    return {};
  },
  null(): Validator {
    return {};
  },
};

