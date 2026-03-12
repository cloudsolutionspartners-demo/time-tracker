import { useState } from 'react'
import type { Project } from '../types/DataverseTypes'
import type { UseTimerResult } from '../hooks/useTimer'
import { formatElapsed } from '../utils/formatters'

interface TimerWidgetProps {
  timer: UseTimerResult
  activeProjects: Project[]
  onTimerStop: () => void
}

export function TimerWidget({ timer, activeProjects, onTimerStop }: TimerWidgetProps) {
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [isBillable, setIsBillable] = useState(true)
  const [description, setDescription] = useState('')
  const [acting, setActing] = useState(false)

  const activeProjectName = timer.activeEntry
    ? (activeProjects.find((p) => p.id === timer.activeEntry!.projectId)?.name ?? 'Unknown Project')
    : null

  async function handleStart() {
    if (!selectedProjectId) return
    setActing(true)
    try {
      await timer.start(selectedProjectId, isBillable)
    } finally {
      setActing(false)
    }
  }

  async function handleStop() {
    setActing(true)
    try {
      await timer.stop(description)
      setDescription('')
      onTimerStop()
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="timer-widget">
      <h2 className="timer-title">Timer</h2>

      {timer.error && <div className="timer-error">{timer.error}</div>}

      {!timer.isRunning ? (
        <div className="timer-stopped">
          {activeProjects.length === 0 ? (
            <p className="timer-no-projects">Create a project first</p>
          ) : (
            <>
              <div className="timer-controls">
                <select
                  className="timer-project-select"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  disabled={acting}
                >
                  <option value="">Select a project...</option>
                  {activeProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <label className="timer-billable-label">
                  <input
                    type="checkbox"
                    checked={isBillable}
                    onChange={(e) => setIsBillable(e.target.checked)}
                    disabled={acting}
                  />
                  Billable
                </label>

                <button
                  className="btn-primary timer-start-btn"
                  onClick={handleStart}
                  disabled={acting || !selectedProjectId}
                >
                  {acting ? 'Starting...' : 'Start Timer'}
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="timer-running">
          <div className="timer-project-name">{activeProjectName}</div>
          <div className="timer-elapsed">{formatElapsed(timer.elapsedSeconds)}</div>

          <div className="timer-stop-controls">
            <input
              type="text"
              className="timer-description-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
              disabled={acting}
            />
            <button
              className="btn-danger timer-stop-btn"
              onClick={handleStop}
              disabled={acting}
            >
              {acting ? 'Stopping...' : 'Stop Timer'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
