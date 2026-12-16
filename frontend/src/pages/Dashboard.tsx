import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../hooks/useRedux'
import { getMyAppointments } from '../store/slices/appointmentSlice'
import { FaCalendarAlt, FaUserMd, FaFileAlt, FaClock } from 'react-icons/fa'
import DoctorDashboard from './DoctorDashboard'
import api from '../services/api'

const Dashboard = () => {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const { appointments, loading } = useAppSelector((state) => state.appointment)
  const [recordsCount, setRecordsCount] = useState(0)

  useEffect(() => {
    if (user?.role !== 'doctor') {
      dispatch(getMyAppointments())
      api
        .get('/health-records')
        .then((res) => setRecordsCount(res.data?.data?.length || 0))
        .catch(() => {})
    }
  }, [dispatch, user?.role])

  if (user?.role === 'doctor') {
    return <DoctorDashboard />
  }

  const upcomingAppointments = appointments.filter(
    (apt) =>
      new Date(apt.scheduledAt) > new Date() &&
      ['confirmed', 'pending', 'in_progress'].includes(apt.status)
  )

  const pastAppointments = appointments.filter(
    (apt) => apt.status === 'completed' || new Date(apt.scheduledAt) < new Date()
  )

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600 mt-2">
            Here's your health dashboard overview
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center">
              <div className="p-3 bg-primary-100 rounded-lg">
                <FaCalendarAlt className="text-2xl text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Upcoming</p>
                <p className="text-2xl font-bold">{upcomingAppointments.length}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <FaUserMd className="text-2xl text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Visits</p>
                <p className="text-2xl font-bold">{pastAppointments.length}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <FaFileAlt className="text-2xl text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Records</p>
                <p className="text-2xl font-bold">{recordsCount}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <FaClock className="text-2xl text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold">
                  {appointments.filter((a) => a.status === 'pending').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link to="/patient/doctors" className="card hover:shadow-lg transition-shadow">
            <div className="text-center">
              <div className="text-4xl mb-4">🔍</div>
              <h3 className="text-xl font-semibold mb-2">Find a Doctor</h3>
              <p className="text-gray-600">Search and book appointments</p>
            </div>
          </Link>

          <Link to="/patient/appointments" className="card hover:shadow-lg transition-shadow">
            <div className="text-center">
              <div className="text-4xl mb-4">📅</div>
              <h3 className="text-xl font-semibold mb-2">My Appointments</h3>
              <p className="text-gray-600">View and manage bookings</p>
            </div>
          </Link>

          <Link to="/patient/health-records" className="card hover:shadow-lg transition-shadow">
            <div className="text-center">
              <div className="text-4xl mb-4">📄</div>
              <h3 className="text-xl font-semibold mb-2">Health Records</h3>
              <p className="text-gray-600">Access your medical history</p>
            </div>
          </Link>
        </div>

        {/* Upcoming Appointments */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Upcoming Appointments</h2>
            <Link to="/patient/appointments" className="text-primary-600 hover:text-primary-700">
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            </div>
          ) : upcomingAppointments.length > 0 ? (
            <div className="space-y-4">
              {upcomingAppointments.slice(0, 3).map((appointment) => (
                <div
                  key={appointment._id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-primary-300 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                      <FaUserMd className="text-primary-600 text-xl" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">
                        Dr. {appointment.doctorId?.userId?.name || 'Doctor'}
                      </h3>
                      <p className="text-gray-600 text-sm">
                        {appointment.doctorId?.specializations?.join(', ') || 'General Physician'}
                      </p>
                      <p className="text-gray-500 text-sm mt-1">
                        {new Date(appointment.scheduledAt).toLocaleString('en-US', {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/patient/consultation/${appointment._id}`}
                    className="btn-primary"
                  >
                    Join
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📅</div>
              <h3 className="text-xl font-semibold mb-2">No Upcoming Appointments</h3>
              <p className="text-gray-600 mb-4">Book your first consultation with a doctor</p>
              <Link to="/patient/doctors" className="btn-primary inline-block">
                Find a Doctor
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
