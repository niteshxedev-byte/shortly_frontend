import { useEffect } from "react"
import { Route, Routes } from "react-router-dom"
import { ReactLenis } from "lenis/react"
import 'lenis/dist/lenis.css'
import Index from "./pages/Index.jsx"
import Login from "./pages/Login.jsx"
import Register from "./pages/Register.jsx"
import Dashboard from "./pages/Dashboard.jsx"
import ProtectedRoute from "./components/ProtectedRoute.jsx"

const App = () => {
  // Ping backend root route on app load so cold/sleeping hosts wake up early
  useEffect(() => {
    const controller = new AbortController()
    const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "")

    fetch(`${apiUrl}/`, { signal: controller.signal }).catch(() => {})

    return () => controller.abort()
  }, [])

  return (
    <ReactLenis root>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </ReactLenis>
  )
}

export default App

