/**
 * Philippine Transport Regulations Knowledge Base
 *
 * RAG module containing LTFRB regulations, driver work hour limits,
 * vehicle inspection requirements, and POD documentation rules.
 *
 * Knowledge Categories:
 * - LTFRB regulations (franchising, routes)
 * - Driver work hour limits (labor laws)
 * - Vehicle inspection requirements (LTO)
 * - POD documentation rules (legal requirements)
 *
 * Embedding: Uses Google text-embedding-004 (768 dimensions)
 * RAG Integration: Vector similarity search in Convex knowledge_docs
 *
 * @module ai/rag/regulations
 */

import { z } from 'zod';

/**
 * Regulation document structure
 */
export interface RegulationDoc {
  id: string;
  title: string;
  category: RegulationCategory;
  content: string;
  embedding?: number[];
  metadata: {
    source: string;
    jurisdictions: string[];
    lastUpdated: number;
    priority: 'high' | 'medium' | 'low';
  };
}

/**
 * Regulation categories
 */
export type RegulationCategory =
  | 'ltfrb_franchising'
  | 'driver_hours'
  | 'vehicle_inspection'
  | 'pod_requirements'
  | 'traffic_laws'
  | 'labor_standards';

/**
 * Philippine Transport Regulations Knowledge Base
 *
 * IMPORTANT: Regulations change. This knowledge base represents
 * regulations as of 2025. Always verify with official sources.
 */
export const PHILIPPINE_REGULATIONS: RegulationDoc[] = [
  // ===== LTFRB FRANCHISING =====
  {
    id: 'reg_ltfrb_franchising',
    title: 'LTFRB Franchise Requirements',
    category: 'ltfrb_franchising',
    content: `
The Land Transportation Franchising and Regulatory Board (LTFRB) regulates
public transportation in the Philippines. Private logistics fleets
have different requirements but must comply with DOTR/DOLE standards.

FRANCHISE REQUIREMENTS (Public Transport):
- Certificate of Public Convenience (CPC)
- Route specification (origin, destination, waypoints)
- Fare matrix for public vehicles
- Insurance: Compulsory Third Party Liability (CTPL)
- OR/CR registration
- Motor vehicle inspection (annual)

PRIVATE FLEET REQUIREMENTS:
- Business registration with DTI
- Local government permits (mayor's permit)
- Barangay clearance for operations
- Business permit in city of operation
- Tax identification number (TIN)
- Special permit for hazardous materials

FOR-HIRE VEHICLES (Deliveries):
- LTFRB notification if operating as common carrier
- Operator's license for each driver
- Vehicle registration with transport classification
- Annual inspection with LTO
- CTPL insurance (minimum PHP 200,000 coverage)
- Certificate of Public Convenience (if public)

LEGAL BASE:
- Republic Act 4136 (LTFRB Law)
- DOTR Department Order 2019-001 (modernization)
- Local Government Code (barangay/mayor's permit)
- Land Transportation Franchising Regulatory Board rules

COMPLIANCE REQUIREMENTS:
- Display franchise/certificate in vehicle
- Submit route manifests for public carriers
- Quarterly report for franchise compliance
- Renewal every 5 years (CPC)
- Annual LTO inspection
 `.trim(),
    metadata: {
      source: 'LTFRB + DOTR',
      jurisdictions: ['National', 'LTFRB', 'DOTR'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== DRIVER HOURS =====
  {
    id: 'reg_driver_hours',
    title: 'Driver Work Hour Limits (Labor Code)',
    category: 'driver_hours',
    content: `
Philippine Labor Code protects drivers from overwork.
Fleet managers must track driver hours.

DAILY LIMITS:
- Maximum 8 hours normal work
- Overtime: Maximum 2 hours (total 10 hours)
- Rest period: At least 8 hours after 10-hour shift
- Weekly: Maximum 48 hours (6 days)

NIGHT SHIFT RULES:
- Night differential: +10% of wage (10 PM - 6 AM)
- Hazardous pay: Additional compensation for hazardous work
- 11 PM - 6 AM considered night work

MANDATORY BREAKS:
- 60-minute unpaid lunch break (after 5 hours)
- Additional breaks for long distance trips
- Rest periods every 4 hours of driving

DELIVERY DRIVER SPECIFIC:
- Start time: Cannot start before 5 AM without overtime
- End time: Must end by 10 PM (unless night shift)
- Split shifts allowed with 4-hour break
- Emergency dispatch exception: Limited to 12 hours

EXEMPTIONS:
- Field personnel: Some exemptions apply
- Managerial staff: Exempt but monitored
- Emergency situations: Limited exception

RECORD-KEEPING:
- Daily time records required
- Overtime consent signature
- Break time tracking
- Night shift differentials

PENALTIES:
- Double pay for overtime
- Premium pay for holidays
- Labor department inspection compliance
- Fines for violations: PHP 10,000-200,000

AI RECOMMENDATION:
- Use GPS logs for accurate tracking
- Alert when approaching 8-hour limit
- Prevent dispatch beyond 10 hours
- Schedule rest days (1 per week minimum)
- Flag drivers at 48-hour weekly limit
 `.trim(),
    metadata: {
      source: 'DOLE Labor Code',
      jurisdictions: ['National', 'DOLE'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'reg_mandatory_breaks',
    title: 'Mandatory Rest Periods',
    category: 'driver_hours',
    content: `
REST PERIOD REQUIREMENTS:

8-HOUR SHIFT:
- 1 hour unpaid lunch (after 5 hours)
- Can be split into two 30-minute breaks
- Must be recorded in timesheet
- Cannot be waived (mandatory)

10-HOUR SHIFT (with overtime):
- 2 hours overtime max
- Total shift cannot exceed 10 hours
- 8 hours rest required after
- Overtime must be paid +30%

WEEKLY:
- 6 days maximum workweek
- 1 day off mandatory
- 48 hours total maximum
- Exceeding requires approval + premium pay

DELIVERY SPECIFIC:
- Break between routes (if multi-route)
- End-of-day log-off required
- Cannot work split shifts (AM/PM) on same day
- 10-hour limit includes loading time

COMPLIANCE:
- Time stamp on GPS logs
- Start/end shift records
- Break documentation
- Overtime approval signatures

AI APPLICATION:
- Alert at 7 hours worked
- Auto-logout at 10 hours
- Rest day scheduling
- Weekly summary for compliance
 `.trim(),
    metadata: {
      source: 'DOLE Labor Code',
      jurisdictions: ['National', 'DOLE'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== VEHICLE INSPECTION =====
  {
    id: 'reg_lto_inspection',
    title: 'LTO Annual Inspection Requirements',
    category: 'vehicle_inspection',
    content: `
Land Transportation Office (LTO) requires annual inspection for
all commercial vehicles.

ANNUAL INSPECTION (PMVIC):
- Emission test (carbon monoxide, hydrocarbons)
- Undercarriage inspection
- Brake test (road test)
- Light and electrical check
- Registration renewal (sticker)

INSPECTION FAILURES:
- High emission (diesel smoke): Tune-up required
- Brake failure: Repair and re-test
- Light issues: Fix and return
- Structural damage: Major repair required
- Missing documents: Complete requirements

VEHICLE CATEGORIES:
- Light trucks: Commercial registration
- Vans: Commercial registration
- Motorcycle: Annual check (safety inspection)
- Private vehicles: 5-year renewal

SPECIFIC REQUIREMENTS:
- Insurance: CTPL (Compulsory Third Party Liability)
- Emission: Must pass opacity test
- Brakes: Minimum stopping distance
- Lights: All working (headlights, tail lights, signal)
- Horn: Working horn required

DOCUMENTS CARRIED:
- Official Receipt (OR)
- Certificate of Registration (CR)
- Insurance certificate
- Driver's license
- Franchise (if public transport)

FREQUENCY:
- Private vehicles: Every 5 years (new)
- Commercial vehicles: Every year
- 40-year-old vehicles: Semi-annual (twice a year)

DELIVERY FLEET:
- Track inspection due dates
- Schedule maintenance before inspection
- Pre-inspection check by company mechanic
- Keep vehicle clean for inspection

PENALTIES:
- Fine: PHP 2,000-5,000 for expired registration
- Impoundment for no registration
- Fine: PHP 5,000-10,000 for failed emission
- 3-day fix period for most issues

AI TRACKING:
- Alert 30 days before expiration
- Prevent dispatch if registration expired
- Maintain inspection history
- Emission prediction (tune-up if black smoke)
 `.trim(),
    metadata: {
      source: 'LTO + DOTR',
      jurisdictions: ['National', 'LTO'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'reg_emission_standards',
    title: 'Vehicle Emission Standards',
    category: 'vehicle_inspection',
    content: `
Philippine emission standards for commercial vehicles.

EMISSION LIMITS (Diesel Vehicles):
- Carbon Monoxide (CO): <0.5% volume
- Hydrocarbons (HC): <500 ppm
- Opacity: <50% smoke density
- Particulate Matter: Visual smoke test

Emission Failure Causes:
- Injectors: Dirty/clogged
- Fuel: Poor quality diesel
- Air filter: Clogged
- Engine: Timing issues
- Turbocharger: Faulty

PRE-INSPECTION CHECKLIST:
- Change oil and filter (3,000 km before test)
- Use premium diesel (Shell, Caltex, Petron)
- Clean air filter (blow from inside out)
- Check turbocharger (whining = problem)
- Check injectors (rough idle)

TEST DAY TIPS:
- Use highway (100 km/h) to clean exhaust
- Warm up engine 15 minutes
- Bring all documents
- Arrive early (queues are long)
- Have mechanic standby for immediate re-test if fail

FREQUENCY:
- Annual with LTO inspection
- Random roadside checks (MMDA, PNP)
- Barangay checkpoints

PENALTIES:
- PHP 5,000 for emission failure
- 3-day repair window
- Impound for repeated offenses
- Business permit suspension for fleet

AI-GENERATED ALERTS:
- Black smoke alert: Recommend tune-up
- 3,000 km reminder before inspection
- Track emissions at each maintenance
- Monitor fuel quality logs
 `.trim(),
    metadata: {
      source: 'LTO + DENR',
      jurisdictions: ['National', 'LTO', 'DENR'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },

  // ===== POD REQUIREMENTS =====
  {
    id: 'reg_pod_requirements',
    title: 'Proof of Delivery Documentation',
    category: 'pod_requirements',
    content: `
Proof of Delivery (POD) is the legal record of successful delivery.
Required for:

LEGAL REQUIREMENTS:
- Proof of recipient identity
- Proof of delivery location
- Time of delivery
- Condition of package
- Recipient confirmation

POD COMPONENTS:
1. Photo of delivered package:
- Front of package
- Clear, readable tracking number
- Background identifiable (recipient location)
- Not blurry or dark
- Include GPS coordinates timestamp

2. Signature (if required):
- Recipient signature on screen
- Legible, full name
- Date and time
- Witness signature if recipient unavailable

3. Location Data:
- GPS coordinates of POD
- Must be within 100m of delivery address
- Timestamp of photo
- Map screenshot (optional but recommended)

DELIVERY EXCEPTIONS:
- Recipient unavailable: Leave with authorized person
- Refusal to accept: Photo of undelivered
- Damaged package: Photo of damage
- Wrong address: Photo of actual location

LEGAL VALIDITY:
- Admissible in court (dispute resolution)
- Tax requirement (BIR)
- Internal audit trail
- Insurance claim requirement
- Liability protection

DATA RETENTION:
- 5 years minimum (BIR requirement)
- Secure storage (encrypted)
- Immutable (write-once, read-many)
- Audit trail for all access

BEST PRACTICES:
- Camera geotagging (auto from GPS)
- Time synchronization
- Watermark with date, time, location
- Immediate upload to server
- Backup in cloud (7 years)

AI-ASSISTED VERIFICATION:
- Face detection (recipient in photo)
- GPS geofence check (within 100m)
- Time validation (within delivery window)
- Signature analysis (detect blank signatures)
- Anomaly detection (mock GPS, timestamp inconsistency)
 `.trim(),
    metadata: {
      source: 'DTI + BIR',
      jurisdictions: ['National', 'DTI', 'BIR'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'reg_electronic_pod',
    title: 'Electronic POD Systems',
    category: 'pod_requirements',
    content: `
Electronic POD (e-POD) using digital signatures is legally
recognized in the Philippines if:

REQUIREMENTS FOR E-POD VALIDITY:
- Digital signature: Electronic signature law (RA 8792)
- Timestamp: UTC time with server sync
- Geolocation: GPS coordinates on submission
- Authentication: Driver login credentials
- Audit trail: All access logged

DIGITAL SIGNATURE VALIDITY:
- Recognized under E-Commerce Act
- Biometric (fingerprint) if enhanced security
- Timestamp accuracy: NTP-synced server
- IP address and device ID logged
- Hash of document (integrity)

ADVANTAGES:
- Instant availability
- No paper storage
- Searchable database
- Automatic reports
- Lower cost (no paper)

SECURITY REQUIREMENTS:
- Server-side authentication
- Blockchain not required but recommended
- Immutable record (append-only log)
- Access control (role-based)
- Regular backups (3 copies minimum)

CONSIDERATIONS:
- Offline mode: Queue for upload
- Audit trail: Who viewed, when
- Fallback: Paper backup for remote areas
- Data Privacy Act compliance
- Tax compliance (BIR)

INTERNATIONAL STANDARD:
- UN Model Law on Electronic Communications
- ASEAN Framework (cross-border)
- Cross-reference with international contracts

AI FEATURES:
- Signature verification (detect blank/fake)
- Photo analysis (package condition)
- GPS geofence check
- Time validation
- Duplicate detection (prevent double billing)
 `.trim(),
    metadata: {
      source: 'DTI + DICT',
      jurisdictions: ['National', 'DTI', 'DICT'],
      lastUpdated: Date.now(),
      priority: 'medium',
    },
  },

  // ===== TRAFFIC LAWS =====
  {
    id: 'reg_truck_ban',
    title: 'Truck Ban in Metro Manila',
    category: 'traffic_laws',
    content: `
Metro Manila has a truck ban to reduce congestion.
Fleet managers must schedule around these windows.

TRUCK BAN SCHEDULE:
- Morning: 6:00 AM - 9:00 AM
- Evening: 5:00 PM - 8:00 PM
- Applies to: 6+ wheeled vehicles, >4,500 kg

AFFECTED ROADS:
- EDSA (full length)
- C-5 (Taguig to Quezon City)
- Roxas Boulevard
- Commonwealth Avenue
- España Avenue
- Taft Avenue

EXEMPTIONS:
- Emergency vehicles
- Food delivery (with permit)
- Construction materials (with permit)
- Fuel trucks (exempted)
- Permits: Mayor's Office or MMDA

PENALTIES:
- Fine: PHP 2,000-4,000
- Impoundment for repeated violations
- Driver's license points (demerit)
- Vehicle impound for 3+ violations

ALTERNATE TIMING:
- Deliver before 6:00 AM or after 9:00 AM
- Deliver before 5:00 PM or after 8:00 PM
- Use motorcycles for small parcels
- Pre-load trucks outside ban hours

EXCEPTION PERMITS:
- Mayor's permit (local)
- MMDA exemption (rare)
- Company memorandum
- Emergency delivery documentation

AI OPTIMIZATION:
- Schedule around ban times
- Alert driver 1 hour before ban
- Route planning to avoid ban roads
- Motorcycle substitution for small loads
- Pre-loading before ban starts

MONITORING:
- MMDA CCTV enforcement
- Traffic enforcers (MMDA, PNP)
- LTO checkpoints
- CCTV violation tickets

GPS INTEGRATION:
- Geofence alert when entering ban zone
- Time-based blocking (prevent start)
- Route recalculation for alternative
- Proof of exemption (if permitted)
 `.trim(),
    metadata: {
      source: 'MMDA + LTO',
      jurisdictions: ['Metro Manila', 'MMDA', 'LTO'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'reg_number_coding',
    title: 'UVVRP Number Coding',
    category: 'traffic_laws',
    content: `
The Unified Vehicular Volume Reduction Program (UVVRP),
commonly called "number coding", reduces traffic.

CODING SCHEME:
- Monday: Vehicles ending in 1 or 2
- Tuesday: 3 or 4
- Wednesday: 5 or 6
- Thursday: 7 or 8
- Friday: 9 or 0

TIME WINDOWS:
- 7:00 AM - 7:00 PM (no coding hours)
- Applies: National Capital Region (NCR)
- No coding: Holidays, weekends

PENALTIES:
- Fine: PHP 500-1,000
- Towed to impounding
- License check at checkpoint
- Business permit: Can be revoked

FLEET CONSIDERATIONS:
- Assign vehicles by plate ending number
- Keep spare vehicles for coding days
- Schedule coding vehicles for maintenance
- Assign non-coding vehicles for urgent routes

EXEMPTIONS:
- Emergency vehicles
- Foreign plates (7 days grace)
- Company cars with Mayor's permit
- Hybrid/Electric vehicles (some cities)

AI SCHEDULING:
- Filter drivers by plate number
- Alert coding day for each vehicle
- Auto-assign non-coding vehicles
- Maintenance schedule on coding days
- Holiday tracking (no coding)

EXAMPLE:
- Plate ABC 123 (ends in 3): Coding on Tuesday
- Plate XYZ 789 (ends in 9): Coding on Friday
- Delivery on Monday requires non-coding vehicle

GPS CHECK:
- Plate number database
- Auto-check before dispatch
- Alternative routing if no vehicles
- Combine with truck ban schedule
 `.trim(),
    metadata: {
      source: 'MMDA + LTO',
      jurisdictions: ['Metro Manila', 'MMDA'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },

  // ===== LABOR STANDARDS =====
  {
    id: 'reg_minimum_wage',
    title: 'Minimum Wage and Benefits',
    category: 'labor_standards',
    content: `
Philippine labor standards for delivery drivers.

MINIMUM WAGE (NCR 2025):
- Daily: PHP 610 (PHP 76.25/hr)
- Monthly: PHP 18,000 (approximately)
- 13th Month Pay: Mandatory
- 13th Month Pay: Pro-rated for new hires

DELIVERY DRIVER COMPONENTS:
- Basic wage: PHP 610/day
- COLA (Cost of Living): PHP 30/day
- Hazard Pay: PHP 30/day (exposure to elements)
- Night Differential: +10% (10 PM - 6 AM)
- Overtime: +30% hourly rate

MANDATORY BENEFITS:
- SSS (Social Security): ~PHP 1,820/month
- PhilHealth: ~PHP 600/month
- Pag-IBIG: ~PHP 100/month
- 13th Month Pay: 1 month salary
- Service Incentive Leave: 5 days/year

DRIVER CLASSIFICATION:
- Piece-rate: Paid per delivery
- Daily-rate: Fixed 8-hour day
- Monthly-rate: Fixed salary + overtime
- Commission-based: Base + per-delivery

OVERTIME:
- 8 hours normal workday
- 2 hours overtime (10 hours max)
- Beyond 10 hours: Illegal
- Overtime: +30% of hourly rate

LEAVE BENEFITS:
- Service Incentive Leave: 5 days
- Sick Leave: 5 days (after 1 year)
- Vacation Leave: 5 days (after 1 year)
- Maternity/Paternity: As per law
- Emergency Leave: As per company policy

AI COMPLIANCE:
- Track work hours accurately
- Alert at 8 hours (overtime start)
- Alert at 10 hours (shift end)
- Calculate overtime pay
- Monitor piece-rate fairness

PAYMENT DOCUMENTS:
- Daily time record
- Overtime approval
- Piece-rate calculations
- Benefits contribution
- 13th month pay computation

PENALTIES:
- Double pay for overtime
- Triple pay for holidays
- Fine: PHP 10,000-200,000 for violations
- Back pay calculation for underpayment
 `.trim(),
    metadata: {
      source: 'DOLE + NWPC',
      jurisdictions: ['National', 'DOLE'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
  {
    id: 'reg_contractual',
    title: 'Contractual Driver Rules',
    category: 'labor_standards',
    content: `
Contractual (project-based) drivers have specific protections.

CONTRACTUAL STATUS:
- Maximum 5 months contract
- 6-month break before re-contract
- Benefits: SSS, PhilHealth, Pag-IBIG
- No 13th month (unless 6+ months)

RIGHTS:
- SSS, PhilHealth, Pag-IBIG mandatory
- Holiday pay (if worked)
- Overtime pay (if >8 hours)
- Safe workplace (POD safety)
- Membership in labor union

PROHIBITED PRACTICES:
- "Endo" (end of contract every 5 months)
- Underpayment of minimum wage
- No benefits (illegal)
- Piece-rate below minimum
- No overtime payment

REGULARIZATION:
- 6 months total service = regular
- Security of tenure
- Full benefits (13th month, leave)
- Health insurance (HMO)
- Retirement benefits

FLEET MANAGEMENT:
- Track contract end dates
- regularization plan
- Skill development (training)
- Performance evaluation
- Fair compensation

AI ALERTS:
- 30-day notice before contract end
- Performance summary for regularization
- Benefits calculator
- Compliance check (all benefits paid)
- Contract renewal recommendation

LEGAL BASE:
- Labor Code Article 295 (Contractual)
- DOLE Department Order 174
- Security of Tenure (6 months)
- ILO Convention 87 (security of tenure)

EMPLOYEE CLASSIFICATION:
- Employee vs. Contractor test
- Control test: Company controls work = employee
- Economic dependence test
- Integration test (part of operations)
 `.trim(),
    metadata: {
      source: 'DOLE + NLRC',
      jurisdictions: ['National', 'DOLE'],
      lastUpdated: Date.now(),
      priority: 'high',
    },
  },
];

/**
 * Zod schema for regulation queries
 */
export const RegulationQuerySchema = z.object({
  jurisdiction: z.string().optional(), // National, Metro Manila, etc.
  category: z.enum([
    'ltfrb_franchising',
    'driver_hours',
    'vehicle_inspection',
    'pod_requirements',
    'traffic_laws',
    'labor_standards',
  ]).optional(),
  vehicleType: z.string().optional(), // truck, van, motorcycle
});

export type RegulationQuery = z.infer<typeof RegulationQuerySchema>;

/**
 * Filter regulations by query
 */
export function filterRegulations(query: RegulationQuery): RegulationDoc[] {
  let filtered = [...PHILIPPINE_REGULATIONS];

  if (query.category) {
    filtered = filtered.filter(doc => doc.category === query.category);
  }

  if (query.jurisdiction) {
    const jurisLower = query.jurisdiction.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.metadata.jurisdictions.some(j =>
        j.toLowerCase().includes(jurisLower)
      )
    );
  }

  if (query.vehicleType) {
    const typeLower = query.vehicleType.toLowerCase();
    filtered = filtered.filter(doc =>
      doc.content.toLowerCase().includes(typeLower)
    );
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  filtered.sort((a, b) =>
    priorityOrder[a.metadata.priority] - priorityOrder[b.metadata.priority]
  );

  return filtered;
}

/**
 * Get compliance checklist for fleet operations
 */
export function getComplianceChecklist(): string[] {
  const docs = filterRegulations({ category: 'vehicle_inspection' });
  const checklist: string[] = [];

  for (const doc of docs) {
    const lines = doc.content.split('\n');
    for (const line of lines) {
      if (line.match(/^\- /)) {
        checklist.push(line.substring(2));
      }
    }
  }

  return checklist.slice(0, 20); // Top 20 items
}

/**
 * Create embedding chunks for regulations
 */
export function createRegulationEmbeddingChunks(doc: RegulationDoc): string[] {
  const maxChunkSize = 500;
  const chunks: string[] = [];

  chunks.push(
    `Regulation: ${doc.title}\n` +
    `Category: ${doc.category}\n` +
    `Jurisdiction: ${doc.metadata.jurisdictions.join(', ')}\n`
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
 * Get all regulations for RAG
 */
export function getAllRegulationsForRAG(): Array<{
  category: string;
  title: string;
  content: string;
  metadata: {
    source: string;
    lastUpdated: number;
  };
}> {
  return PHILIPPINE_REGULATIONS.map(doc => ({
    category: `regulation_${doc.category}`,
    title: doc.title,
    content: doc.content,
    metadata: {
      source: doc.metadata.source,
      lastUpdated: doc.metadata.lastUpdated,
    },
  }));
}

export { PHILIPPINE_REGULATIONS };
