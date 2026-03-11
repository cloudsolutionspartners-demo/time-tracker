import { createHashRouter, RouterProvider } from 'react-router-dom'
import './App.css'
import { AppShell } from './components/AppShell'
import HomePage from './pages/HomePage'
import ProjectsPage from './pages/ProjectsPage'

const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/projects', element: <ProjectsPage /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
