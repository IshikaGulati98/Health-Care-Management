import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const links: Record<string, { label: string; href: string }[]> = {
    patient: [
      { label: 'Find Doctors', href: '/patient/search' },
      { label: 'My Appointments', href: '/patient/appointments' },
    ],
    doctor: [
      { label: 'My Schedule', href: '/doctor/appointments' },
    ],
    admin: [
      { label: 'Manage Doctors', href: '/admin/doctors' },
    ],
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
      <Link to="/" className="text-blue-600 font-semibold text-lg">
        HealthCare
      </Link>
      <div className="flex items-center gap-6">
        {user && links[user.role]?.map((l) => (
          <Link key={l.href} to={l.href}
            className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
            {l.label}
          </Link>
        ))}
        {user && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{user.name}</span>
            {/* Connect Google Calendar — patient and doctor */}
            {(user.role === 'patient' || user.role === 'doctor') && (
              <button
                onClick={async () => {
                  const res = await fetch('/api/auth/google/connect', {
                    headers: { Authorization: `Bearer ${localStorage.getItem('healthcare-auth') ? JSON.parse(localStorage.getItem('healthcare-auth')!).state.token : ''}` }
                  });
                  const data = await res.json();
                  window.location.href = data.data.url;
                }}
                className="text-xs border border-blue-300 text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-50">
                📅 Connect Calendar
              </button>
            )}
            <button onClick={handleLogout}
              className="text-sm text-red-500 hover:text-red-700">
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
