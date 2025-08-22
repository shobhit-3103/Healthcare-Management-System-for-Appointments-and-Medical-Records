import React from 'react';
import { LogOut, User, UserCheck, Users, Heart } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const Navbar: React.FC = () => {
  const { user, signOut } = useAuth();

  const getRoleIcon = () => {
    switch (user?.role) {
      case 'patient':
        return <User className="w-5 h-5" />;
      case 'doctor':
        return <UserCheck className="w-5 h-5" />;
      case 'receptionist':
        return <Users className="w-5 h-5" />;
      case 'admin':
        return <Heart className="w-5 h-5" />;
      default:
        return <User className="w-5 h-5" />;
    }
  };

  const getRoleLabel = () => {
    switch (user?.role) {
      case 'patient':
        return 'Patient';
      case 'doctor':
        return 'Doctor';
      case 'receptionist':
        return 'Receptionist';
      case 'admin':
        return 'Administrator';
      default:
        return 'User';
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-lg">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Healthcare Management</h1>
              <p className="text-sm text-gray-500">System</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 px-3 py-2 bg-gray-50 rounded-lg">
              {getRoleIcon()}
              <span className="text-sm font-medium text-gray-700">{getRoleLabel()}</span>
            </div>
            <button
              onClick={signOut}
              className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;