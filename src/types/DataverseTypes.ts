export interface ODataCollection<T> {
  value: T[]
}

export interface Project {
  id: string
  name: string
  description: string | null
  isBillable: boolean
  isArchived: boolean
  createdOn: string
}

export interface TimeEntry {
  id: string
  projectId: string
  date: string
  hours: number
  description: string | null
  isBillable: boolean
  timerStart: string | null
  ownerId: string
  createdOn: string
}

export interface Timesheet {
  id: string
  weekStart: string
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected'
  submittedBy: string | null
  approvedBy: string | null
  rejectionReason: string | null
  ownerId: string
  createdOn: string
}

export interface WhoAmIResponse {
  UserId: string
  BusinessUnitId: string
  OrganizationId: string
}

export interface SystemUserWithRoles {
  fullname: string
  internalemailaddress: string
  systemuserroles_association: Array<{ name: string }>
}

export type UserRole = 'admin' | 'employee'

export interface CurrentUser {
  id: string
  fullName: string
  email: string
  role: UserRole
}
