import type { UserRole } from '../types/DataverseTypes'

interface RoleBadgeProps {
  role: UserRole
  fullName: string
}

export function RoleBadge({ role, fullName }: RoleBadgeProps) {
  const label = role === 'admin' ? 'Admin' : 'Employee'
  const badgeStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.25rem 0.75rem',
    borderRadius: '1rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    backgroundColor: role === 'admin' ? '#dbeafe' : '#d1fae5',
    color: role === 'admin' ? '#1e40af' : '#065f46',
    border: `1px solid ${role === 'admin' ? '#93c5fd' : '#6ee7b7'}`,
  }

  return (
    <span style={badgeStyle}>
      {fullName} &mdash; {label}
    </span>
  )
}
