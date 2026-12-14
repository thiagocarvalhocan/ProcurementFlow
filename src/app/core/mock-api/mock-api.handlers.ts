import { HttpParams, HttpResponse } from '@angular/common/http';
import {
  MOCK_EVENTS,
  MOCK_FEATURE_CATALOG,
  MOCK_MATERIAL_SERVICE_LINKS,
  MOCK_MATERIAL_SERVICES,
  MOCK_MATERIAL_SERVICE_WARNINGS,
  MOCK_PROFILES,
  MOCK_UNITS,
  MOCK_USERS,
  nextMockId,
  MOCK_RAJs,
  MOCK_CostCenters,
  MOCK_PROCESS_STATUSES,
  MOCK_PROCESSES,
} from './mock-api-database';
import {
  MockEntityEvent,
  MockMaterialService,
  MockMaterialServiceLink,
  MockMaterialServiceWarning,
  MockProcess,
  MockProfile,
  MockProfileSummary,
  MockRequestContext,
  MockUser,
} from './mock-api.models';
import {
  MockRow,
  created,
  failure,
  ok,
  paginate,
  pick,
  serializeEvent,
  serializeFeatureForForm,
  serializeMaterialService,
  serializeMaterialServiceLink,
  serializeMaterialServiceWarning,
  serializeProcess,
  serializeProcessStatus,
  serializeProfile,
  serializeProfileFeatures,
  serializeUnit,
  serializeUser,
  toNumber,
} from './mock-api.serializers';

import { CostCenter as SerializeCostCenter } from '../../models/CostCenter';
import { RAJ } from '../../models/RAJ';
import { ActionCode } from '../auth/feature-codes';

const STORAGE_PREFIX = 'procurementflow_mock_';

const nowIso = (): string => new Date().toISOString();

function loadPersisted<T>(name: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + name);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as unknown as T;
    return fallback;
  } catch {
    return fallback;
  }
}

function persist(name: string, value: unknown): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_PREFIX + name, JSON.stringify(value));
  } catch {}
}

const normalize = (value: string | undefined): string =>
  (value ?? '').toLowerCase();

/**
 * Removes the origin and the `/api` prefix and returns only the resource
 * path (`/api/user/10` becomes `/user/10`).
 */
export function extractMockPath(url: string): string {
  const withoutOrigin = url.replace(/^https?:\/\/[^/]+/i, '');
  const withoutQuery = withoutOrigin.split('?')[0];
  const match = /^\/?api(\/.*)?$/i.exec(withoutQuery);

  if (match) {
    return match[1] ?? '';
  }

  // Legacy base URLs were built without the separating slash
  // (`/api` + `page-access/leave`); they still have to be answered locally.
  const merged = /^\/api([^/?]+)/i.exec(withoutQuery);

  return merged ? merged[1] : '';
}

export function isMockApiUrl(url: string): boolean {
  const withoutOrigin = url.replace(/^https?:\/\/[^/]+/i, '');

  return /^\/?api/i.test(withoutOrigin.split('?')[0]);
}

export function buildMockRequestContext(request: {
  method: string;
  url: string;
  params?: HttpParams;
  body?: unknown;
}): MockRequestContext {
  const queryIndex = request.url.indexOf('?');
  const search = queryIndex >= 0 ? request.url.slice(queryIndex + 1) : '';
  const params: Record<string, string> = {};

  new URLSearchParams(search).forEach((value, key) => {
    params[key] = value;
  });

  // Angular's functional interceptor does NOT serialize HttpParams into req.url.
  // Read them from request.params (HttpParams) so sortBy/sortDirection etc. are available.
  const httpParams = request.params;
  if (httpParams) {
    httpParams.keys().forEach((key) => {
      const value = httpParams.get(key);
      if (value !== null) {
        params[key] = value;
      }
    });
  }
  return {
    method: request.method.toLowerCase(),
    path: extractMockPath(request.url),
    params,
    body: request.body ?? null,
  };
}

export function handleMockApiRequest(
  context: MockRequestContext,
): HttpResponse<unknown> {
  const segments = context.path.split('/').filter(Boolean);
  const resource = normalize(segments[0]);

  switch (resource) {
    case 'user':
    case 'users':
      return handleUsers(context, segments);
    case 'profile':
    case 'profiles':
      return handleProfiles(context, segments);
    case 'unit':
    case 'units':
      return handleUnits(context, segments);
    case 'raj':
    case 'rajs':
      return handleRajs(context, segments);
    case 'costcenter':
    case 'cost-centers':
    case 'costcenters':
      return handleCostCenters(context, segments);
    case 'featureaction':
    case 'feature-action':
    case 'feature-actions':
    case 'features':
      return handleFeatureCatalog(context, segments);
    case 'entityevent':
    case 'entity-event':
    case 'event':
    case 'events':
      return handleEvents(context, segments);
    case 'advance-request':
    case 'advancerequest':
      return handleAdvanceRequests(context, segments);
    case 'advance-request-message':
    case 'advancerequestmessage':
      return handleAdvanceRequestMessages(context, segments);
    case 'expensetype':
      return handleExpenseTypes(context, segments);
    case 'month':
      return handleMonths(context, segments);
    case 'materialservice':
    case 'materialservices':
      return handleMaterialServices(context, segments);
    case 'materialservicelink':
    case 'materialservice-link':
    case 'materialservicelinks':
      return handleMaterialServiceLinks(context, segments);
    case 'materialservicewarning':
    case 'materialservice-warning':
    case 'materialservicewarnings':
      return handleMaterialServiceWarnings(context, segments);
    case 'process':
    case 'processes':
      return handleProcesses(context, segments);
    case 'statusprocess':
    case 'status-process':
    case 'statusprocesses':
      return handleProcessStatuses(context, segments);
    default:
      return handleFallback(context, segments);
  }
}

function handleUsers(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const action = normalize(segments[1]);

  if (context.method === 'get') {
    if (action === 'paginated' || action === 'paged') {
      return ok(paginate(MOCK_USERS.map(serializeUser), context));
    }

    if (action === 'accountant' || action === 'accountants') {
      return ok(
        MOCK_USERS.filter((user) => user.isActive)
          .slice(0, 6)
          .map(serializeUser),
      );
    }

    if (action === 'export-excel' || action === 'export') {
      return excelResponse();
    }

    if (action === 'authenticated') {
      const current =
        MOCK_USERS.find((user) => user.id === context.currentUser?.id) ??
        MOCK_USERS[0];

      return ok(serializeUser(current));
    }

    if (
      action === 'directory-users' ||
      action === 'ad-users' ||
      action === 'by-name'
    ) {
      return ok(searchDirectory(segments[2]));
    }

    const found = MOCK_USERS.find((user) => user.id === toNumber(segments[1]));

    return found
      ? ok(serializeUser(found))
      : failure(404, `User ${segments[1]} was not found`);
  }

  if (context.method === 'post') {
    return created(serializeUser(createUser(context.body)));
  }

  if (context.method === 'put') {
    const updated = updateUser(
      toNumber(segments[1]) ?? toNumber(pick(context.body, ['id'])),
      context.body,
    );

    return updated
      ? ok(serializeUser(updated))
      : failure(404, `User ${segments[1]} was not found`);
  }

  if (context.method === 'patch' || context.method === 'delete') {
    const target = MOCK_USERS.find((user) => user.id === toNumber(segments[1]));

    if (!target) {
      return failure(404, `User ${segments[1]} was not found`);
    }

    const subAction = normalize(segments[2]);
    const enable = subAction === 'activate' || subAction === 'enable';

    target.isActive =
      context.method === 'delete'
        ? false
        : subAction === 'deactivate' || subAction === 'disable'
          ? false
          : enable;
    target.updatedAt = nowIso();
    registerEvent(
      'User',
      target.id,
      target.isActive ? 'Record enabled' : 'Record disabled',
    );
    persist('users_v1', MOCK_USERS);

    return ok(serializeUser(target));
  }

  return failure(
    405,
    `${context.method.toUpperCase()} is not supported for users`,
  );
}

function searchDirectory(term: string | undefined): MockRow[] {
  const needle = normalize(term);

  if (!needle) return [];

  return MOCK_USERS.filter((user) =>
    [user.name, user.email, user.employeeNumber]
      .join(' ')
      .toLowerCase()
      .includes(needle),
  )
    .slice(0, 10)
    .map(serializeUser);
}

function excelResponse(): HttpResponse<unknown> {
  const header = 'Employee ID,Name,Job title,E-mail,Unit,Status';
  const rows = MOCK_USERS.map(
    (user) =>
      `${user.employeeNumber},${user.name},${user.jobTitle},${user.email},${user.unitName},${user.isActive ? 'Active' : 'Inactive'}`,
  );

  return new HttpResponse({
    status: 200,
    body: new Blob([[header, ...rows].join('\n')], { type: 'text/csv' }),
  });
}

function toProfileSummaries(source: unknown): MockProfileSummary[] {
  if (!Array.isArray(source)) return [];

  const summaries: MockProfileSummary[] = [];

  for (const item of source) {
    const id = toNumber(pick(item, ['id'])) ?? toNumber(item);

    if (id === undefined) continue;

    let known = MOCK_PROFILES.find((profile) => profile.id === id);

    if (!known) {
      known = {
        id,
        name: String(
          pick(item, ['description', 'name', 'text']) ?? `Profile ${id}`,
        ),
        description: String(pick(item, ['description', 'text']) ?? ''),
        accessDeniedEmail: 'support@procurementflow.demo',
        allowEditing: true,
        features: [
          {
            id: 1,
            name: 'User Management',
            code: 'Users',
            actions: [
              {
                id: 1,
                description: ActionCode.View,
                code: ActionCode.View,
                isActive: true,
              },
            ],
          },
        ],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      } as MockProfile;
      MOCK_PROFILES.push(known);
      persist('profiles_v1', MOCK_PROFILES);
    }

    summaries.push({
      id: known!.id,
      name: String(pick(item, ['description', 'name', 'text']) ?? known!.name),
    });
  }

  return summaries;
}

function createUser(body: unknown): MockUser {
  const unitId = toNumber(pick(body, ['unitId'])) ?? MOCK_UNITS[0].id;
  const unit = MOCK_UNITS.find((item) => item.id === unitId);
  const active = pick(body, ['isActive']);

  const user: MockUser = {
    id: nextMockId(MOCK_USERS),
    name: String(pick(body, ['name']) ?? 'New team member'),
    email: String(pick(body, ['email']) ?? ''),
    employeeNumber: String(
      pick(body, ['employeeNumber']) ?? nextMockId(MOCK_USERS) + 399999,
    ),
    jobTitle: String(pick(body, ['jobTitle']) ?? 'Procurement Analyst'),
    phone: String(pick(body, ['phone']) ?? ''),
    isActive: active === undefined ? true : Boolean(active),
    unitId,
    unitName: unit?.sofUnitDescription ?? 'Procurement Demo Unit',
    profiles: toProfileSummaries(pick(body, ['profiles'])),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  MOCK_USERS.push(user);
  registerEvent('User', user.id, 'Record created');
  persist('users_v1', MOCK_USERS);

  return user;
}

function updateUser(
  id: number | undefined,
  body: unknown,
): MockUser | undefined {
  const target = MOCK_USERS.find((user) => user.id === id);

  if (!target) return undefined;

  const unitId = toNumber(pick(body, ['unitId']));
  const unit = unitId
    ? MOCK_UNITS.find((item) => item.id === unitId)
    : undefined;
  const active = pick(body, ['isActive']);

  target.name = String(pick(body, ['name']) ?? target.name);
  target.email = String(pick(body, ['email']) ?? target.email);
  target.employeeNumber = String(pick(body, ['employeeNumber']) ?? target.employeeNumber);
  target.jobTitle = String(pick(body, ['jobTitle']) ?? target.jobTitle);
  target.phone = String(pick(body, ['phone']) ?? target.phone);
  target.isActive = active === undefined ? target.isActive : Boolean(active);

  if (unit) {
    target.unitId = unit.id;
    target.unitName = unit.sofUnitDescription;
  }

  const profiles = toProfileSummaries(pick(body, ['profiles']));

  if (profiles.length > 0) {
    target.profiles = profiles;
  }

  target.updatedAt = nowIso();
  registerEvent('User', target.id, 'Record updated');
  persist('users_v1', MOCK_USERS);

  return target;
}

function registerEvent(
  entityName: string,
  entityId: number,
  action: string,
): MockEntityEvent {
  const event: MockEntityEvent = {
    id: nextMockId(MOCK_EVENTS),
    entityName,
    entityId,
    action,
    userName: 'Mock API',
    date: nowIso(),
  };

  MOCK_EVENTS.push(event);

  persist('events_v1', MOCK_EVENTS);

  return event;
}

function handleProfiles(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const action = normalize(segments[1]);

  if (context.method === 'get') {
    if (action === 'paginated' || action === 'paged') {
      return ok(paginate(MOCK_PROFILES.map(serializeProfile), context));
    }

    if (!action) {
      // Count how many users have each profile
      const userProfileCounts: Record<number, number> = {};
      MOCK_USERS.forEach((user) => {
        (user.profiles ?? []).forEach((p) => {
          userProfileCounts[p.id] = (userProfileCounts[p.id] ?? 0) + 1;
        });
      });

      return ok(
        MOCK_PROFILES.map((profile) => ({
          id: profile.id,
          name: profile.name,
          description: profile.description,
          text: profile.description,
          userCount: userProfileCounts[profile.id] ?? 0,
        })),
      );
    }

    const found = MOCK_PROFILES.find(
      (profile) => profile.id === toNumber(segments[1]),
    );

    return found
      ? ok(serializeProfile(found))
      : failure(404, `Profile ${segments[1]} was not found`);
  }

  if (context.method === 'post' || context.method === 'put') {
    const id =
      context.method === 'put'
        ? (toNumber(segments[1]) ?? toNumber(pick(context.body, ['id'])))
        : undefined;
    const existing = MOCK_PROFILES.find((profile) => profile.id === id);
    const features = mapPayloadFeatures(context.body);
    const name = String(
      pick(context.body, ['profileName', 'name', 'description']) ??
        'New profile',
    );
    const description = String(
      pick(context.body, ['profileText', 'text', 'description']) ?? '',
    );
    const accessDeniedEmail = String(
      pick(context.body, ['accessDeniedEmail']) ??
        'support@procurementflow.demo',
    );

    if (existing) {
      existing.name = name;
      existing.description = description;
      existing.accessDeniedEmail = accessDeniedEmail;
      existing.features = features;
      existing.updatedAt = nowIso();
      registerEvent('Profile', existing.id, 'Record updated');
      persist('profiles_v1', MOCK_PROFILES);

      return ok(serializeProfile(existing));
    }

    const profile: MockProfile = {
      id: nextMockId(MOCK_PROFILES),
      name,
      description,
      accessDeniedEmail,
      allowEditing: true,
      features,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };

    MOCK_PROFILES.push(profile);
    registerEvent('Profile', profile.id, 'Record created');
    persist('profiles_v1', MOCK_PROFILES);

    return context.method === 'post'
      ? created(serializeProfile(profile))
      : ok(serializeProfile(profile));
  }

  return failure(
    405,
    `${context.method.toUpperCase()} is not supported for profiles`,
  );
}

function mapPayloadFeatures(body: unknown): MockProfile['features'] {
  const items = pick(body, ['features']);
  const hasPayloadFeatures = Array.isArray(items) && items.length > 0;
  const grantedActionIds = new Map<number, Set<number>>();

  if (hasPayloadFeatures) {
    for (const item of items) {
      const featureId = toNumber(pick(item, ['featureId', 'id']));

      if (!featureId) continue;

      const requestedActions = pick(item, ['actions']);
      const actionIds = new Set<number>();

      if (Array.isArray(requestedActions)) {
        for (const requestedAction of requestedActions) {
          const numericId = toNumber(requestedAction);

          if (numericId !== undefined) {
            actionIds.add(numericId);
            continue;
          }

          const requestedCode = normalize(
            String(pick(requestedAction, ['code']) ?? ''),
          );
          const catalogFeature = MOCK_FEATURE_CATALOG.find(
            (feature) => feature.id === featureId,
          );
          const catalogAction = catalogFeature?.actions.find(
            (action) => normalize(action.code) === requestedCode,
          );

          if (catalogAction) actionIds.add(catalogAction.id);
        }
      }

      grantedActionIds.set(featureId, actionIds);
    }
  }

  return MOCK_FEATURE_CATALOG.map((feature) => {
    const featureGranted =
      !hasPayloadFeatures || grantedActionIds.has(feature.id);
    const granted = grantedActionIds.get(feature.id);
    const grantEveryAction = granted === undefined || granted.size === 0;

    return {
      id: feature.id,
      name: feature.name,
      code: feature.code,
      isActive: featureGranted,
      actions: feature.actions.map((action) => ({
        ...action,
        isActive:
          featureGranted &&
          (grantEveryAction || granted?.has(action.id) === true),
      })),
    };
  });
}

function handleFeatureCatalog(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  if (context.method !== 'get') {
    return failure(
      405,
      `${context.method.toUpperCase()} is not supported for the feature catalogue`,
    );
  }

  const catalogue = segments[1] ?? '';
  const pseudoProfile = {
    features: MOCK_FEATURE_CATALOG,
  } as unknown as MockProfile;

  if (catalogue === 'form-new-profile' || normalize(catalogue) === 'form') {
    return ok(serializeFeatureForForm(serializeProfileFeatures(pseudoProfile)));
  }

  return ok(serializeProfileFeatures(pseudoProfile));
}

function handleUnits(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;
  const unitIndex = segments[1] ? toNumber(segments[1]) : undefined;

  // GET /api/Unit/paged -> paged list
  if (
    method === 'get' &&
    segments.length === 2 &&
    normalize(segments[1]) === 'paged'
  ) {
    const paginated = paginate(MOCK_UNITS.map(serializeUnit), context);
    return ok(paginated);
  }

  // GET /api/Unit -> list
  if (method === 'get' && segments.length <= 1) {
    const direction =
      context.params['sortDirection'] ?? context.params['direction'];
    const descending =
      direction !== undefined &&
      (direction === '-1' || normalize(direction).startsWith('desc'));

    const units = [...MOCK_UNITS].sort((left, right) =>
      descending
        ? right.sofUnitDescription.localeCompare(left.sofUnitDescription)
        : left.sofUnitDescription.localeCompare(right.sofUnitDescription),
    );

    return ok(units.map(serializeUnit));
  }

  // GET /api/Unit/{id} -> by ID
  if (method === 'get' && segments.length === 2 && unitIndex !== undefined) {
    const found = MOCK_UNITS.find((unit) => unit.id === unitIndex);

    if (!found) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    return ok(serializeUnit(found));
  }

  // GET /api/Unit/{id}/users -> unit users
  if (
    method === 'get' &&
    segments.length === 3 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'users'
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const unitUsers = MOCK_USERS.filter(
      (user) => user.unitId === unitIndex,
    ).map((user) => ({
      id: user.id,
      name: user.name,
      employeeNumber: user.employeeNumber,
      userOwnerUnit: user.userOwnerUnit === true,
      descriptionProfile: user.profiles?.[0]?.name ?? '',
      status: user.isActive,
    }));

    return ok(unitUsers);
  }

  // GET /api/Unit/{id}/users/paged -> paged unit users
  if (
    method === 'get' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'users' &&
    normalize(segments[3]) === 'paged'
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const unitUsers = MOCK_USERS.filter(
      (user) => user.unitId === unitIndex,
    ).map((user) => ({
      id: user.id,
      name: user.name,
      employeeNumber: user.employeeNumber,
      userOwnerUnit: user.userOwnerUnit === true,
      descriptionProfile: user.profiles?.[0]?.name ?? '',
      status: user.isActive,
    }));

    const paginated = paginate(unitUsers, context);
    return ok(paginated);
  }
  // GET /api/Unit/{id}/history-ownership/paged -> unit history
  if (
    method === 'get' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'history-ownership' &&
    normalize(segments[3]) === 'paged'
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const historyEvents = MOCK_EVENTS.filter(
      (e) => e.entityName === 'User' && e.entityId !== undefined
    );

    const history = historyEvents.map((event, index) => {
      const user = MOCK_USERS.find((u) => u.id === event.entityId);
      const date = new Date(event.date);
      return {
        idOwnership: event.id,
        unitId: unitIndex,
        unitName: unit.sofUnitDescription,
        ownerName: event.userName ?? 'System',
        ownerEmployeeId: user?.employeeNumber ?? null,
        ownerRegistration: user?.employeeNumber ?? null,
        action: event.action,
        dateHourAction: date.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        occurrence: event.action,
        monthReference: date.toLocaleString('pt-BR', {
          month: 'long',
          year: 'numeric',
        }),
      };
    });

    const paginated = paginate(history, context);
    return ok(paginated);
  }

  // GET /api/Unit/{id}/centers-cost/paged -> centers cost
  if (
    method === 'get' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'centers-cost' &&
    normalize(segments[3]) === 'paged'
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const costCenters = unit.costCenters ?? [];

    const paginated = paginate(costCenters, context);
    return ok(paginated);
  }

  // POST /api/Unit -> save
  if (method === 'post' && segments.length === 1) {
    const payload = context.body as any;
    const nextId = nextMockId(MOCK_UNITS);
    const newUnit = {
      id: payload?.id ?? nextId,
      code: payload?.code ?? 'U-' + String(nextId).padStart(3, '0'),
      name: payload?.name ?? 'New Unit',
      regionOfficeId: payload?.regionOfficeId ?? 2,
      regionOfficeName: payload?.regionOfficeName ?? '02nd Regional Office',
      isActive: payload?.isActive ?? true,
      rajId: payload?.rajId ?? 1,
      rajDescription: payload?.rajDescription ?? 'RAJ 001',
      sofUnitDescription: payload?.sofUnitDescription ?? '',
      costCenters: payload?.costCenters ?? [],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };

    MOCK_UNITS.push(newUnit);
    persist('units_v1', MOCK_UNITS);
    return created(serializeUnit(newUnit));
  }

  // PUT /api/Unit/{id} -> update
  if (method === 'put' && segments.length === 2 && unitIndex !== undefined) {
    const target = MOCK_UNITS.find((unit) => unit.id === unitIndex);

    if (!target) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const payload = context.body as any;
    Object.assign(target, payload, { id: unitIndex, updatedAt: nowIso() });
    persist('units_v1', MOCK_UNITS);
    return ok({ ...target });
  }

  // PATCH /api/Unit/{id}/link-center-cost/{centerCost}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'link-center-cost' &&
    segments[3] !== undefined
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const centerCostToLink = toNumber(segments[3]);
    const costCenters = unit.costCenters ?? [];

    if (costCenters.some((cc) => cc.id === centerCostToLink)) {
      return ok({ unitId: unit.id, linked: true });
    }

    const centerCost = MOCK_CostCenters.find(
      (cc) => cc.id === centerCostToLink,
    );

    if (!centerCost) {
      return failure(404, 'CostCenter ' + centerCostToLink + ' was not found');
    }

    costCenters.push({
      id: centerCost.id,
      description: centerCost.description,
    });
    unit.costCenters = costCenters;
    unit.updatedAt = nowIso();
    persist('units_v1', MOCK_UNITS);

    return ok({ unitId: unit.id, linked: true });
  }

  // PATCH /api/Unit/{id}/unlink-center-cost/{centerCost}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'unlink-center-cost' &&
    segments[3] !== undefined
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const centerCostToUnlink = toNumber(segments[3]);
    unit.costCenters = (unit.costCenters ?? []).filter(
      (cc) => cc.id !== centerCostToUnlink,
    );
    persist('units_v1', MOCK_UNITS);

    return ok({ unitId: unit.id, unlinked: true });
  }

  // PATCH /api/Unit/{id}/change-owner
  if (
    method === 'patch' &&
    segments.length === 3 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'change-owner'
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const payload = context.body as { idUserOwner?: number };
    const newOwnerId = payload?.idUserOwner;

    const previousOwner = MOCK_USERS.find(
      (u) => u.unitId === unitIndex && u.userOwnerUnit === true
    );
    if (previousOwner) {
      previousOwner.userOwnerUnit = false;
      previousOwner.updatedAt = nowIso();
    }

    if (newOwnerId !== undefined && newOwnerId !== null) {
      const newOwner = MOCK_USERS.find(
        (u) => u.id === newOwnerId && u.unitId === unitIndex
      );
      if (newOwner) {
        newOwner.userOwnerUnit = true;
        newOwner.updatedAt = nowIso();
      }
    }

    persist('users_v1', MOCK_USERS);

    unit.updatedAt = nowIso();
    persist('units_v1', MOCK_UNITS);

    const currentUser = context.currentUser
      ? context.currentUser.name
      : 'System';
    const newOwnerName =
      MOCK_USERS.find((u) => u.id === newOwnerId)?.name ?? 'System';
    const previousOwnerName = previousOwner?.name ?? 'System';

    MOCK_EVENTS.unshift({
      id: nextMockId(MOCK_EVENTS),
      entityName: 'User',
      entityId: newOwnerId ?? 0,
      action: `Owner changed from ${previousOwnerName} to ${newOwnerName}`,
      userName: currentUser,
      date: nowIso(),
    });
    persist('events_v1', MOCK_EVENTS);

    return ok({
      unitId: unit.id,
      ownerId: newOwnerId ?? null,
      changed: true,
    });
  }

  // PATCH /api/Unit/{id}/activate/{idUserOwner}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'activate'
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const payload = context.body as { idUserOwner?: number };

    unit.isActive = true;
    unit.updatedAt = nowIso();
    persist('units_v1', MOCK_UNITS);

    return ok({
      unitId: unitIndex,
      userId: payload?.idUserOwner ?? null,
      activated: true,
    });
  }

  // PATCH /api/Unit/{id}/deactivate/{idUserOwner}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'deactivate'
  ) {
    const unit = MOCK_UNITS.find((item) => item.id === unitIndex);

    if (!unit) {
      return failure(404, 'Unit ' + unitIndex + ' was not found');
    }

    const payload = context.body as { idUserOwner?: number };

    unit.isActive = false;
    unit.updatedAt = nowIso();
    persist('units_v1', MOCK_UNITS);

    return ok({
      unitId: unitIndex,
      userId: payload?.idUserOwner ?? null,
      deactivated: true,
    });
  }

  return failure(
    405,
    method.toUpperCase() +
      ' is not supported for /api/Unit/' +
      segments.slice(1).join('/'),
  );
}
function handleEvents(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  if (context.method !== 'get') {
    return failure(
      405,
      `${context.method.toUpperCase()} is not supported for events`,
    );
  }

  const entityId = toNumber(segments[2]);

  if (entityId === undefined) {
    return ok(MOCK_EVENTS.map(serializeEvent));
  }

  return ok(
    MOCK_EVENTS.filter((event) => event.entityId === entityId).map(
      serializeEvent,
    ),
  );
}

function handleExpenseTypes(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  return ok([
    { id: 1, description: 'Monthly' },
    { id: 2, description: 'Occasional' },
  ]);
}

function handleMonths(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  return ok([
    { id: 1, description: 'January' },
    { id: 2, description: 'February' },
    { id: 3, description: 'March' },
  ]);
}

function buildMonthRows(months?: any[]): any[] {
  const source =
    months && months.length
      ? months
      : Array.from({ length: 12 }, (_, index) => ({
          monthId: index + 1,
          description: new Date(2025, index, 1).toLocaleString('en-US', {
            month: 'long',
          }),
          requested: false,
          isFieldDisabled: false,
        }));

  return source.map((month: any, index: number) => ({
    advanceRequestMonthId: month.advanceRequestMonthId ?? index + 1,
    advanceRequestId: month.advanceRequestId ?? 0,
    processId: month.processId ?? 1,
    unitId: month.unitId ?? 1003072,
    processNumber: month.processNumber ?? 'PR-001',
    integrationId: month.integrationId ?? 1,
    accountantName: month.accountantName ?? 'Accountant',
    monthId: month.monthId ?? index + 1,
    description: month.description ?? '',
    requested: !!month.requested,
    isFieldDisabled: !!month.isFieldDisabled,
    budgetTypeId: month.budgetTypeId ?? 1,
    budgetTypeDescription: month.budgetTypeDescription ?? 'Monthly',
    budgetValue: month.budgetValue ?? 1000,
    requestMonthStatusId: month.requestMonthStatusId ?? 1,
    requestMonthStatusDescription:
      month.requestMonthStatusDescription ?? 'Approved',
    statusChangeReason: month.statusChangeReason ?? null,
    linkedProcessId: month.linkedProcessId ?? null,
    accountantUserId: month.accountantUserId ?? 1,
    idAdvanceRequestMonth: month.idAdvanceRequestMonth ?? index + 1,
    idAdvanceRequest: month.idAdvanceRequest ?? 0,
  }));
}

function buildAdvanceRequestRow(id: number, payload?: any): any {
  const months = buildMonthRows(payload?.months);
  const selectedMonths = (payload?.months ?? []).filter(
    (month: any) => month.requested,
  );
  const requestedMonths = selectedMonths
    .map((month: any) => month.description)
    .join(', ');

  return {
    id,
    unitId: payload?.unitId ?? 1003072,
    unitDescription: payload?.unitDescription ?? 'Procurement Demo Unit',
    budgetTypeIds: payload?.budgetTypeIds ?? 1,
    budgetTypeDescription: payload?.budgetTypeDescription ?? 'Monthly',
    year: payload?.year ?? new Date().getFullYear(),
    requestedMonths,
    lastUpdatedDate: new Date().toISOString(),
    dateLastUpdate: new Date().toISOString(),
    budgetValue: payload?.budgetValue ?? 1000,
    message: payload?.message ?? '<p>Advance request message</p>',
    months,
  };
}

const MOCK_ADVANCE_REQUESTS: any[] = loadPersisted('advance_requests_v1', [
  buildAdvanceRequestRow(1),
]);

function handleAdvanceRequests(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const action = normalize(segments[1]);

  if (context.method === 'get') {
    if (action === 'validation-start-registration') return ok(true);
    if (action === 'validation-monthly-request')
      return ok(buildAdvanceRequestRow(1));
    if (action === 'months-initial-value') return ok(0);

    if (segments[2] === 'months') {
      const target = MOCK_ADVANCE_REQUESTS.find(
        (request) => request.id === toNumber(segments[1]),
      );
      return ok(target ? target.months : []);
    }

    if (!Number.isNaN(Number(action)) && action) {
      const target = MOCK_ADVANCE_REQUESTS.find(
        (request) => request.id === toNumber(action),
      );
      return target
        ? ok({ ...target })
        : failure(404, 'Advance request not found');
    }

    let filtered = MOCK_ADVANCE_REQUESTS.slice();

    const requestYear = context.params['requestYear'];
    if (requestYear) {
      filtered = filtered.filter(
        (request) => request.year === Number(requestYear),
      );
    }

    const budgetTypeId = context.params['budgetTypeId'];
    if (budgetTypeId) {
      filtered = filtered.filter(
        (request) => request.budgetTypeIds === Number(budgetTypeId),
      );
    }

    const rawSearch = context.params['searchString'] ?? '';
    const searchString =
      rawSearch === 'null' || rawSearch === 'undefined' ? '' : rawSearch;
    const needle = searchString.trim().toLowerCase();
    if (needle) {
      filtered = filtered.filter((request) =>
        [
          request.unitDescription,
          request.budgetTypeDescription,
          request.requestedMonths,
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      );
    }

    const skip = Number(context.params['skip'] ?? 0);
    const take = Number(context.params['take'] ?? filtered.length);
    const page = filtered.slice(skip, skip + take);

    if (filtered.length === 0) {
      return ok([]);
    }

    return ok({
      data: page.map((request) => ({ ...request })),
      totalElements: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / (take || 1))),
    });
  }

  if (context.method === 'post') {
    const created = buildAdvanceRequestRow(
      MOCK_ADVANCE_REQUESTS.reduce(
        (max, request) => Math.max(max, request.id),
        0,
      ) + 1,
      context.body,
    );
    created.id = created.id;
    MOCK_ADVANCE_REQUESTS.push(created);
    persist('advance_requests_v1', MOCK_ADVANCE_REQUESTS);
    return ok({ ...created });
  }

  if (context.method === 'put' || context.method === 'patch') {
    const target = MOCK_ADVANCE_REQUESTS.find(
      (request) => request.id === toNumber(segments[1]),
    );
    if (!target) return failure(404, 'Advance request not found');
    const updated = buildAdvanceRequestRow(target.id, context.body);
    updated.id = target.id;
    const index = MOCK_ADVANCE_REQUESTS.indexOf(target);
    MOCK_ADVANCE_REQUESTS[index] = updated;
    persist('advance_requests_v1', MOCK_ADVANCE_REQUESTS);
    return ok({ ...updated });
  }

  return ok({});
}

const MOCK_MESSAGES: any[] = loadPersisted('messages_v1', [
  {
    active: true,
    endDate: '2025-12-31',
    startDate: '2025-01-01',
    description: '<p>Sample request message</p>',
    id: 1,
    specificMonth: 'January',
    specificMonthId: 1,
    messageType: 'Fixed',
    messageTypeId: 1,
  },
  {
    active: true,
    endDate: '2025-12-31',
    startDate: '2025-01-01',
    description: '<p>Sample dynamic message</p>',
    id: 2,
    specificMonth: 'February',
    specificMonthId: 2,
    messageType: 'Dynamic',
    messageTypeId: 2,
  },
]);

function toMessageId(value: any): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object') {
    if (value.code !== undefined) return Number(value.code);
    if (value.id !== undefined) return Number(value.id);
  }
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function buildMessageRow(id: number, payload?: any, fallback?: any): any {
  const source = payload ?? fallback ?? {};
  const specificMonthId = toMessageId(
    source.specificMonthId ??
      source.monthSpecificId ??
      fallback?.specificMonthId ??
      1,
  );
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const specificMonth =
    source.specificMonth ??
    (specificMonthId ? monthNames[specificMonthId - 1] : 'January');
  const description = source.description ?? fallback?.description ?? '';
  const startDate = source.startDate ?? fallback?.startDate ?? '2025-01-01';
  const endDate = source.endDate ?? fallback?.endDate ?? '2025-12-31';
  const isDynamic =
    source.messageType === 'Dynamic' ||
    source.messageTypeId === 2 ||
    (typeof source.messageType === 'string' &&
      source.messageType.toLowerCase() === 'dynamic');

  return {
    active: source.active ?? fallback?.active ?? true,
    endDate,
    startDate,
    description,
    id,
    specificMonth,
    specificMonthId: specificMonthId ?? 1,
    messageType: isDynamic ? 'Dynamic' : 'Fixed',
    messageTypeId: isDynamic ? 2 : 1,
  };
}

function handleAdvanceRequestMessages(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const action = normalize(segments[1]);

  if (context.method === 'get') {
    if (action === 'paged') {
      const typeParam =
        context.params['IdTypeMessage'] ?? context.params['idTypeMessage'];
      let filtered = MOCK_MESSAGES.slice();
      if (typeParam) {
        const typeId = Number(typeParam);
        filtered = filtered.filter(
          (message) => message.messageTypeId === typeId,
        );
      }
      const skip = Number(context.params['skip'] ?? 0);
      const take = Number(context.params['take'] ?? filtered.length);
      const page = filtered.slice(skip, skip + take);
      if (filtered.length === 0) {
        return ok([]);
      }
      return ok({
        data: page.map((message) => ({ ...message })),
        totalElements: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / (take || 1))),
      });
    }

    if (action === 'dynamic' && segments[2] === 'month') {
      const monthId = toNumber(segments[3]);
      const filtered = monthId
        ? MOCK_MESSAGES.filter((message) => message.specificMonthId === monthId)
        : MOCK_MESSAGES.slice();
      if (filtered.length === 0) {
        return ok([]);
      }
      return ok({
        data: filtered.map((message) => ({ ...message })),
        totalElements: filtered.length,
        totalPages: 1,
      });
    }

    if (!Number.isNaN(Number(action)) && action) {
      const target = MOCK_MESSAGES.find(
        (message) => message.id === toNumber(action),
      );
      return target ? ok({ ...target }) : failure(404, 'Message not found');
    }

    return ok(MOCK_MESSAGES.map((message) => ({ ...message })));
  }

  if (context.method === 'post') {
    const isDynamic = action === 'dynamic';
    const created = buildMessageRow(
      MOCK_MESSAGES.reduce((max, message) => Math.max(max, message.id), 0) + 1,
      context.body,
    );
    created.messageType = isDynamic ? 'Dynamic' : 'Fixed';
    created.messageTypeId = isDynamic ? 2 : 1;
    MOCK_MESSAGES.push(created);
    persist('messages_v1', MOCK_MESSAGES);
    return ok({ ...created });
  }

  if (context.method === 'put') {
    const target = MOCK_MESSAGES.find(
      (message) => message.id === toNumber(segments[1]),
    );
    if (!target) return failure(404, 'Message not found');
    const updated = buildMessageRow(target.id, context.body, target);
    const index = MOCK_MESSAGES.indexOf(target);
    MOCK_MESSAGES[index] = updated;
    persist('messages_v1', MOCK_MESSAGES);
    return ok({ ...updated });
  }

  if (context.method === 'patch') {
    const target = MOCK_MESSAGES.find(
      (message) => message.id === toNumber(segments[1]),
    );
    if (!target) return failure(404, 'Message not found');
    const subAction = normalize(segments[2]);
    if (subAction === 'activate' || subAction === 'enable')
      target.active = true;
    if (subAction === 'deactivate' || subAction === 'disable')
      target.active = false;
    persist('messages_v1', MOCK_MESSAGES);
    return ok({ ...target });
  }

  if (context.method === 'delete') {
    const index = MOCK_MESSAGES.findIndex(
      (message) => message.id === toNumber(segments[1]),
    );
    if (index === -1) return failure(404, 'Message not found');
    MOCK_MESSAGES.splice(index, 1);
    persist('messages_v1', MOCK_MESSAGES);
    return ok({});
  }

  return ok({});
}

function handleFallback(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const resource = normalize(segments[0]);

  // The page-access bookkeeping endpoint is a no-op in the offline build.
  if (resource.startsWith('page-access') || resource.startsWith('pageaccess')) {
    return ok({
      message: 'Mock page-access bookkeeping accepted the request.',
    });
  }

  console.warn(
    `[mock-api] no dedicated handler for ${context.method.toUpperCase()} /api/${segments.join('/')}`,
  );

  return ok(context.method === 'get' ? [] : {});
}

function handleCostCenters(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;
  const costCenterIndex = segments[1] ? toNumber(segments[1]) : undefined;

  // GET /api/cost-centers -> list
  if (method === 'get' && segments.length <= 1) {
    return ok(MOCK_CostCenters);
  }

  // GET /api/cost-center/{id} -> by ID
  if (method === 'get' && costCenterIndex !== undefined) {
    const found = MOCK_CostCenters.find((cc) => cc.id === costCenterIndex);
    if (!found) {
      return failure(404, 'CostCenter ' + costCenterIndex + ' was not found');
    }
    return ok(found);
  }

  // POST /api/cost-centers -> create
  if (method === 'post') {
    const newId =
      MOCK_CostCenters.reduce((max, cc) => Math.max(max, cc.id), 0) + 1;
    const body = context.body as { description?: string } | undefined;
    const newCostCenter = {
      id: newId,
      description: body?.description ?? 'New CostCenter',
    };
    MOCK_CostCenters.push(newCostCenter);
    persist('costcenters_v1', MOCK_CostCenters);
    return ok(newCostCenter);
  }

  // PUT /api/cost-center/{id} -> update
  if (method === 'put' && costCenterIndex !== undefined) {
    const target = MOCK_CostCenters.find((cc) => cc.id === costCenterIndex);
    if (!target)
      return failure(404, 'CostCenter ' + costCenterIndex + ' was not found');
    const body = context.body as { description?: string } | undefined;
    target.description = body?.description ?? target.description;
    persist('costcenters_v1', MOCK_CostCenters);
    return ok(target);
  }

  // DELETE /api/cost-center/{id} -> delete
  if (method === 'delete' && costCenterIndex !== undefined) {
    const index = MOCK_CostCenters.findIndex((cc) => cc.id === costCenterIndex);
    if (index === -1)
      return failure(404, 'CostCenter ' + costCenterIndex + ' was not found');
    MOCK_CostCenters.splice(index, 1);
    persist('costcenters_v1', MOCK_CostCenters);
    return ok({});
  }

  return failure(
    405,
    `${context.method.toUpperCase()} is not supported for cost-centers`,
  );
}

function handleRajs(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;
  const rajIndex = segments[1] ? toNumber(segments[1]) : undefined;

  // GET /api/rajs -> list
  if (method === 'get' && segments.length <= 1) {
    return ok(MOCK_RAJs);
  }

  // GET /api/raj/{id} -> by ID
  if (method === 'get' && rajIndex !== undefined) {
    const found = MOCK_RAJs.find((raj) => raj.id === rajIndex);
    if (!found) {
      return failure(404, 'RAJ ' + rajIndex + ' was not found');
    }
    return ok(found);
  }

  // POST /api/rajs -> create
  if (method === 'post') {
    const newId =
      MOCK_RAJs.reduce((max, raj) => Math.max(max, raj.id ?? 0), 0) + 1;
    const body = context.body as { description?: string } | undefined;
    const newRaj = { id: newId, description: body?.description ?? 'New RAJ' };
    MOCK_RAJs.push(newRaj);
    persist('rajs_v1', MOCK_RAJs);
    return ok(newRaj);
  }

  // PUT /api/raj/{id} -> update
  if (method === 'put' && rajIndex !== undefined) {
    const target = MOCK_RAJs.find((raj) => raj.id === rajIndex);
    if (!target) return failure(404, 'RAJ ' + rajIndex + ' was not found');
    const body = context.body as { description?: string } | undefined;
    target.description = body?.description ?? target.description;
    persist('rajs_v1', MOCK_RAJs);
    return ok(target);
  }

  // DELETE /api/raj/{id} -> delete
  if (method === 'delete' && rajIndex !== undefined) {
    const index = MOCK_RAJs.findIndex((raj) => raj.id === rajIndex);
    if (index === -1) return failure(404, 'RAJ ' + rajIndex + ' was not found');
    MOCK_RAJs.splice(index, 1);
    persist('rajs_v1', MOCK_RAJs);
    return ok({});
  }

  return failure(
    405,
    `${context.method.toUpperCase()} is not supported for rajs`,
  );
}

/**
 * Handles /api/MaterialService requests.
 */
function handleMaterialServices(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;
  const serviceIndex = segments[1] ? toNumber(segments[1]) : undefined;
  const subAction = normalize(segments[2]);

  // GET /api/MaterialService/paginated
  if (
    method === 'get' &&
    segments.length === 2 &&
    normalize(segments[1]) === 'paginated'
  ) {
    const paginated = paginate(
      MOCK_MATERIAL_SERVICES.map(serializeMaterialService),
      context,
    );
    return ok(paginated);
  }

  // GET /api/MaterialService -> list
  if (method === 'get' && segments.length <= 1) {
    return ok(MOCK_MATERIAL_SERVICES.map(serializeMaterialService));
  }

  // GET /api/MaterialService/{id} -> by ID
  if (method === 'get' && serviceIndex !== undefined) {
    const found = MOCK_MATERIAL_SERVICES.find((s) => s.id === serviceIndex);
    if (!found) {
      return failure(404, `MaterialService ${serviceIndex} was not found`);
    }
    return ok(serializeMaterialService(found));
  }

  // GET /api/MaterialService/to-link/{idUnit}
  if (
    method === 'get' &&
    segments.length === 3 &&
    normalize(segments[1]) === 'to-link' &&
    segments[2] !== undefined
  ) {
    const idUnit = toNumber(segments[2]);
    const linkedServiceIds = MOCK_MATERIAL_SERVICE_LINKS.map(
      (l) => l.materialServiceId,
    );
    const description = String(context.params['Description'] ?? '')
      .trim()
      .toLowerCase();

    let available = MOCK_MATERIAL_SERVICES.filter(
      (s) => !linkedServiceIds.includes(s.id),
    );

    if (description) {
      available = available.filter((s) =>
        String(s.description ?? '')
          .toLowerCase()
          .includes(description),
      );
    }

    const sortBy = String(
      context.params['SortBy'] ?? context.params['sortBy'] ?? '',
    ).trim();
    const sortDirection = String(
      context.params['SortDirection'] ??
        context.params['sortDirection'] ??
        'Ascending',
    ).trim();
    if (sortBy) {
      const factor = /^desc/i.test(sortDirection) ? -1 : 1;
      available = [...available].sort((left, right) => {
        const leftValue = left[sortBy as keyof MockMaterialService];
        const rightValue = right[sortBy as keyof MockMaterialService];
        if (typeof leftValue === 'number' && typeof rightValue === 'number') {
          return (leftValue - rightValue) * factor;
        }
        return (
          String(leftValue ?? '').localeCompare(String(rightValue ?? '')) *
          factor
        );
      });
    }

    const take = toNumber(context.params['take']) ?? 10;
    const skip = toNumber(context.params['skip']) ?? 0;
    const data = available
      .slice(skip, skip + take)
      .map(serializeMaterialService);

    return ok({ data, totalElements: available.length });
  }

  // GET /api/MaterialService/to-link/budget/{idBudget}
  if (
    method === 'get' &&
    segments.length === 4 &&
    normalize(segments[1]) === 'to-link' &&
    normalize(segments[2]) === 'budget' &&
    segments[3] !== undefined
  ) {
    const idBudget = toNumber(segments[3]);
    const description = String(
      context.params['Description'] ?? context.params['SearchString'] ?? '',
    )
      .trim()
      .toLowerCase();

    let available = MOCK_MATERIAL_SERVICES.filter((s) => s.active);

    if (description) {
      available = available.filter((s) =>
        String(s.description ?? '')
          .toLowerCase()
          .includes(description),
      );
    }

    const sortBy = String(
      context.params['SortBy'] ?? context.params['sortBy'] ?? '',
    ).trim();
    const sortDirection = String(
      context.params['SortDirection'] ??
        context.params['sortDirection'] ??
        'Ascending',
    ).trim();
    if (sortBy) {
      const factor = /^desc/i.test(sortDirection) ? -1 : 1;
      available = [...available].sort((left, right) => {
        const leftValue = left[sortBy as keyof MockMaterialService];
        const rightValue = right[sortBy as keyof MockMaterialService];
        if (typeof leftValue === 'number' && typeof rightValue === 'number') {
          return (leftValue - rightValue) * factor;
        }
        return (
          String(leftValue ?? '').localeCompare(String(rightValue ?? '')) *
          factor
        );
      });
    }

    const take = toNumber(context.params['take']) ?? 10;
    const skip = toNumber(context.params['skip']) ?? 0;
    const data = available.slice(skip, skip + take).map((s) => ({
      materialServiceId: s.id,
      description: s.description ?? '',
      startDate: s.startDate ?? null,
      endDate: s.endDate ?? null,
      descriptionTypeMaterial: s.descriptionTypeMaterial ?? '',
      descriptionRule: s.descriptionRule ?? '',
      onSchedule: s.active,
    }));

    return ok({ data, totalElements: available.length });
  }

  // POST /api/MaterialService -> create
  if (method === 'post' && segments.length === 1) {
    const payload = context.body as MockMaterialService;
    const newService: MockMaterialService = {
      id: nextMockId(MOCK_MATERIAL_SERVICES),
      description: payload?.description ?? 'New Material Service',
      descriptionGroup: payload?.descriptionGroup ?? null,
      descriptionTypeMaterial: payload?.descriptionTypeMaterial ?? null,
      descriptionSupply: payload?.descriptionSupply ?? null,
      descriptionManegement: payload?.descriptionManegement ?? null,
      descriptionRule: payload?.descriptionRule ?? null,
      codeSaab: payload?.codeSaab ?? null,
      warningGeneral: payload?.warningGeneral ?? null,
      startDate: payload?.startDate ?? null,
      endDate: payload?.endDate ?? null,
      supplyId: payload?.supplyId ?? null,
      manegementId: payload?.manegementId ?? null,
      groupId: payload?.groupId ?? null,
      ruleId: payload?.ruleId ?? null,
      typeMaterialId: payload?.typeMaterialId ?? null,
      active: payload?.active ?? true,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    MOCK_MATERIAL_SERVICES.push(newService);
    persist('materials_services_v1', MOCK_MATERIAL_SERVICES);
    return created(serializeMaterialService(newService));
  }

  // PUT /api/MaterialService/{id} -> update
  if (method === 'put' && serviceIndex !== undefined) {
    const target = MOCK_MATERIAL_SERVICES.find((s) => s.id === serviceIndex);
    if (!target) {
      return failure(404, `MaterialService ${serviceIndex} was not found`);
    }
    const payload = context.body as Partial<MockMaterialService>;
    Object.assign(target, payload, { id: serviceIndex, updatedAt: nowIso() });
    persist('materials_services_v1', MOCK_MATERIAL_SERVICES);
    return ok(serializeMaterialService(target));
  }

  // PATCH /api/MaterialService/{id}/activate
  if (
    method === 'patch' &&
    serviceIndex !== undefined &&
    subAction === 'activate'
  ) {
    const target = MOCK_MATERIAL_SERVICES.find((s) => s.id === serviceIndex);
    if (!target) {
      return failure(404, `MaterialService ${serviceIndex} was not found`);
    }
    target.active = true;
    target.updatedAt = nowIso();
    persist('materials_services_v1', MOCK_MATERIAL_SERVICES);
    return ok(serializeMaterialService(target));
  }

  // PATCH /api/MaterialService/{id}/deactivate
  if (
    method === 'patch' &&
    serviceIndex !== undefined &&
    subAction === 'deactivate'
  ) {
    const target = MOCK_MATERIAL_SERVICES.find((s) => s.id === serviceIndex);
    if (!target) {
      return failure(404, `MaterialService ${serviceIndex} was not found`);
    }
    target.active = false;
    target.updatedAt = nowIso();
    persist('materials_services_v1', MOCK_MATERIAL_SERVICES);
    return ok(serializeMaterialService(target));
  }

  return failure(
    405,
    `${method.toUpperCase()} is not supported for /api/MaterialService/${segments.slice(1).join('/')}`,
  );
}

/**
 * Handles /api/MaterialServiceLink requests.
 */
function handleMaterialServiceLinks(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;
  const serviceIndex = segments[1] ? toNumber(segments[1]) : undefined;
  const subAction = normalize(segments[2]);
  const linkIndex = segments[3] ? toNumber(segments[3]) : undefined;

  // GET /api/MaterialServiceLink/{id}/paginated
  if (
    method === 'get' &&
    segments.length === 3 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'paginated'
  ) {
    const serviceLinks = MOCK_MATERIAL_SERVICE_LINKS.filter(
      (l) => l.materialServiceId === serviceIndex,
    );
    const paginated = paginate(
      serviceLinks.map(serializeMaterialServiceLink),
      context,
    );
    return ok(paginated);
  }

  // GET /api/MaterialServiceLink/paginated/{idUnit}
  if (
    method === 'get' &&
    segments.length === 3 &&
    normalize(segments[1]) === 'paginated' &&
    segments[2] !== undefined
  ) {
    const idUnit = toNumber(segments[2]);
    const serviceLinks = MOCK_MATERIAL_SERVICE_LINKS.filter(
      (l) => l.unitId === idUnit,
    );
    const paginated = paginate(
      serviceLinks.map(serializeMaterialServiceLink),
      context,
    );
    return ok(paginated);
  }

  // POST /api/MaterialServiceLink/{idMaterialService}/link
  if (
    method === 'post' &&
    segments.length === 3 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'link'
  ) {
    const payload = context.body as { idsMaterialsServices?: number[] };
    const materialIds = payload?.idsMaterialsServices ?? [];

    for (const materialServiceId of materialIds) {
      const material = MOCK_MATERIAL_SERVICES.find(
        (s) => s.id === materialServiceId,
      );
      if (!material) continue;

      const exists = MOCK_MATERIAL_SERVICE_LINKS.some(
        (l) =>
          l.materialServiceId === materialServiceId &&
          l.unitId === serviceIndex,
      );
      if (exists) continue;

      const newLink: MockMaterialServiceLink = {
        id: nextMockId(MOCK_MATERIAL_SERVICE_LINKS),
        idMaterialServiceLink: nextMockId(MOCK_MATERIAL_SERVICE_LINKS),
        materialServiceId,
        unitId: serviceIndex,
        descriptionTypeMaterial: material.descriptionTypeMaterial ?? 'Material',
        descriptionGroup: material.descriptionGroup ?? '',
        description: material.description,
        startDate: material.startDate ?? new Date().toISOString().split('T')[0],
        endDate: material.endDate ?? new Date().toISOString().split('T')[0],
        active: true,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      MOCK_MATERIAL_SERVICE_LINKS.push(newLink);
    }

    persist('material_service_links_v1', MOCK_MATERIAL_SERVICE_LINKS);
    return created(
      MOCK_MATERIAL_SERVICE_LINKS.map(serializeMaterialServiceLink),
    );
  }

  // PUT /api/MaterialServiceLink/{idMaterialService}/link/{idMaterialServiceLink}
  if (
    method === 'put' &&
    segments.length === 4 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'link' &&
    linkIndex !== undefined
  ) {
    const target = MOCK_MATERIAL_SERVICE_LINKS.find(
      (l) => l.idMaterialServiceLink === linkIndex,
    );
    if (!target) {
      return failure(404, `MaterialServiceLink ${linkIndex} was not found`);
    }
    const payload = context.body as Partial<MockMaterialServiceLink>;
    Object.assign(target, payload, {
      idMaterialServiceLink: linkIndex,
      updatedAt: nowIso(),
    });
    persist('material_service_links_v1', MOCK_MATERIAL_SERVICE_LINKS);
    return ok(serializeMaterialServiceLink(target));
  }

  // DELETE /api/MaterialServiceLink/{idMaterialService}/unlink/{idMaterialServiceLink}
  if (
    method === 'delete' &&
    segments.length === 4 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'unlink' &&
    linkIndex !== undefined
  ) {
    const index = MOCK_MATERIAL_SERVICE_LINKS.findIndex(
      (l) => l.idMaterialServiceLink === linkIndex,
    );
    if (index === -1) {
      return failure(404, `MaterialServiceLink ${linkIndex} was not found`);
    }
    MOCK_MATERIAL_SERVICE_LINKS.splice(index, 1);
    persist('material_service_links_v1', MOCK_MATERIAL_SERVICE_LINKS);
    return ok({});
  }

  // PATCH /api/MaterialServiceLink/{idMaterialService}/activate/{idMaterialServiceLink}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'activate' &&
    linkIndex !== undefined
  ) {
    const target = MOCK_MATERIAL_SERVICE_LINKS.find(
      (l) => l.idMaterialServiceLink === linkIndex,
    );
    if (!target) {
      return failure(404, `MaterialServiceLink ${linkIndex} was not found`);
    }
    target.active = true;
    target.updatedAt = nowIso();
    persist('material_service_links_v1', MOCK_MATERIAL_SERVICE_LINKS);
    return ok(serializeMaterialServiceLink(target));
  }

  // PATCH /api/MaterialServiceLink/{idMaterialService}/deactivate/{idMaterialServiceLink}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'deactivate' &&
    linkIndex !== undefined
  ) {
    const target = MOCK_MATERIAL_SERVICE_LINKS.find(
      (l) => l.idMaterialServiceLink === linkIndex,
    );
    if (!target) {
      return failure(404, `MaterialServiceLink ${linkIndex} was not found`);
    }
    target.active = false;
    target.updatedAt = nowIso();
    persist('material_service_links_v1', MOCK_MATERIAL_SERVICE_LINKS);
    return ok(serializeMaterialServiceLink(target));
  }

  // PUT /api/MaterialServiceLink/link/{idUnit}
  if (
    method === 'put' &&
    segments.length === 3 &&
    normalize(segments[1]) === 'link' &&
    segments[2] !== undefined
  ) {
    const idUnit = toNumber(segments[2])!;
    const payload = context.body as { idsMaterialsServices?: number[] };
    const materialIds = payload?.idsMaterialsServices ?? [];

    for (const materialServiceId of materialIds) {
      const material = MOCK_MATERIAL_SERVICES.find(
        (s) => s.id === materialServiceId,
      );
      if (!material) continue;

      const exists = MOCK_MATERIAL_SERVICE_LINKS.some(
        (l) => l.materialServiceId === materialServiceId && l.unitId === idUnit,
      );
      if (exists) continue;

      const newLink: MockMaterialServiceLink = {
        id: nextMockId(MOCK_MATERIAL_SERVICE_LINKS),
        idMaterialServiceLink: nextMockId(MOCK_MATERIAL_SERVICE_LINKS),
        materialServiceId,
        unitId: idUnit,
        descriptionTypeMaterial: material.descriptionTypeMaterial ?? 'Material',
        descriptionGroup: material.descriptionGroup ?? '',
        description: material.description,
        startDate: material.startDate ?? new Date().toISOString().split('T')[0],
        endDate: material.endDate ?? new Date().toISOString().split('T')[0],
        active: true,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      MOCK_MATERIAL_SERVICE_LINKS.push(newLink);
    }

    persist('material_service_links_v1', MOCK_MATERIAL_SERVICE_LINKS);
    return ok({ linked: true });
  }

  // PUT /api/MaterialServiceLink/{id}/unlink
  if (
    method === 'put' &&
    segments.length === 3 &&
    normalize(segments[2]) === 'unlink' &&
    segments[1] !== undefined
  ) {
    const linkId = toNumber(segments[1]);
    const target = MOCK_MATERIAL_SERVICE_LINKS.find(
      (l) => l.idMaterialServiceLink === linkId,
    );
    if (!target) {
      return failure(404, `MaterialServiceLink ${linkId} was not found`);
    }
    target.active = false;
    target.updatedAt = nowIso();
    persist('material_service_links_v1', MOCK_MATERIAL_SERVICE_LINKS);
    return ok({ unlinked: true });
  }

  return failure(
    405,
    `${method.toUpperCase()} is not supported for /api/MaterialServiceLink/${segments.slice(1).join('/')}`,
  );
}

/**
 * Handles /api/MaterialServiceWarning requests.
 */
function handleMaterialServiceWarnings(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;
  const serviceIndex = segments[1] ? toNumber(segments[1]) : undefined;
  const subAction = normalize(segments[2]);
  const warningIndex = segments[3] ? toNumber(segments[3]) : undefined;

  // GET /api/MaterialServiceWarning/{id}/paginated
  if (
    method === 'get' &&
    segments.length === 3 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'paginated'
  ) {
    const warnings = MOCK_MATERIAL_SERVICE_WARNINGS.filter(
      (w) => w.idMaterialService === serviceIndex,
    );
    const paginated = paginate(
      warnings.map(serializeMaterialServiceWarning),
      context,
    );
    return ok(paginated);
  }

  // GET /api/MaterialServiceWarning/{idMaterialService}/descricoes/{idUnit}
  if (
    method === 'get' &&
    segments.length === 4 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'descricoes' &&
    segments[3] !== undefined
  ) {
    const idUnit = toNumber(segments[3]);
    const warnings = MOCK_MATERIAL_SERVICE_WARNINGS.filter(
      (w) => w.idMaterialService === serviceIndex,
    );
    return ok(warnings.map(serializeMaterialServiceWarning));
  }

  // POST /api/MaterialServiceWarning/{idMaterialService}
  if (
    method === 'post' &&
    segments.length === 2 &&
    serviceIndex !== undefined
  ) {
    const payload = context.body as Partial<MockMaterialServiceWarning>;
    const newWarning: MockMaterialServiceWarning = {
      id: nextMockId(MOCK_MATERIAL_SERVICE_WARNINGS),
      idMaterialService: serviceIndex,
      alertTypeDescription: payload?.alertTypeDescription ?? 'New Warning',
      active: true,
      alerts: payload?.alerts ?? ['New Warning'],
      startDate: payload?.startDate ?? null,
      endDate: payload?.endDate ?? null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    MOCK_MATERIAL_SERVICE_WARNINGS.push(newWarning);
    persist('material_service_warnings_v1', MOCK_MATERIAL_SERVICE_WARNINGS);
    return created(serializeMaterialServiceWarning(newWarning));
  }

  // PUT /api/MaterialServiceWarning/{idMaterialService}/{idWarningMaterialService}
  if (
    method === 'put' &&
    segments.length === 3 &&
    serviceIndex !== undefined &&
    warningIndex !== undefined
  ) {
    const target = MOCK_MATERIAL_SERVICE_WARNINGS.find(
      (w) => w.id === warningIndex,
    );
    if (!target) {
      return failure(
        404,
        `MaterialServiceWarning ${warningIndex} was not found`,
      );
    }
    const payload = context.body as Partial<MockMaterialServiceWarning>;
    Object.assign(target, payload, {
      id: warningIndex,
      updatedAt: nowIso(),
    });
    persist('material_service_warnings_v1', MOCK_MATERIAL_SERVICE_WARNINGS);
    return ok(serializeMaterialServiceWarning(target));
  }

  // PATCH /api/MaterialServiceWarning/{idMaterialService}/activate/{idWarningMaterialService}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'activate' &&
    warningIndex !== undefined
  ) {
    const target = MOCK_MATERIAL_SERVICE_WARNINGS.find(
      (w) => w.id === warningIndex,
    );
    if (!target) {
      return failure(
        404,
        `MaterialServiceWarning ${warningIndex} was not found`,
      );
    }
    target.active = true;
    target.updatedAt = nowIso();
    persist('material_service_warnings_v1', MOCK_MATERIAL_SERVICE_WARNINGS);
    return ok(serializeMaterialServiceWarning(target));
  }

  // PATCH /api/MaterialServiceWarning/{idMaterialService}/disable/{idWarningMaterialService}
  if (
    method === 'patch' &&
    segments.length === 4 &&
    serviceIndex !== undefined &&
    normalize(segments[2]) === 'disable' &&
    warningIndex !== undefined
  ) {
    const target = MOCK_MATERIAL_SERVICE_WARNINGS.find(
      (w) => w.id === warningIndex,
    );
    if (!target) {
      return failure(
        404,
        `MaterialServiceWarning ${warningIndex} was not found`,
      );
    }
    target.active = false;
    target.updatedAt = nowIso();
    persist('material_service_warnings_v1', MOCK_MATERIAL_SERVICE_WARNINGS);
    return ok(serializeMaterialServiceWarning(target));
  }

  // DELETE /api/MaterialServiceWarning/{idMaterialService}/{idWarningMaterialService}
  if (
    method === 'delete' &&
    segments.length === 3 &&
    serviceIndex !== undefined &&
    warningIndex !== undefined
  ) {
    const index = MOCK_MATERIAL_SERVICE_WARNINGS.findIndex(
      (w) => w.id === warningIndex,
    );
    if (index === -1) {
      return failure(
        404,
        `MaterialServiceWarning ${warningIndex} was not found`,
      );
    }
    MOCK_MATERIAL_SERVICE_WARNINGS.splice(index, 1);
    persist('material_service_warnings_v1', MOCK_MATERIAL_SERVICE_WARNINGS);
    return ok({});
  }

  return failure(
    405,
    `${method.toUpperCase()} is not supported for /api/MaterialServiceWarning/${segments.slice(1).join('/')}`,
  );
}

/**
 * Handles /api/Process requests.
 */
function handleProcesses(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;
  const unitIndex = segments[1] ? toNumber(segments[1]) : undefined;
  const subAction = normalize(segments[2]);
  const processId = segments[3] ? toNumber(segments[3]) : undefined;

  // GET /api/Process/{idUnit}/paginated
  if (
    method === 'get' &&
    segments.length === 3 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'paginated'
  ) {
    const unitProcesses = MOCK_PROCESSES.filter((p) => p.unitId === unitIndex);
    const paginated = paginate(unitProcesses.map(serializeProcess), context);
    return ok(paginated);
  }

  // GET /api/Process/{idUnit}/processes -> list for dropdown
  if (
    method === 'get' &&
    segments.length === 3 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'processes'
  ) {
    const unitProcesses = MOCK_PROCESSES.filter((p) => p.unitId === unitIndex);
    return ok(unitProcesses.map(serializeProcess));
  }

  // GET /api/Process/{idUnit}/years-process/{processNumber}
  if (
    method === 'get' &&
    segments.length === 4 &&
    unitIndex !== undefined &&
    normalize(segments[2]) === 'years-process' &&
    segments[3] !== undefined
  ) {
    const processNumber = segments[3];
    const years = [
      ...new Set(
        MOCK_PROCESSES.filter(
          (p) => p.unitId === unitIndex && p.processNumber === processNumber,
        ).map((p) => new Date(p.startDate!).getFullYear()),
      ),
    ];
    return ok(years);
  }

  // GET /api/Process/status-process -> list of statuses
  if (
    method === 'get' &&
    segments.length === 2 &&
    normalize(segments[1]) === 'status-process'
  ) {
    return ok(MOCK_PROCESS_STATUSES.map(serializeProcessStatus));
  }

  // POST /api/Process/{idUnit} -> create
  if (method === 'post' && segments.length === 2 && unitIndex !== undefined) {
    const payload = context.body as Partial<MockProcess>;
    const newProcess: MockProcess = {
      id: nextMockId(MOCK_PROCESSES),
      unitId: unitIndex,
      processNumber: payload?.processNumber ?? 'PR-000000',
      startDate: payload?.startDate ?? null,
      endDate: payload?.endDate ?? null,
      valueBudget: payload?.valueBudget ?? 0,
      defalcation: payload?.defalcation ?? false,
      changeOwnership: payload?.changeOwnership ?? false,
      twoOpened: payload?.twoOpened ?? false,
      reasonDefalcation: payload?.reasonDefalcation ?? null,
      statusProcessId: payload?.statusProcessId ?? 1,
      descriptionStatusProcess:
        payload?.descriptionStatusProcess ?? 'Em Andamento',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    MOCK_PROCESSES.push(newProcess);
    persist('processes_v1', MOCK_PROCESSES);
    return created(serializeProcess(newProcess));
  }

  // PUT /api/Process/{idUnit}/{processId} -> update
  if (
    method === 'put' &&
    segments.length === 3 &&
    unitIndex !== undefined &&
    processId !== undefined
  ) {
    const target = MOCK_PROCESSES.find(
      (p) => p.id === processId && p.unitId === unitIndex,
    );
    if (!target) {
      return failure(404, `Process ${processId} was not found`);
    }
    const payload = context.body as Partial<MockProcess>;
    Object.assign(target, payload, {
      id: processId,
      unitId: unitIndex,
      updatedAt: nowIso(),
    });
    persist('processes_v1', MOCK_PROCESSES);
    return ok(serializeProcess(target));
  }

  return failure(
    405,
    `${method.toUpperCase()} is not supported for /api/Process/${segments.slice(1).join('/')}`,
  );
}

/**
 * Handles /api/StatusProcess requests.
 */
function handleProcessStatuses(
  context: MockRequestContext,
  segments: string[],
): HttpResponse<unknown> {
  const method = context.method;

  if (method === 'get' && segments.length <= 1) {
    return ok(MOCK_PROCESS_STATUSES.map(serializeProcessStatus));
  }

  return failure(
    405,
    `${method.toUpperCase()} is not supported for /api/StatusProcess/${segments.slice(1).join('/')}`,
  );
}
