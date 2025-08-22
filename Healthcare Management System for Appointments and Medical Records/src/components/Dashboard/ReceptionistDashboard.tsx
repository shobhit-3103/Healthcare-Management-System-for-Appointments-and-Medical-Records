import React, { useState, useEffect } from 'react';
import { supabase, Appointment, Patient, Doctor, Billing } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Calendar, 
  Clock, 
  Users, 
  UserPlus,
  Phone,
  CreditCard,
  Search,
  Filter,
  Plus,
  Edit,
  CheckCircle,
  AlertCircle,
  XCircle,
  User,
  Activity,
  DollarSign,
  FileText
} from 'lucide-react';

const ReceptionistDashboard: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [bills, setBills] = useState<Billing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedView, setSelectedView] = useState<'appointments' | 'patients' | 'billing'>('appointments');
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [stats, setStats] = useState({
    todayAppointments: 0,
    totalPatients: 0,
    pendingBills: 0,
    completedToday: 0
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      // Fetch all appointments
      const { data: appointmentsData } = await supabase
        .from('appointments')
        .select(`
          *,
          patient:users!appointments_patient_id_fkey(
            id,
            email,
            patients(*)
          ),
          doctor:users!appointments_doctor_id_fkey(
            id,
            email,
            doctors(*)
          )
        `)
        .order('appointment_date', { ascending: true });

      // Filter today's appointments
      const todayAppts = appointmentsData?.filter(apt => apt.appointment_date === today) || [];

      // Fetch all patients
      const { data: patientsData } = await supabase
        .from('patients')
        .select(`
          *,
          user:users(*)
        `)
        .order('created_at', { ascending: false });

      // Fetch all doctors
      const { data: doctorsData } = await supabase
        .from('doctors')
        .select(`
          *,
          department:departments(*)
        `)
        .eq('is_active', true);

      // Fetch billing information
      const { data: billsData } = await supabase
        .from('billing')
        .select(`
          *,
          patient:users!billing_patient_id_fkey(
            id,
            email,
            patients(*)
          )
        `)
        .order('bill_date', { ascending: false });

      setAppointments(appointmentsData || []);
      setTodayAppointments(todayAppts);
      setPatients(patientsData || []);
      setDoctors(doctorsData || []);
      setBills(billsData || []);

      // Calculate stats
      const completedToday = todayAppts.filter(apt => apt.status === 'completed').length;
      const pendingBills = billsData?.filter(bill => bill.payment_status === 'pending').length || 0;

      setStats({
        todayAppointments: todayAppts.length,
        totalPatients: patientsData?.length || 0,
        pendingBills,
        completedToday
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateAppointmentStatus = async (appointmentId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status })
        .eq('id', appointmentId);

      if (error) throw error;
      fetchData();
    } catch (error) {
      console.error('Error updating appointment status:', error);
    }
  };

  const createAppointment = async (appointmentData: any) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .insert([{
          ...appointmentData,
          created_by: user?.id
        }]);

      if (error) throw error;
      fetchData();
      setShowAppointmentForm(false);
    } catch (error) {
      console.error('Error creating appointment:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'scheduled':
        return <Clock className="w-4 h-4 text-blue-500" />;
      case 'confirmed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'in_progress':
        return <Activity className="w-4 h-4 text-yellow-500" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'cancelled':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'no_show':
        return <AlertCircle className="w-4 h-4 text-orange-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'no_show':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredAppointments = appointments.filter(apt =>
    apt.patient?.patients?.[0]?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    apt.patient?.patients?.[0]?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    apt.doctor?.doctors?.[0]?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    apt.doctor?.doctors?.[0]?.last_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPatients = patients.filter(patient =>
    patient.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.user?.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Receptionist Dashboard</h1>
        <p className="text-gray-600 mt-2">Manage appointments, patients, and front desk operations</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Today's Appointments</p>
              <p className="text-2xl font-bold text-gray-900">{stats.todayAppointments}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Patients</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalPatients}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <CreditCard className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Bills</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pendingBills}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed Today</p>
              <p className="text-2xl font-bold text-gray-900">{stats.completedToday}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          {[
            { key: 'appointments', label: 'Appointments', icon: Calendar },
            { key: 'patients', label: 'Patients', icon: Users },
            { key: 'billing', label: 'Billing', icon: CreditCard }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setSelectedView(key as any)}
              className={`flex items-center space-x-2 px-4 py-2 border-b-2 font-medium transition-colors ${
                selectedView === key
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Search and Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-5 h-5 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder={`Search ${selectedView}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <button className="flex items-center space-x-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <Filter className="w-5 h-5" />
              <span>Filter</span>
            </button>
          </div>
          <div className="flex space-x-3">
            {selectedView === 'appointments' && (
              <button
                onClick={() => setShowAppointmentForm(true)}
                className="flex items-center space-x-2 px-4 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span>New Appointment</span>
              </button>
            )}
            {selectedView === 'patients' && (
              <button className="flex items-center space-x-2 px-4 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors">
                <UserPlus className="w-5 h-5" />
                <span>Register Patient</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content based on selected view */}
      {selectedView === 'appointments' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Appointments Management</h2>
          <div className="space-y-4">
            {filteredAppointments.map((appointment) => (
              <div key={appointment.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {appointment.patient?.patients?.[0]?.first_name} {appointment.patient?.patients?.[0]?.last_name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      with Dr. {appointment.doctor?.doctors?.[0]?.first_name} {appointment.doctor?.doctors?.[0]?.last_name}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-4 h-4" />
                        <span>{new Date(appointment.appointment_date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>{appointment.appointment_time}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(appointment.status)}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                      {appointment.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {appointment.reason && (
                  <p className="text-sm text-gray-600 mb-3">
                    <strong>Reason:</strong> {appointment.reason}
                  </p>
                )}

                <div className="flex space-x-2">
                  {appointment.status === 'scheduled' && (
                    <>
                      <button
                        onClick={() => updateAppointmentStatus(appointment.id, 'confirmed')}
                        className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => updateAppointmentStatus(appointment.id, 'cancelled')}
                        className="px-3 py-1 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200 transition-colors"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  <button className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors">
                    <Edit className="w-3 h-3 inline mr-1" />
                    Edit
                  </button>
                  <button className="px-3 py-1 text-xs bg-gray-100 text-gray-800 rounded hover:bg-gray-200 transition-colors">
                    <Phone className="w-3 h-3 inline mr-1" />
                    Call Patient
                  </button>
                </div>
              </div>
            ))}
            {filteredAppointments.length === 0 && (
              <p className="text-center text-gray-500 py-8">No appointments found</p>
            )}
          </div>
        </div>
      )}

      {selectedView === 'patients' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Patient Management</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPatients.map((patient) => (
              <div key={patient.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start space-x-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">
                      {patient.first_name} {patient.last_name}
                    </h3>
                    <p className="text-sm text-gray-600">{patient.user?.email}</p>
                    <p className="text-sm text-gray-600">{patient.phone}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <span className="text-xs text-gray-500">
                        DOB: {new Date(patient.date_of_birth).toLocaleDateString()}
                      </span>
                      {patient.blood_group && (
                        <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                          {patient.blood_group}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex space-x-2">
                  <button className="flex-1 px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors">
                    View Profile
                  </button>
                  <button className="flex-1 px-3 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors">
                    Book Appointment
                  </button>
                </div>
              </div>
            ))}
            {filteredPatients.length === 0 && (
              <p className="col-span-full text-center text-gray-500 py-8">No patients found</p>
            )}
          </div>
        </div>
      )}

      {selectedView === 'billing' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Billing Management</h2>
          <div className="space-y-4">
            {bills.map((bill) => (
              <div key={bill.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {bill.patient?.patients?.[0]?.first_name} {bill.patient?.patients?.[0]?.last_name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Bill Date: {new Date(bill.bill_date).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-600">
                      Due Date: {new Date(bill.due_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">${bill.total_amount.toFixed(2)}</p>
                    <p className="text-sm text-gray-600">Paid: ${bill.paid_amount.toFixed(2)}</p>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      bill.payment_status === 'paid' 
                        ? 'bg-green-100 text-green-800'
                        : bill.payment_status === 'overdue'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {bill.payment_status}
                    </span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors">
                    <FileText className="w-3 h-3 inline mr-1" />
                    View Details
                  </button>
                  <button className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors">
                    <DollarSign className="w-3 h-3 inline mr-1" />
                    Record Payment
                  </button>
                </div>
              </div>
            ))}
            {bills.length === 0 && (
              <p className="text-center text-gray-500 py-8">No billing records found</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceptionistDashboard;