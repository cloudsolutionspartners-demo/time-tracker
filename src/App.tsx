import { createHashRouter, RouterProvider } from 'react-router-dom'
import './App.css'
import { AppShell } from './components/AppShell'
import HomePage from './pages/HomePage'
import ProjectsPage from './pages/ProjectsPage'
import TimeEntryPage from './pages/TimeEntryPage'

const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/time', element: <TimeEntryPage /> },
      { path: '/projects', element: <ProjectsPage /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
