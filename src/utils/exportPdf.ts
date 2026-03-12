import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import type { TimeEntry, Project } from '../types/DataverseTypes'

export interface ExportOptions {
  entries: TimeEntry[]
  projects: Project[]
  periodLabel: string
  employeeName: string
}

export function exportTimesheetPdf(opts: ExportOptions): void {
  const { entries, projects, periodLabel, employeeName } = opts
  const doc = new jsPDF()

  doc.setFontSize(16)
  doc.text(`Timesheet: ${employeeName}`, 14, 20)
  doc.setFontSize(11)
  doc.text(`Period: ${periodLabel}`, 14, 28)

  const projectMap = new Map(projects.map((p) => [p.id, p.name]))

  const rows = entries.map((e) => [
    e.date.split('T')[0],
    projectMap.get(e.projectId) ?? e.projectId,
    String(e.hours),
    e.isBillable ? 'Yes' : 'No',
    e.description ?? '',
  ])

  // jspdf-autotable v5 returns the table object at runtime but the bundled type declaration
  // incorrectly declares void — cast to access finalY
  const table = autoTable(doc, {
    startY: 35,
    head: [['Date', 'Project', 'Hours', 'Billable', 'Description']],
    body: rows,
  }) as unknown as { finalY: number }

  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0)
  doc.text(`Total Hours: ${totalHours}`, 14, table.finalY + 8)

  const safeName = employeeName.replace(/\s+/g, '_')
  doc.save(`timesheet_${safeName}_${periodLabel}.pdf`)
}
