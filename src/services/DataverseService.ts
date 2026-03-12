import type {
  ODataCollection,
  Project,
  TimeEntry,
  Timesheet,
  WhoAmIResponse,
  SystemUserWithRoles,
} from '../types/DataverseTypes'
import { TABLES, COLUMNS } from '../config/dataverse'

const API_VERSION = 'v9.2'

function getBaseUrl(): string {
  return `${window.location.origin}/api/data/${API_VERSION}/`
}

function getODataHeaders(): Record<string, string> {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json; charset=utf-8',
    'OData-MaxVersion': '4.0',
    'OData-Version': '4.0',
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T | undefined> {
  const url = getBaseUrl() + path
  const headers = {
    ...getODataHeaders(),
    ...(options.headers as Record<string, string> | undefined),
  }

  const response = await fetch(url, { ...options, headers })

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`)
  }

  if (response.status === 204) {
    return undefined
  }

  return response.json() as Promise<T>
}

// Column mapping helpers

function mapProjectToDataverse(data: Omit<Project, 'id' | 'createdOn'> | Partial<Project>): Record<string, unknown> {
  const mapped: Record<string, unknown> = {}
  if ('name' in data && data.name !== undefined) mapped[COLUMNS.project.name] = data.name
  if ('description' in data && data.description !== undefined) mapped[COLUMNS.project.description] = data.description
  if ('isBillable' in data && data.isBillable !== undefined) mapped[COLUMNS.project.isBillable] = data.isBillable
  if ('isArchived' in data && data.isArchived !== undefined) mapped[COLUMNS.project.isArchived] = data.isArchived
  return mapped
}

function mapDataverseToProject(raw: Record<string, unknown>): Project {
  return {
    id: raw['cr_tt_projectsid'] as string ?? raw['id'] as string,
    name: raw[COLUMNS.project.name] as string,
    description: raw[COLUMNS.project.description] as string | null ?? null,
    isBillable: raw[COLUMNS.project.isBillable] as boolean ?? false,
    isArchived: raw[COLUMNS.project.isArchived] as boolean ?? false,
    createdOn: raw['createdon'] as string ?? '',
  }
}

function mapTimeEntryToDataverse(data: Omit<TimeEntry, 'id' | 'createdOn'> | Partial<TimeEntry>): Record<string, unknown> {
  const mapped: Record<string, unknown> = {}
  if ('projectId' in data && data.projectId !== undefined) mapped[COLUMNS.timeEntry.projectId] = data.projectId
  if ('date' in data && data.date !== undefined) mapped[COLUMNS.timeEntry.date] = data.date
  if ('hours' in data && data.hours !== undefined) mapped[COLUMNS.timeEntry.hours] = data.hours
  if ('description' in data && data.description !== undefined) mapped[COLUMNS.timeEntry.description] = data.description
  if ('isBillable' in data && data.isBillable !== undefined) mapped[COLUMNS.timeEntry.isBillable] = data.isBillable
  if ('timerStart' in data && data.timerStart !== undefined) mapped[COLUMNS.timeEntry.timerStart] = data.timerStart
  if ('ownerId' in data && data.ownerId !== undefined) mapped[COLUMNS.timeEntry.ownerId] = data.ownerId
  return mapped
}

function mapTimesheetToDataverse(data: Omit<Timesheet, 'id' | 'createdOn'> | Partial<Timesheet>): Record<string, unknown> {
  const mapped: Record<string, unknown> = {}
  if ('weekStart' in data && data.weekStart !== undefined) mapped[COLUMNS.timesheet.weekStart] = data.weekStart
  if ('status' in data && data.status !== undefined) mapped[COLUMNS.timesheet.status] = data.status
  if ('submittedBy' in data && data.submittedBy !== undefined) mapped[COLUMNS.timesheet.submittedBy] = data.submittedBy ?? null
  if ('approvedBy' in data && data.approvedBy !== undefined) mapped[COLUMNS.timesheet.approvedBy] = data.approvedBy ?? null
  if ('rejectionReason' in data && data.rejectionReason !== undefined) mapped[COLUMNS.timesheet.rejectionReason] = data.rejectionReason ?? null
  if ('ownerId' in data && data.ownerId !== undefined) mapped[COLUMNS.timesheet.ownerId] = data.ownerId
  return mapped
}

function mapDataverseToTimesheet(raw: Record<string, unknown>): Timesheet {
  return {
    id: raw['cr_tt_timesheetsid'] as string ?? raw['id'] as string,
    weekStart: raw[COLUMNS.timesheet.weekStart] as string,
    status: (raw[COLUMNS.timesheet.status] as Timesheet['status']) ?? 'Draft',
    submittedBy: raw[COLUMNS.timesheet.submittedBy] as string | null ?? null,
    approvedBy: raw[COLUMNS.timesheet.approvedBy] as string | null ?? null,
    rejectionReason: raw[COLUMNS.timesheet.rejectionReason] as string | null ?? null,
    ownerId: raw[COLUMNS.timesheet.ownerId] as string,
    createdOn: raw['createdon'] as string ?? '',
  }
}

export const DataverseService = {
  // Generic CRUD

  get<T>(path: string): Promise<T | undefined> {
    return request<T>(path, { method: 'GET' })
  },

  post<T>(path: string, body: unknown): Promise<T | undefined> {
    return request<T>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  patch(path: string, body: unknown): Promise<undefined> {
    return request<undefined>(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'If-Match': '*' },
    }) as Promise<undefined>
  },

  delete(path: string): Promise<undefined> {
    return request<undefined>(path, {
      method: 'DELETE',
    }) as Promise<undefined>
  },

  // Projects

  async getProjects(): Promise<ODataCollection<Project>> {
    const selectCols = Object.values(COLUMNS.project).join(',')
    const raw = await request<{ value: Record<string, unknown>[] }>(
      `${TABLES.projects}?$select=${selectCols}`,
      { method: 'GET' },
    )
    return { value: (raw?.value ?? []).map(mapDataverseToProject) }
  },

  async getProject(id: string): Promise<Project | undefined> {
    const raw = await request<Record<string, unknown>>(
      `${TABLES.projects}(${id})`,
      { method: 'GET' },
    )
    return raw ? mapDataverseToProject(raw) : undefined
  },

  async createProject(data: Omit<Project, 'id' | 'createdOn'>): Promise<void> {
    await request<void>(TABLES.projects, {
      method: 'POST',
      body: JSON.stringify(mapProjectToDataverse(data)),
    })
  },

  async updateProject(id: string, data: Partial<Project>): Promise<void> {
    await request<void>(`${TABLES.projects}(${id})`, {
      method: 'PATCH',
      body: JSON.stringify(mapProjectToDataverse(data)),
      headers: { 'If-Match': '*' },
    })
  },

  // Time Entries

  async getTimeEntries(filter?: string): Promise<ODataCollection<TimeEntry>> {
    const selectCols = Object.values(COLUMNS.timeEntry).join(',')
    const query = filter
      ? `${TABLES.timeEntries}?$select=${selectCols}&$filter=${filter}`
      : `${TABLES.timeEntries}?$select=${selectCols}`
    const raw = await request<{ value: Record<string, unknown>[] }>(query, { method: 'GET' })

    const entries: TimeEntry[] = (raw?.value ?? []).map((r) => ({
      id: r['cr_tt_timeentriesid'] as string ?? r['id'] as string,
      projectId: r[COLUMNS.timeEntry.projectId] as string,
      date: r[COLUMNS.timeEntry.date] as string,
      hours: r[COLUMNS.timeEntry.hours] as number,
      description: r[COLUMNS.timeEntry.description] as string | null ?? null,
      isBillable: r[COLUMNS.timeEntry.isBillable] as boolean ?? false,
      timerStart: r[COLUMNS.timeEntry.timerStart] as string | null ?? null,
      ownerId: r[COLUMNS.timeEntry.ownerId] as string,
      createdOn: r['createdon'] as string ?? '',
    }))

    return { value: entries }
  },

  async createTimeEntry(data: Omit<TimeEntry, 'id' | 'createdOn'>): Promise<void> {
    await request<void>(TABLES.timeEntries, {
      method: 'POST',
      body: JSON.stringify(mapTimeEntryToDataverse(data)),
    })
  },

  async updateTimeEntry(id: string, data: Partial<TimeEntry>): Promise<void> {
    await request<void>(`${TABLES.timeEntries}(${id})`, {
      method: 'PATCH',
      body: JSON.stringify(mapTimeEntryToDataverse(data)),
      headers: { 'If-Match': '*' },
    })
  },

  async deleteTimeEntry(id: string): Promise<void> {
    await request<void>(`${TABLES.timeEntries}(${id})`, {
      method: 'DELETE',
    })
  },

  // Timesheets

  async getTimesheets(filter?: string): Promise<ODataCollection<Timesheet>> {
    const selectCols = Object.values(COLUMNS.timesheet).join(',')
    const query = filter
      ? `${TABLES.timesheets}?$select=${selectCols}&$filter=${filter}`
      : `${TABLES.timesheets}?$select=${selectCols}`
    const raw = await request<{ value: Record<string, unknown>[] }>(query, { method: 'GET' })
    return { value: (raw?.value ?? []).map(mapDataverseToTimesheet) }
  },

  async createTimesheet(data: Omit<Timesheet, 'id' | 'createdOn'>): Promise<void> {
    await request<void>(TABLES.timesheets, {
      method: 'POST',
      body: JSON.stringify(mapTimesheetToDataverse(data)),
    })
  },

  async updateTimesheet(id: string, data: Partial<Timesheet>): Promise<void> {
    await request<void>(`${TABLES.timesheets}(${id})`, {
      method: 'PATCH',
      body: JSON.stringify(mapTimesheetToDataverse(data)),
      headers: { 'If-Match': '*' },
    })
  },

  // Auth / User

  async whoAmI(): Promise<WhoAmIResponse | undefined> {
    return request<WhoAmIResponse>('WhoAmI', { method: 'GET' })
  },

  async getCurrentUserWithRoles(userId: string): Promise<SystemUserWithRoles | undefined> {
    const path =
      `systemusers(${userId})?$select=fullname,internalemailaddress` +
      `&$expand=systemuserroles_association($select=name)`
    return request<SystemUserWithRoles>(path, { method: 'GET' })
  },
}
