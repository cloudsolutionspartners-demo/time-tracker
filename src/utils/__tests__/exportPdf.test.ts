import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { TimeEntry, Project } from '../../types/DataverseTypes'

// Mock jspdf and jspdf-autotable before importing utility
vi.mock('jspdf', () => {
  const MockJsPDF = vi.fn(function (this: Record<string, ReturnType<typeof vi.fn>>) {
    this.setFontSize = vi.fn()
    this.text = vi.fn()
    this.save = vi.fn()
  })
  return { jsPDF: MockJsPDF }
})

vi.mock('jspdf-autotable', () => ({
  autoTable: vi.fn(() => ({ finalY: 100 })),
}))

import { exportTimesheetPdf } from '../exportPdf'
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

const MOCK_ENTRIES: TimeEntry[] = [
  {
    id: 'e1',
    projectId: 'p1',
    date: '2026-03-01T00:00:00Z',
    hours: 4,
    description: 'Feature work',
    isBillable: true,
    timerStart: null,
    ownerId: 'u1',
    createdOn: '2026-03-01',
  },
  {
    id: 'e2',
    projectId: 'p2',
    date: '2026-03-02T00:00:00Z',
    hours: 3,
    description: null,
    isBillable: false,
    timerStart: null,
    ownerId: 'u1',
    createdOn: '2026-03-02',
  },
]

const MOCK_PROJECTS: Project[] = [
  { id: 'p1', name: 'Alpha', description: null, isBillable: true, isArchived: false, createdOn: '' },
  { id: 'p2', name: 'Beta', description: null, isBillable: false, isArchived: false, createdOn: '' },
]

describe('exportTimesheetPdf', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a jsPDF document and calls doc.save() with filename containing employee name', () => {
    exportTimesheetPdf({
      entries: [],
      projects: [],
      periodLabel: '2026-03-01 to 2026-03-31',
      employeeName: 'Jane Doe',
    })
    expect(jsPDF).toHaveBeenCalledOnce()
    const MockJsPDF = jsPDF as unknown as ReturnType<typeof vi.fn>
    const instance = MockJsPDF.mock.instances[0] as { save: ReturnType<typeof vi.fn> }
    expect(instance.save).toHaveBeenCalledOnce()
    expect(instance.save).toHaveBeenCalledWith(expect.stringContaining('Jane_Doe'))
  })

  it('passes entries as correctly formatted table rows to autoTable', () => {
    exportTimesheetPdf({
      entries: MOCK_ENTRIES,
      projects: MOCK_PROJECTS,
      periodLabel: 'March 2026',
      employeeName: 'Jane',
    })
    expect(autoTable).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        body: [
          ['2026-03-01', 'Alpha', '4', 'Yes', 'Feature work'],
          ['2026-03-02', 'Beta', '3', 'No', ''],
        ],
      }),
    )
  })

  it('renders total hours text after the table using table.finalY', () => {
    exportTimesheetPdf({
      entries: MOCK_ENTRIES,
      projects: MOCK_PROJECTS,
      periodLabel: 'March 2026',
      employeeName: 'Jane',
    })
    const MockJsPDF = jsPDF as unknown as ReturnType<typeof vi.fn>
    const instance = MockJsPDF.mock.instances[0] as { text: ReturnType<typeof vi.fn> }
    // autoTable mock returns { finalY: 100 }, so total text should be at y=108
    const totalHours = 4 + 3
    expect(instance.text).toHaveBeenCalledWith(
      expect.stringContaining(`Total Hours: ${totalHours}`),
      14,
      108,
    )
  })

  it('handles empty entries array without error and produces PDF with 0 total', () => {
    expect(() => {
      exportTimesheetPdf({
        entries: [],
        projects: [],
        periodLabel: '2026-03-01 to 2026-03-31',
        employeeName: 'Alice Smith',
      })
    }).not.toThrow()
    const MockJsPDF = jsPDF as unknown as ReturnType<typeof vi.fn>
    const instance = MockJsPDF.mock.instances[0] as {
      text: ReturnType<typeof vi.fn>
      save: ReturnType<typeof vi.fn>
    }
    expect(instance.text).toHaveBeenCalledWith(
      expect.stringContaining('Total Hours: 0'),
      14,
      108,
    )
    expect(instance.save).toHaveBeenCalledOnce()
  })

  it('handles unknown projectId by falling back to the raw projectId string', () => {
    const entriesWithUnknownProject: TimeEntry[] = [
      {
        id: 'e3',
        projectId: 'unknown-id',
        date: '2026-03-05T00:00:00Z',
        hours: 2,
        description: null,
        isBillable: false,
        timerStart: null,
        ownerId: 'u1',
        createdOn: '2026-03-05',
      },
    ]
    exportTimesheetPdf({
      entries: entriesWithUnknownProject,
      projects: MOCK_PROJECTS,
      periodLabel: 'March 2026',
      employeeName: 'Bob',
    })
    expect(autoTable).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        body: [['2026-03-05', 'unknown-id', '2', 'No', '']],
      }),
    )
  })
})
