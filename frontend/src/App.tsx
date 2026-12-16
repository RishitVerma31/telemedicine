import { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAppDispatch } from './hooks/useRedux'
import { loadUser } from './store/slices/authSlice'

// Pages
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import DoctorDashboard from './pages/DoctorDashboard'

// Patient Pages
import DoctorSearch from './pages/patient/DoctorSearch'
import DoctorProfile from './pages/patient/DoctorProfile'
import BookAppointment from './pages/patient/BookAppointment'
import MyAppointments from './pages/patient/MyAppointments'
import Consultation from './pages/patient/Consultation'
import HealthRecords from './pages/patient/HealthRecords'

// Components
import PrivateRoute from './components/PrivateRoute'
import Layout from './components/Layout'

function App() {
  const dispatch = useAppDispatch()

  useEffect(() => {
    // Load user from token if exists
    const token = localStorage.getItem('token')
    if (token) {
      dispatch(loadUser())
    }
  }, [dispatch])

  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          
          {/* Public Doctor Search */}
          <Route path="doctors" element={<DoctorSearch />} />
          <Route path="doctors/:id" element={<DoctorProfile />} />
          <Route path="patient/doctors" element={<DoctorSearch />} />
          
          {/* Protected Routes */}
          <Route element={<PrivateRoute />}>
            <Route path="dashboard" element={<Dashboard />} />
            
            {/* Patient & Shared Routes */}
            <Route path="patient/doctors/:doctorId" element={<DoctorProfile />} />
            <Route path="patient/book-appointment/:doctorId" element={<BookAppointment />} />
            <Route path="patient/appointments" element={<MyAppointments />} />
            <Route path="appointments" element={<MyAppointments />} />
            <Route path="patient/consultation/:appointmentId" element={<Consultation />} />
            <Route path="patient/health-records" element={<HealthRecords />} />
            <Route path="records" element={<HealthRecords />} />
            
            {/* Doctor Routes */}
            <Route path="doctor/dashboard" element={<DoctorDashboard />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}

export default App
