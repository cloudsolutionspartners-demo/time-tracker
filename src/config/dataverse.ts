// Update this after confirming prefix in maker portal
export const PUBLISHER_PREFIX = 'cr'

// Helper so prefix changes propagate automatically to all column names
const col = (name: string) => `${PUBLISHER_PREFIX}_tt_${name}`

export const TABLES = {
  projects: `${PUBLISHER_PREFIX}_tt_projects`,
  timeEntries: `${PUBLISHER_PREFIX}_tt_timeentries`,
  timesheets: `${PUBLISHER_PREFIX}_tt_timesheets`,
}

export const COLUMNS = {
  project: {
    name: col('name'),
    description: col('description'),
    isBillable: col('isbillable'),
    isArchived: col('isarchived'),
  },
  timeEntry: {
    projectId: col('projectid'),
    date: col('date'),
    hours: col('hours'),
    description: col('description'),
    isBillable: col('isbillable'),
    timerStart: col('timerstart'),
    ownerId: col('ownerid'),
  },
  timesheet: {
    weekStart: col('weekstart'),
    status: col('status'),
    submittedBy: col('submittedby'),
    approvedBy: col('approvedby'),
    rejectionReason: col('rejectionreason'),
    ownerId: col('ownerid'),
  },
}

// Must match Dataverse security role name
export const ROLE_NAMES = {
  admin: 'Time Tracker Admin',
}
