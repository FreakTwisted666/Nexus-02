/**
 * Drivers - Get Active Drivers Query
 *
 * Compatibility wrapper used by the Manager app's LiveMap screen.
 *
 * Internally, this delegates to `drivers/listWithGPS` which returns drivers with
 * their latest GPS location.
 *
 * @module convex/drivers/getActiveDrivers
 */

export { default } from "./listWithGPS";

