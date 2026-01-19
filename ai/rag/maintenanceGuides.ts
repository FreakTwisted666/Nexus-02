/**
 * Vehicle Maintenance Knowledge Base
 *
 * RAG module containing manufacturer maintenance schedules,
 * common breakdown patterns, and service intervals for fleet vehicles.
 *
 * Knowledge Categories:
 * - Manufacturer maintenance schedules
 * - Common breakdown patterns
 * - Service interval reminders
 * - Vehicle-specific recommendations
 * - Philippine climate considerations
 *
 * Embedding: Uses Google text-embedding-004 (768 dimensions)
 * RAG Integration: Vector similarity search in Convex knowledge_docs
 *
 * @module ai/rag/maintenanceGuides
 */

import { z } from 'zod';

/**
 * Maintenance knowledge document structure
 */
export interface MaintenanceDoc {
  id: string;
  title: string;
  category: MaintenanceCategory;
  content: string;
  embedding?: number[]; // 768-dim vector
  metadata: {
    source: string;
    vehicleTypes: string[];
    componentSystems: string[];
    lastUpdated: number;
    priority: 'high' | 'medium' | 'low';
  };
}

/**
 * Maintenance knowledge categories
 */
export type MaintenanceCategory =
  | 'manufacturer_schedules'
  | 'breakdown_patterns'
  | 'service_intervals'
  | 'climate_considerations'
  | 'predictive_indicators';

/**
 * Vehicle Maintenance Knowledge Base for Philippine Logistics
 * Focused on common vehicles used in last-mile delivery:
 * - Light Trucks (Isuzu NQR, Mitsubishi Canter)
 * - Vans (Toyota HiAce, Nissan Urvan)
 * - Motorcycles (Honda Click, Yamaha Mio)
 */
export const VEHICLE_MAINTENANCE_KNOWLEDGE: MaintenanceDoc[] = [
  // ===== MANUFACTURER SCHEDULES =====
  {
    id: 'maint_isuzu_nqr',
    title: 'Isuzu NQR Maintenance Schedule',
    category: 'manufacturer_schedules',
    content: `
The Isuzu NQR (N-Series Quiet Runner) is the most common light truck
used for last-mile delivery in the Philippines. Regular maintenance is critical
for reliability in heavy Manila traffic.

RECOMMENDED MAINTENANCE SCHEDULE:

Every 5,000 km or 3 months (whichever comes first):
- Engine oil and filter change
- Oil filter replacement
- Fuel filter inspection
- Air cleaner element check
- All lights and instruments check
- Brake lines and hoses inspection
- Steering and suspension check

Every 10,000 km or 6 months:
- Replace engine oil and filter (if not done at 5,000 km)
- Replace fuel filter
- Adjust valve clearance
- Inspect/adjust brake system
- Wheel bearing grease check
- Rear axle oil check

Every 20,000 km or 12 months:
- Replace all fluids (engine oil, brake fluid, coolant)
- Replace air filter
- Inspect timing belt
- Front/rear axle oil replacement
- Brake shoe and drum check

Every 40,000 km or 24 months:
- Major service
- Timing belt replacement (if applicable)
- Clutch fluid replacement
- Transmission oil replacement
- Comprehensive safety inspection

COMMON ISSUES IN PHILIPPINE CONTEXT:
- Overheating in traffic: Common in EDSA standstills
- Brake wear: Frequent stops in traffic accelerate wear
- Suspension stress: Poor road conditions (potholes, floods)
- Fuel contamination: Poor fuel quality in some provinces

SPECIFIC RECOMMENDATIONS:
- Use synthetic oil for high-temperature operation
- Check brake pads every 5,000 km (urban use)
- Monitor temperature gauge during traffic
- Inspect suspension after flood exposure
- Use quality fuel from branded stations
`.trim(),
    metadata: {
      source: 'Isuzu Philippines',
      vehicleTypes: ['Isuzu NQR', 'N-Series', 'Light Truck'],
      componentSystems: ['engine', 'brakes', 'suspension', 'transmission'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'maint_toyota_hiai',
    title: 'Toyota HiAce Maintenance Schedule',
    category: 'manufacturer_schedules',
    content: `
The Toyota HiAce is popular for van-based delivery in Metro Manila.
Known for durability but requires strict maintenance schedule.

RECOMMENDED MAINTENANCE SCHEDULE:

Every 5,000 km or 3 months:
- Engine oil and filter change
- Oil filter replacement
- Drive belt inspection
- Brake fluid level check
- Air conditioning filter check

Every 10,000 km or 6 months:
- Replace engine oil and filter
- Replace air conditioner filter
- Adjust valve clearance
- Inspect brake system
- Front axle grease
- Steering gear oil check

Every 20,000 km or 12 months:
- Replace all fluids
- Replace air filter
- Inspect/adjust valve clearance
- Rear axle oil check
- Brake shoe adjustment

EVERY 40,000 km or 24 months:
- Comprehensive inspection
- Timing belt replacement
- Clutch fluid replacement
- Transmission oil replacement
- All lubricants replacement

PHILIPPINE-SPECIFIC CONCERNS:
- Air conditioning: Critical in hot weather
- Suspension: Road quality causes accelerated wear
- Electrical system: Frequent on-off in traffic strains battery
- Tires: Potholes damage sidewalls

RECOMMENDATIONS:
- Monthly battery checks (hot weather use)
- AC service before summer (March-April)
- Tire rotation every 5,000 km
- Inspect shocks after hitting major potholes
- Keep jumper cables for traffic-related battery drain
`.trim(),
    metadata: {
      source: 'Toyota Motor Philippines',
      vehicleTypes: ['Toyota HiAce', 'Van'],
      componentSystems: ['engine', 'ac', 'electrical', 'tires'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'maint_honda_click',
    title: 'Honda Click 125i Maintenance Guide',
    category: 'manufacturer_schedules',
    content: `
Honda Click 125i is popular for motorcycle delivery in congested areas.
Lightweight and fuel-efficient, ideal for Manila traffic.

MAINTENANCE SCHEDULE:

Every 1,000 km or monthly:
- Change engine oil (4T mineral oil)
- Clean/replace oil filter
- Clean air filter
- Chain adjustment and lubrication
- Brake pad check
- Tire pressure check

Every 4,000 km:
- Replace oil filter
- Adjust valve clearance
- Check battery electrolyte level
- Inspect brake system
- Check all nuts and bolts

Every 8,000 km:
- Replace all fluids
- Replace spark plug
- Adjust/replace chain and sprocket
- Inspect suspension
- Check electrical connections

PHILIPPINE MOTORCYCLE CONSIDERATIONS:
- Rain exposure: Daily washing to prevent rust
- Flood exposure: Water in gearbox, wheel bearings
- Heat stress: Engine overheating in traffic
- Theft: Security parking essential

SPECIFIC ISSUES:
- Chain wear: Dust and sand accelerate wear
- Brake wear: Frequent stops
- Battery: Traffic drains battery quickly
- Tires: Potholes cause wheel misalignment

RECOMMENDATIONS:
- Semi-synthetic oil for hot weather
- Chain cleaning every 500 km in dusty areas
- Battery replacement every 1 year (tropical heat)
- Waterproof cover for rain
- Regular tire pressure checks (potholes)
- Lock and chain when parked
`.trim(),
    metadata: {
      source: 'Honda Philippines',
      vehicleTypes: ['Honda Click', 'Motorcycle', 'Scooter'],
      componentSystems: ['engine', 'chain', 'brakes', 'electrical'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },

  // ===== BREAKDOWN PATTERNS =====
  {
    id: 'breakdown_overheating',
    title: 'Engine Overheating in Traffic',
    category: 'breakdown_patterns',
    content: `
Engine overheating is a leading cause of breakdown in Metro Manila
due to extreme traffic congestion and tropical climate.

ROOT CAUSES:
- Extended idling in traffic (1-2 hours in standstill)
- Insufficient airflow at low speeds
- Radiator clogging (dust, debris)
- Cooling system wear (old hoses, leaks)
- AC load adding to engine heat

WARNING SIGNS:
- Temperature gauge rising above halfway
- Steam from under hood
- Loss of power/acceleration
- Sweet smell (coolant leak)
- Check engine light

PREVENTIVE MEASURES:
- Check coolant level weekly
- Radiator cleaning every 20,000 km
- Replace belts and hoses at 40,000 km
- Use coolant with anti-boil additives
- Turn off engine if stopped >5 minutes

TRAFFIC-SPECIFIC STRATEGY:
- Turn off engine if stopped >3 minutes
- Use hazard lights when stationary
- Keep window cracked for ventilation
- Monitor temperature gauge constantly
- Keep extra coolant in vehicle

EMERGENCY RESPONSE:
- Pull over immediately if red zone
- Turn on heater (draws heat from engine)
- Do NOT open radiator cap while hot
- Call for tow truck (available in NCR)
`.trim(),
    metadata: {
      source: 'Fleet Maintenance Records',
      vehicleTypes: ['All'],
      componentSystems: ['engine', 'cooling'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'breakdown_brakes',
    title: 'Brake System Failure Patterns',
    category: 'breakdown_patterns',
    content: `
Brake failure is critical in Manila's stop-and-go traffic.
Frequent braking in congestion accelerates wear.

COMMON FAILURE MODES:
- Brake pad wear (thin, grinding sound)
- Brake fluid leak (spongy pedal)
- Overheated brakes (burning smell)
- Seized caliper (vehicle pulls to one side)

WARNING SIGNS:
- Squealing or grinding noise
- Vehicle pulling to one side
- Longer stopping distance
- Brake warning light
- Vibration in brake pedal

RISK FACTORS:
- Stop-and-go traffic (EDSA, Ortigas)
- Heavy loads (overloaded trucks)
- Wet conditions (rain)
- Flood water (salt water corrosive)

PREVENTIVE MEASURES:
- Check pads every 5,000 km (urban use)
- Flush brake fluid every 40,000 km
- Inspect lines for leaks
- Check caliper pins
- Replace drums at 100,000 km

PHILIPPINE CONTEXT:
- Brake dust and sand increase wear
- Flood water contaminates drums
- Overloading common in delivery
- Jeepneys stopping abruptly causes hard braking

RECOMMENDATIONS:
- Use engine braking in traffic
- Downshift to slow down
- Visual inspection monthly
- Brake fluid level check weekly
- Replace pads at 3mm thickness
`.trim(),
    metadata: {
      source: 'Fleet Maintenance Records',
      vehicleTypes: ['All'],
      componentSystems: ['brakes', 'safety'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'breakdown_battery',
    title: 'Battery and Electrical Issues',
    category: 'breakdown_patterns',
    content: `
Battery failure is common in Philippine logistics due to:
- Hot weather accelerating water loss
- Traffic jams draining battery (lights, AC)
- Old battery (2+ years)
- Poor connections (corrosion)

FAILURE SYMPTOMS:
- Slow engine crank
- Clicking sound when starting
- Dim headlights
- Electrical glitches (dashboard resets)
- Dead battery after overnight parking

PHILIPPINE FACTORS:
- High temperatures evaporate water
- Frequent engine starts/stops in traffic
- Humidity corrodes terminals
- Poor quality replacement batteries

PREVENTIVE MEASURES:
- Test battery monthly (load test)
- Clean terminals with baking soda
- Check water level (if non-sealed)
- Replace at 2 years maximum
- Jump cables always in vehicle

TRAFFIC-SPECIFIC:
- Turn off unnecessary electronics in traffic
- Turn off engine if stopped >5 minutes
- Higher-capacity battery for delivery vans
- Solar panel optional for parked trucks

EMERGENCY:
- Jump start only if battery is truly dead
- Check alternator output (should be 13.5-14.5V)
- Replace if charge test fails
- Keep spare battery for motorcycle fleet
`.trim(),
    metadata: {
      source: 'Fleet Maintenance Records',
      vehicleTypes: ['All'],
      componentSystems: ['electrical', 'battery'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },

  // ===== SERVICE INTERVALS =====
  {
    id: 'interval_oil_changes',
    title: 'Oil Change Intervals for Urban Driving',
    category: 'service_intervals',
    content: `
Oil change intervals must be shortened for Manila driving:
- Normal schedule: 10,000 km
- Manila schedule: 5,000 km

REASON FOR SHORTER INTERVALS:
- Extended idling contaminates oil faster
- Stop-and-go traffic
- Dust and pollution
- High temperatures
- Humidity

OIL TYPES:
Mineral Oil:
- Change every 5,000 km (Manila)
- Cheapest option
- Adequate for older engines

Semi-Synthetic:
- Change every 7,500 km
- Better heat protection
- Recommended for hot climate

Full Synthetic:
- Change every 10,000 km
- Best protection
- Recommended for new engines

RECOMMENDATIONS:
- Use semi-synthetic for cost/benefit balance
- Check oil color monthly (black = change now)
- Monitor oil level weekly
- Use same brand consistently
- Keep extra oil in vehicle

SPECIFIC GUIDELINES:
- Isuzu NQR: 5,000 km with mineral
- Toyota HiAce: 7,500 km with semi-synthetic
- Honda Click: 1,000 km with 4T mineral
- Heavy loads: Reduce interval by 20%
`.trim(),
    metadata: {
      source: 'Maintenance Best Practices',
      vehicleTypes: ['All'],
      componentSystems: ['engine', 'lubrication'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'interval_tire_service',
    title: 'Tire Maintenance Schedule',
    category: 'service_intervals',
    content: `
Tires are critical for delivery safety in Philippine road conditions.

ROTATION: Every 5,000 km
- Front to rear, left to right
- Prevents uneven wear
- Extends tire life

WHEEL ALIGNMENT: Every 10,000 km or after impact:
- Potholes are common (EDSA, provincial roads)
- Pulling to one side indicates alignment issue
- Uneven tire wear indicates problem

TIRE REPLACEMENT:
- Tread depth < 2mm: Replace immediately
- Cracks/bulges: Replace immediately
- Age >5 years: Replace regardless of tread

PHILIPPINE CONDITIONS:
- Potholes damage sidewalls
- Flood water weakens rubber
- Sun degrades rubber (UV damage)
- Overloading common

SPECIFIC RECOMMENDATIONS:
- Check pressure weekly (under-inflation = heat buildup)
- Use tire covers for parked vehicles
- Inspect after hitting major pothole
- Rotate every 5,000 km
- Keep spare tire inflated

ROAD HAZARDS:
- Open manhole covers (common in Manila)
- Steel plates on construction sites
- Flood debris (nails, glass)
- Rough provincial roads

CHECKLIST:
- Visual inspection weekly
- Pressure check weekly
- Rotation at 5,000 km
- Alignment at 10,000 km
- Balance when replacing tires
`.trim(),
    metadata: {
      source: 'Tire Safety Guidelines',
      vehicleTypes: ['All'],
      componentSystems: ['tires', 'suspension'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== CLIMATE CONSIDERATIONS =====
  {
    id: 'climate_rainy_season',
    title: 'Rainy Season Maintenance (June - November)',
    category: 'climate_considerations',
    content: `
The rainy season (habagat) from June to November requires
special vehicle maintenance considerations.

FLOOD DAMAGE:
- Water in engine: Hydrolock, bent connecting rods
- Water in transmission: Corrosion, failure
- Water in brake drums: Rust, reduced braking
- Water in axle: Bearing failure
- Water in electrical: Short circuits, corrosion

PRE-RAIN PREPARATION (May):
- Check wiper blades (replace if streaking)
- Check tire tread (<2mm is dangerous on wet roads)
- Test brakes (wet weather requires full braking power)
- Check all lights (heavy rain visibility)
- Inspect undercoating for rust
- Test horn (often used in rain)

DURING RAINY SEASON:
- Check engine oil for water contamination (milky appearance)
- Grease exposed fittings (chassis, suspension)
- Clean brake drums (remove water)
- Dry electrical connectors
- Wash undercarriage after flood exposure

POST-RAIN ACTIONS:
- Flush brake fluid if water suspected
- Change gearbox oil if water entered
- Dry electrical components with compressed air
- Treat rust spots immediately
- Re-grease all fittings

CRITICAL ACTIONS AFTER FLOOD:
- DO NOT start if water reached dashboard level
- Remove spark plugs, crank engine (expels water)
- Change all fluids (engine, gearbox, differential, brakes)
- Dry all electrical connectors
- Re-grease chassis points

WARNING SIGNS OF WATER DAMAGE:
- Milky oil (coolant/oil mix)
- Rust on undercarriage
- Electrical glitches
- Unusual noises (grinding, whining)
- Smoke from exhaust (white smoke = water)
`.trim(),
    metadata: {
      source: 'Philippine Climate Guide',
      vehicleTypes: ['All'],
      componentSystems: ['all'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'climate_hot_season',
    title: 'Hot Season Maintenance (March - May)',
    category: 'climate_considerations',
    content: `
The hot season (March to May) causes extreme heat stress
on vehicles, especially in traffic.

HEAT-RELATED ISSUES:
- Engine overheating
- Battery water evaporation
- Tire blowouts from heat
- AC strain and failure
- Fuel vaporization (hard starting)

PRE-SUMMER PREPARATION (February):
- Flush and refill coolant (use boiling point 105°C+)
- Replace battery if >2 years old
- Check AC system (clean condenser, check freon)
- Inspect belts and hoses (heat cracks rubber)
- Test radiator cap pressure

SUMMER DRIVING:
- Monitor temp gauge constantly
- Use heater if overheating (draws heat)
- Park in shade when possible
- Check battery water level weekly
- Keep extra coolant onboard

AC SYSTEM CARE:
- Clean condenser (bugs, dust)
- Check freon level (weak airflow = low freon)
- Inspect belts (slipping = poor cooling)
- Replace cabin air filter
- Run AC weekly to prevent seal drying

SPECIFIC RISKS:
- Traffic standstill: Engine running, no airflow
- Black asphalt: 40°C+ surface temperature
- Interior: 50°C+ when parked
- Electronics overheating

RECOMMENDATIONS:
- Higher-viscosity oil (10W-40 instead of 5W-30)
- Coolant with anti-boil additive
- Window tint (legal limit)
- Sunshade for windshield
- Carry extra water for overheating emergency
`.trim(),
    metadata: {
      source: 'Philippine Climate Guide',
      vehicleTypes: ['All'],
      componentSystems: ['cooling', 'ac', 'tires'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== PREDICTIVE INDICATORS =====
  {
    id: 'predictive_engine_noise',
    title: 'Engine Noise as Failure Predictor',
    category: 'predictive_indicators',
    content: `
Abnormal engine sounds often predict breakdown within 500-1,000 km.
Drivers should report unusual noises immediately.

NOISE TYPES:

Knocking/Tapping:
- Cause: Low oil pressure, worn bearings
- Imminent: Major engine damage
- Action: IMMEDIATE service

Whistling/Squealing:
- Cause: Belt slip, vacuum leak
- Imminent: Belt break, AC failure
- Action: Replace belt, check vacuum

Grinding:
- Cause: Low oil, metal-on-metal
- Imminent: Seizure
- Action: STOP DRIVING, tow truck

Clicking/Ticking:
- Cause: Low oil, valve issues
- Timeline: 500-1,000 km to failure
- Action: Top up oil, schedule service

DRIVER CHECKLIST:
- Listen to engine at idle
- Listen at 2,000 RPM
- Listen under load (accelerating)
- Note when noise occurs (cold, hot, specific RPM)

QUICK RESPONSE:
- Low oil: Top up immediately
- Belt noise: Replace belt ASAP
- Knocking: Tow truck required
- Ticking: Drive directly to shop
`.trim(),
    metadata: {
      source: 'Predictive Maintenance AI',
      vehicleTypes: ['All'],
      componentSystems: ['engine'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },
  {
    id: 'predictive_vibration',
    title: 'Vibration as Failure Indicator',
    category: 'predictive_indicators',
    content: `
Vehicle vibration is a leading indicator of:
- Wheel imbalance
- Brake issues
- Suspension failure
- Drivetrain problems

VIBRATION TYPES:

Steering wheel shake:
- Cause: Wheel imbalance, warped rotors
- Speed: Usually at 60-80 km/h
- Timeline: 1,000-2,000 km to failure
- Action: Wheel balance, rotor check

Seat vibration:
- Cause: Engine mount, driveshaft
- Occurs: All speeds
- Timeline: Unexpected failure risk
- Action: IMMEDIATE inspection

Brake pedal vibration:
- Cause: Warped rotors
- Feel: Pulsating when braking
- Timeline: 500-1,000 km
- Action: Machine or replace rotors

PHILIPPINE CONTEXT:
- Potholes cause wheel imbalance
- Rough roads stress suspension
- Overloading strains components
- Flood water damages bearings

DRIVER RESPONSIBILITY:
- Report vibration when first noticed
- Note speed when vibration occurs
- Note if vibration changes with braking
- Check if load affects vibration

SERVICE PRIORITY:
- Steering shake: Medium priority
- Seat vibration: HIGH priority
- Brake vibration: IMMEDIATE
- Any new vibration: Report for inspection
`.trim(),
    metadata: {
      source: 'Predictive Maintenance AI',
      vehicleTypes: ['All'],
      componentSystems: ['suspension', 'brakes', 'drivetrain'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },
  {
    id: 'predictive_fluid_leaks',
    title: 'Fluid Leak Indicators',
    category: 'predictive_indicators',
    content: `
Fluid leaks predict component failure within 1,000 km.

FLUID TYPES:

Oil Leaks (Black/Brown):
- Source: Engine, transmission
- Appearance: Spots under vehicle
- Timeline: 500-2,000 km to low level
- Action: Find source, monitor level

Coolant Leaks (Green/Orange):
- Source: Radiator, hoses, water pump
- Appearance: Sweet smell, steam
- Timeline: 100-500 km to overheating
- Action: IMMEDIATE repair

Brake Fluid (Clear/Amber):
- Source: Master cylinder, lines
- Appearance: Low pedal, soft brakes
- Timeline: 100-500 km to brake failure
- Action: IMMEDIATE repair

Gasoline/Diesel (Clear, fuel smell):
- Source: Fuel tank, lines
- Appearance: Strong smell, puddles
- Timeline: Fire hazard, immediate
- Action: IMMEDIATE repair

INSPECTION PROCEDURE:
- Check parking spot for fresh spots
- Check all fluid levels weekly
- Inspect hoses and connections
- Check undercarriage for wet spots

DRIVER CHECKLIST:
- Look under vehicle before driving
- Check oil dipstick weekly
- Check coolant reservoir weekly
- Notice any unusual smells
- Notice any new leaks

TRAFFIC CONSIDERATIONS:
- Idling worsens leaks (heat/pressure)
- Vibration from roads loosens fittings
- Hard to see leaks in traffic
- Keep rags to identify leak color
`.trim(),
    metadata: {
      source: 'Predictive Maintenance AI',
      vehicleTypes: ['All'],
      componentSystems: ['all'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
];

/**
 * Zod schema for maintenance queries
 */
export const MaintenanceQuerySchema = z.object({
  vehicleType: z.string().optional(), // Isuzu NQR, HiAce, Click
  component: z.string().optional(), // engine, brakes, etc.
  symptom: z.string().optional(), // overheating, noise, leak
  category: z.enum([
    'manufacturer_schedules',
    'breakdown_patterns',
    'service_intervals',
    'climate_considerations',
    'predictive_indicators',
  ]).optional(),
});

export type MaintenanceQuery = z.infer<typeof MaintenanceQuerySchema>;

/**
 * Filters maintenance knowledge based on query
 */
export function filterMaintenanceKnowledge(
  query: MaintenanceQuery
): MaintenanceDoc[] {
  let filtered = [...VEHICLE_MAINTENANCE_KNOWLEDGE];

  if (query.category) {
    filtered = filtered.filter(doc => doc.category === query.category);
  }

  if (query.vehicleType) {
    const typeLower = query.vehicleType.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.metadata.vehicleTypes.some(type =>
        type.toLowerCase().includes(typeLower)
      )
    );
  }

  if (query.component) {
    const compLower = query.component.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.metadata.componentSystems.some(sys =>
        sys.toLowerCase().includes(compLower)
      ) ||
      doc.content.toLowerCase().includes(compLower)
    );
  }

  if (query.symptom) {
    const symLower = query.symptom.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.content.toLowerCase().includes(symLower)
    );
  }

  // Sort by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  filtered.sort((a, b) =>
    priorityOrder[a.metadata.priority] - priorityOrder[b.metadata.priority]
  );

  return filtered;
}

/**
 * Gets maintenance advice for specific vehicle and symptom
 */
export function getMaintenanceAdvice(
  vehicleType: string,
  symptom: string
): MaintenanceDoc[] {
  return filterMaintenanceKnowledge({
    vehicleType,
    symptom,
  });
}

/**
 * Create text chunks for embedding
 */
export function createMaintenanceEmbeddingChunks(doc: MaintenanceDoc): string[] {
  const maxChunkSize = 500;
  const chunks: string[] = [];

  chunks.push(
    `Maintenance Guide: ${doc.title}\n` +
    `Category: ${doc.category}\n` +
    `Vehicles: ${doc.metadata.vehicleTypes.join(', ')}\n` +
    `Systems: ${doc.metadata.componentSystems.join(', ')}\n`
  );

  const paragraphs = doc.content.split('\n\n');
  let currentChunk = '';

  for (const para of paragraphs) {
    if ((currentChunk + para).length < maxChunkSize) {
      currentChunk += (currentChunk ? '\n\n' : '') + para;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      currentChunk = para;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Get all maintenance knowledge for RAG indexing
 */
export function getAllMaintenanceKnowledgeForRAG(): Array<{
  category: string;
  title: string;
  content: string;
  metadata: {
    source: string;
    vehicleType?: string;
    lastUpdated: number;
  };
}> {
  return VEHICLE_MAINTENANCE_KNOWLEDGE.map(doc => ({
    category: `maintenance_${doc.category}`,
    title: doc.title,
    content: doc.content,
    metadata: {
      source: doc.metadata.source,
      vehicleType: doc.metadata.vehicleTypes[0],
      lastUpdated: doc.metadata.lastUpdated,
    },
  }));
}

export { VEHICLE_MAINTENANCE_KNOWLEDGE };
