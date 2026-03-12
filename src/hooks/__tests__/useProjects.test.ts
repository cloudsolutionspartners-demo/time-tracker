import { renderHook, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useProjects } from '../useProjects'

// Mock DataverseService
vi.mock('../../services/DataverseService', () => ({
  DataverseService: {
    getProjects: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
  },
}))

import { DataverseService } from '../../services/DataverseService'

const mockGetProjects = vi.mocked(DataverseService.getProjects)
const mockCreateProject = vi.mocked(DataverseService.createProject)
const mockUpdateProject = vi.mocked(DataverseService.updateProject)

const MOCK_ACTIVE_PROJECT = {
  id: 'proj-1',
  name: 'Project Alpha',
  description: 'Active project',
  isBillable: true,
  isArchived: false,
  createdOn: '2026-01-01T00:00:00Z',
}

const MOCK_ARCHIVED_PROJECT = {
  id: 'proj-2',
  name: 'Project Beta',
  description: 'Archived project',
  isBillable: false,
  isArchived: true,
  createdOn: '2026-01-02T00:00:00Z',
}

describe('useProjects', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls DataverseService.getProjects() on mount', async () => {
    mockGetProjects.mockResolvedValue({ value: [MOCK_ACTIVE_PROJECT] })

    const { result } = renderHook(() => useProjects())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(mockGetProjects).toHaveBeenCalledTimes(1)
  })

  it('populates projects array from getProjects response', async () => {
    mockGetProjects.mockResolvedValue({ value: [MOCK_ACTIVE_PROJECT, MOCK_ARCHIVED_PROJECT] })

    const { result } = renderHook(() => useProjects())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.projects).toHaveLength(2)
    expect(result.current.projects[0]).toEqual(MOCK_ACTIVE_PROJECT)
  })

  it('activeProjects filters out archived projects', async () => {
    mockGetProjects.mockResolvedValue({ value: [MOCK_ACTIVE_PROJECT, MOCK_ARCHIVED_PROJECT] })

    const { result } = renderHook(() => useProjects())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.activeProjects).toHaveLength(1)
    expect(result.current.activeProjects[0].id).toBe('proj-1')
  })

  it('loading is true during fetch, false after', async () => {
    mockGetProjects.mockResolvedValue({ value: [] })

    const { result } = renderHook(() => useProjects())

    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))
  })

  it('error is set on fetch failure', async () => {
    mockGetProjects.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useProjects())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe('Network error')
    expect(result.current.projects).toEqual([])
  })

  it('createProject calls DataverseService.createProject with correct data', async () => {
    mockGetProjects.mockResolvedValue({ value: [] })
    mockCreateProject.mockResolvedValue(undefined)

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    const newProjectData = {
      name: 'New Project',
      description: 'Desc',
      isBillable: true,
      isArchived: false,
    }

    await act(async () => {
      await result.current.createProject(newProjectData)
    })

    expect(mockCreateProject).toHaveBeenCalledWith(newProjectData)
  })

  it('createProject triggers re-fetch after creation', async () => {
    mockGetProjects.mockResolvedValue({ value: [] })
    mockCreateProject.mockResolvedValue(undefined)

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.createProject({
        name: 'New',
        description: null,
        isBillable: false,
        isArchived: false,
      })
    })

    // getProjects should have been called twice: once on mount, once after create
    expect(mockGetProjects).toHaveBeenCalledTimes(2)
  })

  it('updateProject calls DataverseService.updateProject with id and partial data', async () => {
    mockGetProjects.mockResolvedValue({ value: [MOCK_ACTIVE_PROJECT] })
    mockUpdateProject.mockResolvedValue(undefined)

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.updateProject('proj-1', { name: 'Updated Name' })
    })

    expect(mockUpdateProject).toHaveBeenCalledWith('proj-1', { name: 'Updated Name' })
  })

  it('updateProject triggers re-fetch after update', async () => {
    mockGetProjects.mockResolvedValue({ value: [MOCK_ACTIVE_PROJECT] })
    mockUpdateProject.mockResolvedValue(undefined)

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.updateProject('proj-1', { name: 'Updated' })
    })

    expect(mockGetProjects).toHaveBeenCalledTimes(2)
  })

  it('archiveProject calls DataverseService.updateProject with { isArchived: true }', async () => {
    mockGetProjects.mockResolvedValue({ value: [MOCK_ACTIVE_PROJECT] })
    mockUpdateProject.mockResolvedValue(undefined)

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.archiveProject('proj-1')
    })

    expect(mockUpdateProject).toHaveBeenCalledWith('proj-1', { isArchived: true })
  })

  it('archiveProject triggers re-fetch after archiving', async () => {
    mockGetProjects.mockResolvedValue({ value: [MOCK_ACTIVE_PROJECT] })
    mockUpdateProject.mockResolvedValue(undefined)

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.archiveProject('proj-1')
    })

    expect(mockGetProjects).toHaveBeenCalledTimes(2)
  })

  it('refresh() causes re-fetch', async () => {
    mockGetProjects.mockResolvedValue({ value: [] })

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => {
      result.current.refresh()
    })

    await waitFor(() => expect(mockGetProjects).toHaveBeenCalledTimes(2))
  })
})
