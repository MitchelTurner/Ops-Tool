export type Plan = 'FREE' | 'PRO' | 'ENTERPRISE';
export type UserRole = 'OWNER' | 'ADMIN' | 'VIEWER';
export type AircraftStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | 'RETIRED';
export type FlightType = 'RECREATIONAL' | 'PART_107' | 'PART_108_BVLOS' | 'WAIVER' | 'COA';
export type MaintenanceType = 'INSPECTION' | 'REPAIR' | 'FIRMWARE_UPDATE' | 'BATTERY_CHECK' | 'CALIBRATION' | 'PARTS_REPLACEMENT' | 'OTHER';
export type PilotStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type DocumentCategory = 'REGISTRATION' | 'INSURANCE' | 'WAIVER' | 'COA' | 'REMOTE_ID' | 'MAINTENANCE_LOG' | 'PILOT_CERT' | 'OTHER';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: Plan;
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
  createdAt: string;
  updatedAt: string;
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

export interface FlightLog {
  id: string;
  orgId: string;
  aircraftId: string;
  pilotId?: string | null;
  date: string;
  location: string;
  flightType: FlightType;
  duration: number;
  distance?: number | null;
  maxAltitude?: number | null;
  purpose: string;
  notes?: string | null;
  incidentReport?: string | null;
  remoteIdBroadcasting: boolean;
  weatherConditions?: string | null;
  createdAt: string;
  updatedAt: string;
  aircraft?: Aircraft;
  pilot?: Pilot | null;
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

export interface AuthResponse {
  accessToken: string;
  user: User;
  organization: Organization;
}
