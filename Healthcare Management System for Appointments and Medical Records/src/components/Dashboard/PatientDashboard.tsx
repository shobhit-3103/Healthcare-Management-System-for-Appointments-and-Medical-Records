import React, { useState, useEffect } from 'react';
import { supabase, Appointment, Doctor, MedicalRecord, Prescription, Billing } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Calendar, 
  Clock, 
  User, 
  Phone,
  MapPin,
  FileText,
  Pill,
  CreditCard,
  Plus,
  CheckCircle,
  AlertCircle,
  XCircle,
  Heart,
  Activity,
  Stethoscope,
  Search,
  Filter
} from 'lucide-react';

const PatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [bills, setBills] = useState<Billing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch patient's appointments
      const { data: appointmentsData } = await supabase
        .from('appointments')
        .select(`
          *,
          doctor:users!appointments_doctor_id_fkey(
            id,
            email,
            doctors(*)
          )
        `)
        .eq('patient_id', user?.id)
        .order('appointment_date', { ascending: true });

      // Fetch available doctors
      const { data: doctorsData } = await supabase
        .from('doctors')
        .select(`
          *,
          department:departments(*)
        `)
        .eq('is_active', true);

      // Fetch medical records
      const { data: recordsData } = await supabase
        .from('medical_records')
        .select(`
          *,
          doctor:users!medical_records_doctor_id_fkey(
            id,
            email,
            doctors(*)
          )
        `)
        .eq('patient_id', user?.id)
        .order('visit_date', { ascending: false });

      // Fetch prescriptions
      const { data: prescriptionsData } = await supabase
        .from('prescriptions')
        .select(`
          *,
          doctor:users!prescriptions_doctor_id_fkey(
            id,
            email,
            doctors(*)
          )
        `)
        .eq('patient_id', user?.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      // Fetch bills
      const { data: billsData } = await supabase
        .from('billing')
        .select('*')
        .eq('patient_id', user?.id)
        .order('bill_date', { ascending: false });

      setAppointments(appointmentsData || []);
      setDoctors(doctorsData || []);
      setMedicalRecords(recordsData || []);
      setPrescriptions(prescriptionsData || []);
      setBills(billsData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const bookAppointment = async (doctorId: string, date: string, time: string, reason: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .insert([
          {
            patient_id: user?.id,
            doctor_id: doctorId,
            appointment_date: date,
            appointment_time: time,
            reason,
            status: 'scheduled',
            created_by: user?.id
          }
        ]);

      if (error) throw error;
      fetchData();
      setShowBookingForm(false);
    } catch (error) {
      console.error('Error booking appointment:', error);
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

  const filteredDoctors = doctors.filter(doctor =>
    doctor.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Patient Dashboard</h1>
        <p className="text-gray-600 mt-2">Manage your appointments and health records</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Upcoming</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {appointments.filter(apt => apt.status === 'scheduled' || apt.status === 'confirmed').length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <FileText className="w-6 h-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Records</p>
                  <p className="text-2xl font-bold text-gray-900">{medicalRecords.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Pill className="w-6 h-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Prescriptions</p>
                  <p className="text-2xl font-bold text-gray-900">{prescriptions.length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Appointments Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">My Appointments</h2>
              <button
                onClick={() => setShowBookingForm(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Book Appointment</span>
              </button>
            </div>

            <div className="space-y-4">
              {appointments.slice(0, 5).map((appointment) => (
                <div key={appointment.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        Dr. {appointment.doctor?.doctors?.[0]?.first_name} {appointment.doctor?.doctors?.[0]?.last_name}
                      </h3>
                      <p className="text-sm text-gray-600">{appointment.doctor?.doctors?.[0]?.specialization}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(appointment.status)}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                        {appointment.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-3">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-600">
                        {new Date(appointment.appointment_date).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-600">{appointment.appointment_time}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Stethoscope className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-600">{appointment.appointment_type}</span>
                    </div>
                  </div>

                  {appointment.reason && (
                    <p className="text-sm text-gray-600 mb-3">
                      <strong>Reason:</strong> {appointment.reason}
                    </p>
                  )}
                </div>
              ))}
              {appointments.length === 0 && (
                <p className="text-center text-gray-500 py-8">No appointments scheduled</p>
              )}
            </div>
          </div>

          {/* Medical Records */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Recent Medical Records</h2>
            <div className="space-y-4">
              {medicalRecords.slice(0, 3).map((record) => (
                <div key={record.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        Dr. {record.doctor?.doctors?.[0]?.first_name} {record.doctor?.doctors?.[0]?.last_name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {new Date(record.visit_date).toLocaleDateString()}
                      </p>
                    </div>
                    <FileText className="w-5 h-5 text-blue-500" />
                  </div>
                  
                  {record.diagnosis && (
                    <div className="mb-2">
                      <p className="text-sm font-medium text-gray-700">Diagnosis:</p>
                      <p className="text-sm text-gray-600">{record.diagnosis}</p>
                    </div>
                  )}
                  
                  {record.treatment_plan && (
                    <div>
                      <p className="text-sm font-medium text-gray-700">Treatment:</p>
                      <p className="text-sm text-gray-600">{record.treatment_plan}</p>
                    </div>
                  )}
                </div>
              ))}
              {medicalRecords.length === 0 && (
                <p className="text-center text-gray-500 py-8">No medical records available</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Profile Completion */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900">Complete Your Profile</h3>
              <p className="text-sm text-gray-600 mt-1">
                Add your medical history and emergency contacts
              </p>
              <button className="mt-3 w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors">
                Update Profile
              </button>
            </div>
          </div>

          {/* Active Prescriptions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Prescriptions</h3>
            <div className="space-y-3">
              {prescriptions.slice(0, 3).map((prescription) => (
                <div key={prescription.id} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg">
                  <Pill className="w-5 h-5 text-purple-500 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{prescription.medication_name}</p>
                    <p className="text-xs text-gray-600">{prescription.dosage} - {prescription.frequency}</p>
                    <p className="text-xs text-gray-500">Duration: {prescription.duration}</p>
                  </div>
                </div>
              ))}
              {prescriptions.length === 0 && (
                <p className="text-sm text-gray-500 text-center">No active prescriptions</p>
              )}
            </div>
          </div>

          {/* Pending Bills */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Pending Bills</h3>
            <div className="space-y-3">
              {bills.filter(bill => bill.payment_status !== 'paid').slice(0, 3).map((bill) => (
                <div key={bill.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      ${bill.total_amount.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-600">
                      Due: {new Date(bill.due_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CreditCard className="w-4 h-4 text-orange-500" />
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      bill.payment_status === 'overdue' 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {bill.payment_status}
                    </span>
                  </div>
                </div>
              ))}
              {bills.filter(bill => bill.payment_status !== 'paid').length === 0 && (
                <p className="text-sm text-gray-500 text-center">No pending bills</p>
              )}
            </div>
          </div>

          {/* Emergency Contacts */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Emergency</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <Heart className="w-5 h-5 text-red-500" />
                <div>
                  <p className="text-sm font-medium text-red-900">Emergency Services</p>
                  <p className="text-sm text-red-700">Call 911</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Phone className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="text-sm font-medium text-blue-900">Hospital Reception</p>
                  <p className="text-sm text-blue-700">(555) 123-4567</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Book Appointment Modal */}
      {showBookingForm && (
        <AppointmentBookingModal
          doctors={filteredDoctors}
          onBook={bookAppointment}
          onClose={() => setShowBookingForm(false)}
        />
      )}
    </div>
  );
};

const AppointmentBookingModal: React.FC<{
  doctors: Doctor[];
  onBook: (doctorId: string, date: string, time: string, reason: string) => void;
  onClose: () => void;
}> = ({ doctors, onBook, onClose }) => {
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredDoctors = doctors.filter(doctor =>
    doctor.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDoctor && date && time) {
      onBook(selectedDoctor, date, time, reason);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Book Appointment</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <XCircle className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Doctor Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Doctors
              </label>
              <div className="relative">
                <Search className="w-5 h-5 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search by name or specialization..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Doctor Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Doctor *
              </label>
              <div className="max-h-48 overflow-y-auto border border-gray-300 rounded-lg">
                {filteredDoctors.map((doctor) => (
                  <label
                    key={doctor.id}
                    className={`flex items-center p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 ${
                      selectedDoctor === doctor.user_id ? 'bg-blue-50 border-blue-200' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      value={doctor.user_id}
                      checked={selectedDoctor === doctor.user_id}
                      onChange={(e) => setSelectedDoctor(e.target.value)}
                      className="sr-only"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        Dr. {doctor.first_name} {doctor.last_name}
                      </p>
                      <p className="text-sm text-gray-600">{doctor.specialization}</p>
                      <p className="text-sm text-gray-500">
                        Fee: ${doctor.consultation_fee} | Experience: {doctor.experience_years} years
                      </p>
                    </div>
                    {selectedDoctor === doctor.user_id && (
                      <CheckCircle className="w-5 h-5 text-blue-500" />
                    )}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Time *
                </label>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Visit
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe your symptoms or reason for the appointment..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex space-x-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedDoctor || !date || !time}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Book Appointment
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;