export type Plan = 'FREE' | 'PRO' | 'ENTERPRISE';
export type UserRole = 'OWNER' | 'ADMIN' | 'VIEWER';
export type AircraftStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | 'RETIRED';
export type FlightType = 'RECREATIONAL' | 'PART_107' | 'PART_108_BVLOS' | 'WAIVER' | 'COA';
export type MaintenanceType =
  | 'INSPECTION'
  | 'REPAIR'
  | 'FIRMWARE_UPDATE'
  | 'BATTERY_CHECK'
  | 'CALIBRATION'
  | 'PARTS_REPLACEMENT'
  | 'OTHER';
export type PilotStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type DocumentCategory =
  | 'REGISTRATION'
  | 'INSURANCE'
  | 'WAIVER'
  | 'COA'
  | 'REMOTE_ID'
  | 'MAINTENANCE_LOG'
  | 'PILOT_CERT'
  | 'OTHER';
export type AuthorizationType = 'PART_108' | 'WAIVER' | 'COA' | 'OTHER';
export type AuthorizationStatus = 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'REVOKED' | 'PENDING';
export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'OPEN' | 'UNDER_REVIEW' | 'CLOSED';
export type EquipageType = 'REMOTE_ID' | 'DAA' | 'ADS_B' | 'PARACHUTE' | 'LIGHTING' | 'OTHER';
export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
export type AuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'SOFT_DELETE'
  | 'AMEND'
  | 'LOGIN'
  | 'INVITE'
  | 'EXPORT';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: Plan;
  stripeCustomerId?: string | null;
  stripeSubId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  _count?: { users: number; aircraft: number; flightLogs: number; pilots: number; documents: number };
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  orgId: string;
  createdAt?: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  required: boolean;
  checked: boolean;
}

export interface AircraftEquipage {
  id: string;
  aircraftId: string;
  type: EquipageType;
  name: string;
  serialNumber?: string | null;
  manufacturer?: string | null;
  installedAt?: string | null;
  expiresAt?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Aircraft {
  id: string;
  orgId: string;
  make: string;
  model: string;
  serialNumber: string;
  registrationNumber: string;
  nickname?: string | null;
  purchaseDate?: string | null;
  status: AircraftStatus;
  remoteIdSerial?: string | null;
  daaSystem?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  equipage?: AircraftEquipage[];
  _count?: { flightLogs: number; maintenanceRecords: number };
}

export interface PilotCertification {
  id: string;
  pilotId: string;
  type: string;
  certNumber?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  issuingBody?: string | null;
  documentUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Pilot {
  id: string;
  orgId: string;
  name: string;
  email: string;
  phone?: string | null;
  part107CertNumber?: string | null;
  part107ExpiresAt?: string | null;
  medicalExpiresAt?: string | null;
  trainingCompletedAt?: string | null;
  recurrentTrainingDue?: string | null;
  flightReviewDue?: string | null;
  notes?: string | null;
  status: PilotStatus;
  createdAt: string;
  updatedAt: string;
  certifications?: PilotCertification[];
  _count?: { flightLogs: number };
}

export interface Authorization {
  id: string;
  orgId: string;
  type: AuthorizationType;
  status: AuthorizationStatus;
  approvalNumber: string;
  title: string;
  description?: string | null;
  geographicBounds?: string | null;
  maxAltitudeFt?: number | null;
  conditions?: string | null;
  effectiveAt: string;
  expiresAt?: string | null;
  documentId?: string | null;
  document?: DocumentRecord | null;
  createdAt: string;
  updatedAt: string;
  _count?: { flightLogs: number };
}

export interface FlightLog {
  id: string;
  orgId: string;
  aircraftId: string;
  pilotId?: string | null;
  authorizationId?: string | null;
  date: string;
  location: string;
  flightType: FlightType;
  duration: number;
  distance?: number | null;
  maxAltitude?: number | null;
  purpose: string;
  notes?: string | null;
  amendments?: string | null;
  incidentReport?: string | null;
  remoteIdBroadcasting: boolean;
  weatherConditions?: string | null;
  preFlightChecklist?: ChecklistItem[] | null;
  postFlightChecklist?: ChecklistItem[] | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  deletedReason?: string | null;
  aircraft?: Aircraft;
  pilot?: Pilot | null;
  authorization?: Authorization | null;
}

export interface PaginatedFlights {
  items: FlightLog[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CsvImportResult {
  imported: number;
  skipped: number;
  errors: Array<{ row: number; reason: string }>;
}

export interface ChecklistDefaults {
  preFlight: Array<Omit<ChecklistItem, 'checked'>>;
  postFlight: Array<Omit<ChecklistItem, 'checked'>>;
}

export interface MaintenanceRecord {
  id: string;
  orgId: string;
  aircraftId: string;
  type: MaintenanceType;
  description: string;
  performedBy: string;
  performedAt: string;
  nextDueAt?: string | null;
  cost?: number | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  aircraft?: Aircraft;
}

export interface DocumentRecord {
  id: string;
  orgId: string;
  category: DocumentCategory;
  name: string;
  description?: string | null;
  fileUrl: string;
  fileSize?: number | null;
  mimeType?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Incident {
  id: string;
  orgId: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  occurredAt: string;
  resolvedAt?: string | null;
  flightLogId?: string | null;
  aircraftId?: string | null;
  pilotId?: string | null;
  correctiveActions?: string | null;
  createdAt: string;
  updatedAt: string;
  flightLog?: FlightLog | null;
  aircraft?: Aircraft | null;
  pilot?: Pilot | null;
}

export interface OrgInvite {
  id: string;
  orgId: string;
  email: string;
  role: UserRole;
  status: InviteStatus;
  invitedById: string;
  invitedBy?: Pick<User, 'id' | 'name' | 'email'>;
  expiresAt: string;
  acceptedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  orgId: string;
  userId?: string | null;
  user?: Pick<User, 'id' | 'name' | 'email'> | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface BillingPlan {
  id: Plan;
  name: string;
  priceId: string | null;
  features: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  organization: Organization;
}

export const AUTH_REQUIRED_FLIGHT_TYPES: FlightType[] = ['PART_108_BVLOS', 'WAIVER', 'COA'];
