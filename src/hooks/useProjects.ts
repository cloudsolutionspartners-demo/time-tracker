import { useState, useEffect, useCallback } from 'react'
import type { Project } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'

export interface UseProjectsResult {
  projects: Project[]
  activeProjects: Project[]
  loading: boolean
  error: string | null
  createProject: (data: Omit<Project, 'id' | 'createdOn'>) => Promise<void>
  updateProject: (id: string, data: Partial<Project>) => Promise<void>
  archiveProject: (id: string) => Promise<void>
  refresh: () => void
}

export function useProjects(): UseProjectsResult {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function fetchProjects() {
      setLoading(true)
      setError(null)
      try {
        const result = await DataverseService.getProjects()
        if (cancelled) return
        setProjects(result.value)
      } catch (err) {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
        setProjects([])
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchProjects()

    return () => {
      cancelled = true
    }
  }, [refreshToken])

  const refresh = useCallback(() => {
    setRefreshToken((t) => t + 1)
  }, [])

  const createProject = useCallback(
    async (data: Omit<Project, 'id' | 'createdOn'>) => {
      await DataverseService.createProject(data)
      setRefreshToken((t) => t + 1)
    },
    [],
  )

  const updateProject = useCallback(
    async (id: string, data: Partial<Project>) => {
      await DataverseService.updateProject(id, data)
      setRefreshToken((t) => t + 1)
    },
    [],
  )

  const archiveProject = useCallback(
    async (id: string) => {
      await DataverseService.updateProject(id, { isArchived: true })
      setRefreshToken((t) => t + 1)
    },
    [],
  )

  const activeProjects = projects.filter((p) => !p.isArchived)

  return {
    projects,
    activeProjects,
    loading,
    error,
    createProject,
    updateProject,
    archiveProject,
    refresh,
  }
}
