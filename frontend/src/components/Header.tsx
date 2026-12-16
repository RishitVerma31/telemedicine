import { Link } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../hooks/useRedux'
import { logout } from '../store/slices/authSlice'

const Header = () => {
  const dispatch = useAppDispatch()
  const { isAuthenticated, user } = useAppSelector((state) => state.auth)

  const handleLogout = () => {
    dispatch(logout())
  }

  return (
    <header className="bg-white shadow-md">
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-primary-600">
            TeleMed
          </Link>

          <div className="flex items-center space-x-6">
            <Link to="/doctors" className="text-gray-700 hover:text-primary-600">
              Find Doctors
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/patient/appointments" className="text-gray-700 hover:text-primary-600">
                  {user?.role === 'doctor' ? 'Appointments' : 'My Appointments'}
                </Link>
                {user?.role !== 'doctor' && (
                  <Link to="/patient/health-records" className="text-gray-700 hover:text-primary-600">
                    Health Records
                  </Link>
                )}
                <Link to="/dashboard" className="text-gray-700 hover:text-primary-600">
                  {user?.role === 'doctor' ? 'Doctor Dashboard' : 'Dashboard'}
                </Link>
                <span className="text-gray-600">
                  Hello, {user?.role === 'doctor' ? `Dr. ${user?.name}` : user?.name}
                </span>
                <button
                  onClick={handleLogout}
                  className="btn-primary"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-700 hover:text-primary-600">
                  Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  )
}

export default Header
