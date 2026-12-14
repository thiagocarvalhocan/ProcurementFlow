import { RAJ } from './../../models/RAJ';
import { CostCenter } from '../../models/CostCenter';
import { ActionCode, FeatureCode } from '../auth/feature-codes';
import { MOCK_ACCOUNTS } from '../auth/mock-auth-data';
import { FeatureAction } from '../auth/models/feature-action';
import { UserFeature } from '../auth/models/user-feature';
import {
  MockEntityEvent,
  MockMaterialService,
  MockMaterialServiceLink,
  MockMaterialServiceWarning,
  MockProcess,
  MockProcessStatus,
  MockProfile,
  MockProfileFeature,
  MockUnit,
  MockUser,
} from './mock-api.models';
import { AlertType } from '../../models/AlertType';

function loadPersisted<T>(name: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem('procurementflow_mock_' + name);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as unknown as T;
    return fallback;
  } catch {
    return fallback;
  }
}

const ALL_ACTIONS: ActionCode[] = [
  ActionCode.View,
  ActionCode.Create,
  ActionCode.Edit,
  ActionCode.Delete,
];
const EDIT_ACTIONS: ActionCode[] = [ActionCode.View, ActionCode.Edit];

const buildActions = (codes: ActionCode[]): FeatureAction[] =>
  codes.map((code, index) => ({ id: index + 1, description: code, code }));

/** Feature catalogue offered by the mock API. Every feature carries the 4 canonical actions. */
export const MOCK_FEATURE_CATALOG: UserFeature[] = [
  {
    id: 1,
    name: 'User Management',
    code: FeatureCode.Users,
    actions: buildActions(ALL_ACTIONS),
  },
  {
    id: 2,
    name: 'Profile Management',
    code: FeatureCode.Profiles,
    actions: buildActions(ALL_ACTIONS),
  },
  {
    id: 3,
    name: 'Unit Management',
    code: FeatureCode.Units,
    actions: buildActions(ALL_ACTIONS),
  },
  {
    id: 4,
    name: 'Advance Request',
    code: FeatureCode.AdvanceRequest,
    actions: buildActions(ALL_ACTIONS),
  },
  {
    id: 5,
    name: 'Request Message',
    code: FeatureCode.RequestMessage,
    actions: buildActions(ALL_ACTIONS),
  },
  {
    id: 6,
    name: 'Material & Service Association',
    code: FeatureCode.MaterialsServicesUnits,
    actions: buildActions(ALL_ACTIONS),
  },
  {
    id: 7,
    name: 'Processes',
    code: FeatureCode.Processes,
    actions: buildActions(ALL_ACTIONS),
  },
  {
    id: 8,
    name: 'User Association',
    code: FeatureCode.LinkUsersUnit,
    actions: buildActions(ALL_ACTIONS),
  },
];

type FeatureGrant = { featureId: number; actions: string[] };

/** MOCK seed builder: stores every catalog feature with its granted (checked) action state. */
const grantFeatures = (grants: FeatureGrant[]): MockProfileFeature[] =>
  MOCK_FEATURE_CATALOG.map((feature) => {
    const grant = grants.find((item) => item.featureId === feature.id);

    return {
      id: feature.id,
      name: feature.name,
      code: feature.code,
      isActive: grant !== undefined,
      actions: feature.actions.map((action) => ({
        ...action,
        isActive: grant !== undefined && grant.actions.includes(action.code),
      })),
    };
  });

export const MOCK_RAJs: RAJ[] = [
  { id: 1, description: 'RAJ 001' },
  { id: 2, description: 'RAJ 002' },
  { id: 3, description: 'RAJ 003' },
  { id: 4, description: 'RAJ 004' },
  { id: 5, description: 'RAJ 005' },
  { id: 6, description: 'RAJ 006' },
];

export const MOCK_CostCenters: CostCenter[] = [
  { id: 1, description: 'Finance' },
  { id: 2, description: 'HR' },
  { id: 3, description: 'Accounting' },
  { id: 4, description: 'Logistics' },
  { id: 5, description: 'Contracts' },
  { id: 6, description: 'Operations' },
];

export const SEED_MATERIAL_SERVICES: MockMaterialService[] = [
  {
    id: 1,
    description: 'General Office Supplies',
    descriptionGroup: 'Office Supplies',
    descriptionTypeMaterial: 'Material',
    descriptionSupply: 'Stationery',
    descriptionManagement: 'Administration',
    descriptionRule: 'Standard Rule',
    codeSaab: 'SAAB-001',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 1,
    manegementId: 1,
    groupId: 1,
    ruleId: 1,
    typeMaterialId: 1,
    active: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 2,
    description: 'IT Consulting',
    descriptionGroup: 'Services',
    descriptionTypeMaterial: 'Service',
    descriptionSupply: 'Technology',
    descriptionManagement: 'IT',
    descriptionRule: 'Service Rule',
    codeSaab: 'SAAB-002',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 2,
    manegementId: 2,
    groupId: 2,
    ruleId: 2,
    typeMaterialId: 2,
    active: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 3,
    description: 'Printer Toner',
    descriptionGroup: 'Office Supplies',
    descriptionTypeMaterial: 'Material',
    descriptionSupply: 'Stationery',
    descriptionManagement: 'Administration',
    descriptionRule: 'Standard Rule',
    codeSaab: 'SAAB-003',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 1,
    manegementId: 1,
    groupId: 1,
    ruleId: 1,
    typeMaterialId: 1,
    active: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 4,
    description: 'Office Cleaning',
    descriptionGroup: 'Services',
    descriptionTypeMaterial: 'Service',
    descriptionSupply: 'Facilities',
    descriptionManagement: 'Facilities',
    descriptionRule: 'Service Rule',
    codeSaab: 'SAAB-004',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 3,
    manegementId: 3,
    groupId: 3,
    ruleId: 3,
    typeMaterialId: 3,
    active: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 5,
    description: 'Equipment Maintenance',
    descriptionGroup: 'Services',
    descriptionTypeMaterial: 'Service',
    descriptionSupply: 'Maintenance',
    descriptionManagement: 'Facilities',
    descriptionRule: 'Service Rule',
    codeSaab: 'SAAB-005',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 3,
    manegementId: 3,
    groupId: 3,
    ruleId: 3,
    typeMaterialId: 3,
    active: false,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 6,
    description: 'Software Licenses',
    descriptionGroup: 'Office Supplies',
    descriptionTypeMaterial: 'Material',
    descriptionSupply: 'Technology',
    descriptionManagement: 'IT',
    descriptionRule: 'Standard Rule',
    codeSaab: 'SAAB-006',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 2,
    manegementId: 2,
    groupId: 2,
    ruleId: 2,
    typeMaterialId: 2,
    active: true,
    createdAt: '2024-02-15T10:00:00Z',
    updatedAt: '2024-06-10T11:20:00Z',
  },
  {
    id: 7,
    description: 'Security Services',
    descriptionGroup: 'Services',
    descriptionTypeMaterial: 'Service',
    descriptionSupply: 'Facilities',
    descriptionManagement: 'Facilities',
    descriptionRule: 'Service Rule',
    codeSaab: 'SAAB-007',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 3,
    manegementId: 3,
    groupId: 3,
    ruleId: 3,
    typeMaterialId: 3,
    active: true,
    createdAt: '2024-03-01T08:30:00Z',
    updatedAt: '2024-07-05T09:45:00Z',
  },
  {
    id: 8,
    description: 'Furniture',
    descriptionGroup: 'Office Supplies',
    descriptionTypeMaterial: 'Material',
    descriptionSupply: 'Facilities',
    descriptionManagement: 'Administration',
    descriptionRule: 'Standard Rule',
    codeSaab: 'SAAB-008',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 3,
    manegementId: 1,
    groupId: 1,
    ruleId: 1,
    typeMaterialId: 1,
    active: false,
    createdAt: '2024-01-20T09:00:00Z',
    updatedAt: '2024-04-25T10:10:00Z',
  },
  {
    id: 9,
    description: 'Travel Services',
    descriptionGroup: 'Services',
    descriptionTypeMaterial: 'Service',
    descriptionSupply: 'Travel',
    descriptionManagement: 'Operations',
    descriptionRule: 'Service Rule',
    codeSaab: 'SAAB-009',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 4,
    manegementId: 4,
    groupId: 4,
    ruleId: 4,
    typeMaterialId: 3,
    active: true,
    createdAt: '2024-04-05T11:00:00Z',
    updatedAt: '2024-08-12T13:00:00Z',
  },
  {
    id: 10,
    description: 'Marketing Services',
    descriptionGroup: 'Services',
    descriptionTypeMaterial: 'Service',
    descriptionSupply: 'Marketing',
    descriptionManagement: 'Operations',
    descriptionRule: 'Service Rule',
    codeSaab: 'SAAB-010',
    warningGeneral: '',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    supplyId: 5,
    manegementId: 4,
    groupId: 4,
    ruleId: 4,
    typeMaterialId: 3,
    active: true,
    createdAt: '2024-05-01T09:15:00Z',
    updatedAt: '2024-09-01T14:00:00Z',
  },
];

export const SEED_MATERIAL_SERVICE_LINKS: MockMaterialServiceLink[] = [
  {
    id: 1,
    idMaterialServiceLink: 1,
    materialServiceId: 1,
    unitId: 1003072,
    descriptionTypeMaterial: 'Material',
    descriptionGroup: 'Office Material',
    description: 'Office Material',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    active: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 2,
    idMaterialServiceLink: 2,
    materialServiceId: 2,
    unitId: 1003072,
    descriptionTypeMaterial: 'Service',
    descriptionGroup: 'Services',
    description: 'IT Consulting',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    active: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 3,
    idMaterialServiceLink: 3,
    materialServiceId: 3,
    unitId: 1000000,
    descriptionTypeMaterial: 'Material',
    descriptionGroup: 'Office Material',
    description: 'Printer Toner',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    active: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
];

const transformAlertTypeToMockMaterialServiceWarning = (
  item: AlertType,
  index: number,
): MockMaterialServiceWarning => ({
  id: item.id,
  idMaterialService: item.idMaterialService,
  alertTypeDescription: item.alertTypeDescription,
  active: true,
  alerts: item.alerts,
});

export const SEED_MATERIAL_SERVICE_WARNINGS: AlertType[] = [
  {
    id: 1,
    idMaterialService: 1,
    alertTypeDescription: 'Unit',
    alerts: ['Attention: there is no more paper', 'Another warning!'],
  },
  /* {
    id: 2,
    idMaterialService: 2,
    alertTypeDescription: 'General',
    alerts: ['Consulting expire date: 10 working days'],
  }, */
];

export let MOCK_MATERIAL_SERVICE_WARNINGS: MockMaterialServiceWarning[] =
  SEED_MATERIAL_SERVICE_WARNINGS.map((item, index) =>
    transformAlertTypeToMockMaterialServiceWarning(item, index),
  );

export const SEED_PROCESSES: MockProcess[] = [
  {
    id: 1,
    unitId: 1003072,
    processNumber: 'PR-2025/000123',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    valueBudget: 50000,
    defalcation: false,
    changeOwnership: false,
    twoOpened: false,
    reasonDefalcation: null,
    statusProcessId: 1,
    descriptionStatusProcess: 'In progress',
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 2,
    unitId: 1003072,
    processNumber: 'PR-2025/000456',
    startDate: '2025-03-01',
    endDate: '2025-06-30',
    valueBudget: 75000,
    defalcation: true,
    changeOwnership: true,
    twoOpened: false,
    reasonDefalcation: 'Approval Delay',
    statusProcessId: 3,
    descriptionStatusProcess: 'Concluded',
    createdAt: '2024-02-15T10:00:00Z',
    updatedAt: '2024-06-15T11:20:00Z',
  },
  {
    id: 3,
    unitId: 1000000,
    processNumber: 'PR-2025/000789',
    startDate: '2025-06-01',
    endDate: null,
    valueBudget: 30000,
    defalcation: false,
    changeOwnership: false,
    twoOpened: true,
    reasonDefalcation: null,
    statusProcessId: 2,
    descriptionStatusProcess: 'Pending',
    createdAt: '2024-03-01T08:30:00Z',
    updatedAt: '2024-06-01T09:10:00Z',
  },
];

export const SEED_PROCESS_STATUSES: MockProcessStatus[] = [
  {
    id: 1,
    description: 'In Progress',
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-10T09:00:00Z',
  },
  {
    id: 2,
    description: 'Pending',
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-10T09:00:00Z',
  },
  {
    id: 3,
    description: 'Concluded',
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-10T09:00:00Z',
  },
  {
    id: 4,
    description: 'Canceled',
    isActive: false,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-10T09:00:00Z',
  },
  {
    id: 5,
    description: 'Waiting Approval',
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-10T09:00:00Z',
  },
  {
    id: 6,
    description: 'In Review',
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-01-10T09:00:00Z',
  },
];
export const SEED_UNITS: MockUnit[] = [
  {
    id: 1003072,
    code: 'U-001',
    sofUnitDescription: 'Procurement Demo Unit',
    regionOfficeId: 2,
    regionOfficeName: '02nd Regional Office',
    isActive: true,
    rajId: 1,
    rajDescription: 'RAJ 001',
    costCenters: [{ id: 1, description: 'Finance' }],
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-30T14:30:00Z',
  },
  {
    id: 1000000,
    code: 'U-002',
    sofUnitDescription: 'Headquarters Unit',
    regionOfficeId: 1,
    regionOfficeName: 'Headquarters',
    isActive: true,
    rajId: 2,
    rajDescription: 'RAJ 002',
    costCenters: [{ id: 2, description: 'HR' }],
    createdAt: '2024-01-15T08:15:00Z',
    updatedAt: '2024-04-18T11:05:00Z',
  },
  {
    id: 1001045,
    code: 'U-003',
    sofUnitDescription: 'Accounting Support Unit',
    regionOfficeId: 2,
    regionOfficeName: '02nd Regional Office',
    isActive: true,
    rajId: 3,
    rajDescription: 'RAJ 003',
    costCenters: [{ id: 3, description: 'Accounting' }],
    createdAt: '2024-02-12T10:40:00Z',
    updatedAt: '2024-03-30T16:20:00Z',
  },
  {
    id: 1002110,
    code: 'U-004',
    sofUnitDescription: 'Logistics Unit',
    regionOfficeId: 3,
    regionOfficeName: '03rd Regional Office',
    isActive: true,
    rajId: 4,
    rajDescription: 'RAJ 004',
    costCenters: [{ id: 4, description: 'Logistics' }],
    createdAt: '2024-02-20T07:30:00Z',
    updatedAt: '2024-06-01T09:10:00Z',
  },
  {
    id: 1004500,
    code: 'U-005',
    sofUnitDescription: 'Contracts Unit',
    regionOfficeId: 4,
    regionOfficeName: '04th Regional Office',
    isActive: true,
    rajId: 5,
    rajDescription: 'RAJ 005',
    costCenters: [{ id: 5, description: 'Contracts' }],
    createdAt: '2024-03-05T07:50:00Z',
    updatedAt: '2024-06-15T15:45:00Z',
  },
  {
    id: 1005800,
    code: 'U-006',
    sofUnitDescription: 'Legacy Unit (inactive)',
    regionOfficeId: 5,
    regionOfficeName: '05th Regional Office',
    isActive: false,
    rajId: 6,
    rajDescription: 'RAJ 006',
    costCenters: [{ id: 6, description: 'Extraordinary' }],
    createdAt: '2024-03-10T10:00:00Z',
    updatedAt: '2024-04-22T13:25:00Z',
  },
];

/** Mutable in-memory collection used by the mock API handlers, persisted in localStorage. */
export let MOCK_UNITS: MockUnit[] = loadPersisted('units_v1', SEED_UNITS).map(
  (unit) => ({
    ...unit,
    costCenters: (unit.costCenters ?? []).map((cc: any) => ({
      id: cc.id,
      description: cc.description ?? cc.name,
    })),
  }),
);

const SEED_PROFILES: MockProfile[] = [
  {
    id: 1,
    name: 'Super Administrator',
    description: 'Full access to every feature of the system',
    accessDeniedEmail: 'support@procurementflow.demo',
    allowEditing: false,
    features: grantFeatures([
      { featureId: 1, actions: ALL_ACTIONS },
      { featureId: 2, actions: ALL_ACTIONS },
      { featureId: 3, actions: ALL_ACTIONS },
      { featureId: 4, actions: ALL_ACTIONS },
      { featureId: 5, actions: ALL_ACTIONS },
      { featureId: 6, actions: ALL_ACTIONS },
      { featureId: 8, actions: ALL_ACTIONS },
    ]),
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2024-05-02T14:30:00Z',
  },
  {
    id: 2,
    name: 'Procurement Manager',
    description: 'Manages users and reviews advance requests',
    accessDeniedEmail: 'support@procurementflow.demo',
    allowEditing: true,
    features: grantFeatures([
      { featureId: 1, actions: ALL_ACTIONS },
      { featureId: 3, actions: EDIT_ACTIONS },
    ]),
    createdAt: '2024-02-01T08:15:00Z',
    updatedAt: '2024-04-18T11:05:00Z',
  },
  {
    id: 3,
    name: 'Procurement Analyst',
    description: 'Creates and follows up procurement requests',
    accessDeniedEmail: 'support@procurementflow.demo',
    allowEditing: true,
    features: grantFeatures([{ featureId: 3, actions: EDIT_ACTIONS }]),
    createdAt: '2024-02-12T10:40:00Z',
    updatedAt: '2024-03-30T16:20:00Z',
  },
  {
    id: 4,
    name: 'Accountant',
    description: 'Reviews monthly requests of the assigned units',
    accessDeniedEmail: 'support@procurementflow.demo',
    allowEditing: true,
    features: grantFeatures([
      { featureId: 1, actions: ALL_ACTIONS },
      { featureId: 2, actions: ALL_ACTIONS },
    ]),
    createdAt: '2024-03-05T07:50:00Z',
    updatedAt: '2024-06-01T09:10:00Z',
  },
  {
    id: 5,
    name: 'Read-only Viewer',
    description: 'Reads dashboards without editing permission',
    accessDeniedEmail: 'support@procurementflow.demo',
    allowEditing: true,
    features: grantFeatures([{ featureId: 1, actions: [ActionCode.View] }]),
    createdAt: '2024-04-22T13:25:00Z',
    updatedAt: '2024-06-15T15:45:00Z',
  },
];

export let MOCK_PROFILES: MockProfile[] = loadPersisted(
  'profiles_v1',
  SEED_PROFILES,
);

const profileSummary = (profile: MockProfile) => ({
  id: profile.id,
  name: profile.name,
});

const authUsers: MockUser[] = MOCK_ACCOUNTS.map((account, index) => ({
  id: account.user.id,
  name: account.user.name,
  email: account.user.email,
  employeeNumber: account.user.employeeNumber ?? String(334444 + index),
  jobTitle:
    account.label === 'Administrator'
      ? 'System Administrator'
      : 'Business Analyst',
  phone: `(11) 4000-000${index + 1}`,
  isActive: true,
  unitId: account.user.unitId ?? 1003072,
  unitName: account.user.unitName ?? 'Procurement Demo Unit',
  profiles: [profileSummary(MOCK_PROFILES[index === 0 ? 0 : 4])],
  createdAt: '2024-01-15T08:00:00Z',
  updatedAt: '2024-06-20T12:00:00Z',
}));

const FIRST_NAMES = [
  'Olivia',
  'Liam',
  'Emma',
  'Noah',
  'Ava',
  'Ethan',
  'Sophia',
  'Mason',
  'Isabella',
  'Lucas',
  'Mia',
  'Henry',
  'Charlotte',
  'Diego',
  'Gabriela',
  'Rafael',
  'Helena',
  'Otto',
  'Beatriz',
  'Marco',
];
const LAST_NAMES = [
  'Bennett',
  'Carter',
  'Foster',
  'Hughes',
  'Rivera',
  'Santos',
  'Walsh',
  'Zimmerman',
  'Costa',
  'Doyle',
  'Martins',
  'Price',
  'Tavares',
  'Vieira',
  'Nunes',
];
const JOB_TITLES = [
  'Procurement Analyst',
  'Buyer',
  'Contract Analyst',
  'Accountant',
  'Administrative Assistant',
  'Category Manager',
];

const generatedUsers: MockUser[] = FIRST_NAMES.map((firstName, index) => {
  const lastName = LAST_NAMES[index % LAST_NAMES.length];
  const unit = MOCK_UNITS[index % (MOCK_UNITS.length - 1)];
  const profile = MOCK_PROFILES[(index % 4) + 1];
  const day = String((index % 27) + 1).padStart(2, '0');

  return {
    id: index + 100,
    name: `${firstName} ${lastName}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@procurementflow.demo`,
    employeeNumber: String(400000 + index * 7),
    jobTitle: JOB_TITLES[index % JOB_TITLES.length],
    phone: `(1${index % 9}) 9${String(1000 + index).padStart(4, '0')}-00${index % 10}`,
    isActive: index % 7 !== 3,
    unitId: unit.id,
    unitName: unit.sofUnitDescription,
    profiles: [profileSummary(profile)],
    createdAt: `2024-0${(index % 6) + 1}-${day}T09:00:00Z`,
    updatedAt: `2024-07-${day}T10:30:00Z`,
  };
});

/** Mutable in-memory collection used by the mock API handlers. */
const SEED_USERS: MockUser[] = [...authUsers, ...generatedUsers];

const unitIds = [...new Set(SEED_USERS.map((u) => u.unitId))];
unitIds.forEach((unitId) => {
  const firstUser = SEED_USERS.find((u) => u.unitId === unitId);
  if (firstUser) {
    firstUser.userOwnerUnit = true;
  }
});

export let MOCK_USERS: MockUser[] = loadPersisted('users_v1', SEED_USERS);

const SEED_EVENTS: MockEntityEvent[] = [
  {
    id: 1,
    entityName: 'User',
    entityId: 1,
    action: 'Record created',
    userName: 'System Seed',
    date: '2024-01-15T08:00:00Z',
  },
  {
    id: 2,
    entityName: 'User',
    entityId: 1,
    action: 'Profile assigned: Super Administrator',
    userName: 'Alice Administrator',
    date: '2024-02-03T10:12:00Z',
  },
  {
    id: 3,
    entityName: 'User',
    entityId: 1,
    action: 'Record updated',
    userName: 'Alice Administrator',
    date: '2024-06-20T12:00:00Z',
  },
];
export let MOCK_EVENTS: MockEntityEvent[] = loadPersisted(
  'events_v1',
  SEED_EVENTS,
);

/** Mutable in-memory collections used by the mock API handlers. */
export let MOCK_PROCESSES: MockProcess[] = loadPersisted(
  'processes_v1',
  SEED_PROCESSES,
);
export let MOCK_PROCESS_STATUSES: MockProcessStatus[] = loadPersisted(
  'process_statuses_v1',
  SEED_PROCESS_STATUSES,
);
export function nextMockId(collection: { id: number }[]): number {
  return collection.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

/** Mutable in-memory collections used by the mock API handlers. */
export let MOCK_MATERIAL_SERVICES: MockMaterialService[] = loadPersisted(
  'materials_services_v1',
  SEED_MATERIAL_SERVICES,
);
export let MOCK_MATERIAL_SERVICE_LINKS: MockMaterialServiceLink[] =
  loadPersisted('material_service_links_v1', SEED_MATERIAL_SERVICE_LINKS);
