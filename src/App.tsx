import { createHashRouter, RouterProvider } from 'react-router-dom'
import './App.css'
import { AppShell } from './components/AppShell'
import HomePage from './pages/HomePage'
import DashboardPage from './pages/DashboardPage'
import ProjectsPage from './pages/ProjectsPage'
import TimeEntryPage from './pages/TimeEntryPage'
import TimesheetPage from './pages/TimesheetPage'
import ApprovalPage from './pages/ApprovalPage'
import ExportPage from './pages/ExportPage'

const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/time', element: <TimeEntryPage /> },
      { path: '/projects', element: <ProjectsPage /> },
      { path: '/timesheets', element: <TimesheetPage /> },
      { path: '/approvals', element: <ApprovalPage /> },
      { path: '/export', element: <ExportPage /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
