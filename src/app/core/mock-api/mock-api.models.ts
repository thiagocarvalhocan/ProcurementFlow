import { FeatureAction } from '../auth/models/feature-action';

export interface MockUnit {
  id: number;
  code: string;
  sofUnitDescription: string;
  regionOfficeId: number;
  regionOfficeName: string;
  isActive: boolean;
  rajId?: number;
  rajDescription?: string;
  costCenters: Array<{ id: number; description: string }> | undefined;
  createdAt?: string;
  updatedAt?: string;
}

export interface MockProfileSummary {
  id: number;
  name: string;
  description?: string;
}

export interface MockUser {
  id: number;
  name: string;
  email: string;
  employeeNumber: string;
  jobTitle: string;
  phone: string;
  isActive: boolean;
  unitId: number;
  unitName: string;
  profiles: MockProfileSummary[];
  userOwnerUnit?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MockProfileAction extends FeatureAction {
  isActive: boolean;
}

export interface MockProfileFeature {
  id: number;
  name: string;
  code: string;
  isActive: boolean;
  actions: MockProfileAction[];
}

export interface MockProfile {
  id: number;
  name: string;
  description: string;
  accessDeniedEmail: string;
  allowEditing: boolean;
  features: MockProfileFeature[];
  createdAt: string;
  updatedAt: string;
}

export interface MockEntityEvent {
  id: number;
  entityName: string;
  entityId: number;
  action: string;
  userName: string;
  date: string;
}

export interface MockMaterialService {
  id: number;
  description: string;
  descriptionGroup?: string | null;
  descriptionTypeMaterial?: string | null;
  descriptionSupply?: string | null;
  descriptionManagement?: string | null;
  descriptionRule?: string | null;
  codeSaab?: string | null;
  warningGeneral?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  supplyId?: number | null;
  manegementId?: number | null;
  groupId?: number | null;
  ruleId?: number | null;
  typeMaterialId?: number | null;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MockMaterialServiceLink {
  id: number;
  idMaterialServiceLink: number;
  materialServiceId: number;
  unitId: number;
  descriptionTypeMaterial: string;
  descriptionGroup: string;
  description: string;
  startDate: string;
  endDate: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MockMaterialServiceWarning {
  id: number;
  idMaterialService: number;
  alertTypeDescription: string;
  active: boolean;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
  alerts: string[];
}

export interface MockProcess {
  id: number;
  unitId: number;
  processNumber: string;
  startDate: string | null;
  endDate: string | null;
  valueBudget: number;
  defalcation: boolean;
  changeOwnership: boolean;
  twoOpened: boolean;
  reasonDefalcation: string | null;
  statusProcessId: number;
  descriptionStatusProcess: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MockProcessStatus {
  id: number;
  description: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MockRequestContext {
  method: string;
  path: string;
  params: Record<string, string>;
  body: unknown;
  currentUser?: { id: number; name: string; email: string } | null;
}

export interface MockPaginatedResult<T> {
  data: T[];
  totalElements: number;
  totalPages: number;
  pageNumber: number;
  pageSize: number;
}
