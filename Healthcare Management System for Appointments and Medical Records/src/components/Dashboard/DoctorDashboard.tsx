import React, { useState, useEffect } from 'react';
import { supabase, Appointment, MedicalRecord, Patient, Prescription } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Calendar, 
  Clock, 
  Users, 
  FileText,
  Pill,
  Activity,
  CheckCircle,
  AlertCircle,
  XCircle,
  User,
  Phone,
  Heart,
  Stethoscope,
  Plus,
  Edit,
  Save,
  X
} from 'lucide-react';

const DoctorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [stats, setStats] = useState({
    todayAppointments: 0,
    totalPatients: 0,
    completedToday: 0,
    pendingRecords: 0
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      // Fetch doctor's appointments
      const { data: appointmentsData } = await supabase
        .from('appointments')
        .select(`
          *,
          patient:users!appointments_patient_id_fkey(
            id,
            email,
            patients(*)
          )
        `)
        .eq('doctor_id', user?.id)
        .order('appointment_date', { ascending: true });

      // Filter today's appointments
      const todayAppts = appointmentsData?.filter(apt => apt.appointment_date === today) || [];

      // Fetch medical records created by this doctor
      const { data: recordsData } = await supabase
        .from('medical_records')
        .select(`
          *,
          patient:users!medical_records_patient_id_fkey(
            id,
            email,
            patients(*)
          )
        `)
        .eq('doctor_id', user?.id)
        .order('visit_date', { ascending: false });

      // Get unique patients
      const uniquePatients = appointmentsData?.reduce((acc: any[], apt) => {
        if (apt.patient && !acc.find(p => p.id === apt.patient.id)) {
          acc.push(apt.patient);
        }
        return acc;
      }, []) || [];

      setAppointments(appointmentsData || []);
      setTodayAppointments(todayAppts);
      setMedicalRecords(recordsData || []);
      setPatients(uniquePatients);

      // Calculate stats
      const completedToday = todayAppts.filter(apt => apt.status === 'completed').length;
      const pendingRecords = todayAppts.filter(apt => 
        apt.status === 'completed' && 
        !recordsData?.find(record => record.appointment_id === apt.id)
      ).length;

      setStats({
        todayAppointments: todayAppts.length,
        totalPatients: uniquePatients.length,
        completedToday,
        pendingRecords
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

  const createMedicalRecord = async (recordData: any) => {
    try {
      const { error } = await supabase
        .from('medical_records')
        .insert([{
          ...recordData,
          doctor_id: user?.id
        }]);

      if (error) throw error;
      fetchData();
      setShowRecordForm(false);
      setSelectedAppointment(null);
    } catch (error) {
      console.error('Error creating medical record:', error);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Doctor Dashboard</h1>
        <p className="text-gray-600 mt-2">Manage your appointments and patient records</p>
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
            <div className="p-2 bg-purple-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed Today</p>
              <p className="text-2xl font-bold text-gray-900">{stats.completedToday}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <FileText className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Records</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pendingRecords}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Today's Schedule */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Today's Schedule</h2>
            <div className="space-y-4">
              {todayAppointments.map((appointment) => (
                <div key={appointment.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {appointment.patient?.patients?.[0]?.first_name} {appointment.patient?.patients?.[0]?.last_name}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{appointment.appointment_time}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Stethoscope className="w-4 h-4" />
                          <span>{appointment.appointment_type}</span>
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
                      <button
                        onClick={() => updateAppointmentStatus(appointment.id, 'confirmed')}
                        className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                      >
                        Confirm
                      </button>
                    )}
                    {appointment.status === 'confirmed' && (
                      <button
                        onClick={() => updateAppointmentStatus(appointment.id, 'in_progress')}
                        className="px-3 py-1 text-xs bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200 transition-colors"
                      >
                        Start
                      </button>
                    )}
                    {appointment.status === 'in_progress' && (
                      <>
                        <button
                          onClick={() => updateAppointmentStatus(appointment.id, 'completed')}
                          className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => {
                            setSelectedAppointment(appointment);
                            setShowRecordForm(true);
                          }}
                          className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors"
                        >
                          Add Record
                        </button>
                      </>
                    )}
                    {appointment.status === 'completed' && (
                      <button
                        onClick={() => {
                          setSelectedAppointment(appointment);
                          setShowRecordForm(true);
                        }}
                        className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors"
                      >
                        View/Edit Record
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {todayAppointments.length === 0 && (
                <p className="text-center text-gray-500 py-8">No appointments scheduled for today</p>
              )}
            </div>
          </div>

          {/* Recent Medical Records */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Recent Medical Records</h2>
            <div className="space-y-4">
              {medicalRecords.slice(0, 5).map((record) => (
                <div key={record.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {record.patient?.patients?.[0]?.first_name} {record.patient?.patients?.[0]?.last_name}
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
                <p className="text-center text-gray-500 py-8">No medical records created yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button className="w-full flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <Plus className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-700">Add Medical Record</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <Pill className="w-5 h-5 text-purple-600" />
                <span className="font-medium text-gray-700">Prescribe Medication</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <Calendar className="w-5 h-5 text-blue-600" />
                <span className="font-medium text-gray-700">View Schedule</span>
              </button>
            </div>
          </div>

          {/* Patient Summary */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Patients</h3>
            <div className="space-y-3">
              {patients.slice(0, 5).map((patient) => (
                <div key={patient.id} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {patient.patients?.[0]?.first_name} {patient.patients?.[0]?.last_name}
                    </p>
                    <p className="text-xs text-gray-600">{patient.email}</p>
                  </div>
                </div>
              ))}
              {patients.length === 0 && (
                <p className="text-sm text-gray-500 text-center">No patients yet</p>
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

      {/* Medical Record Form Modal */}
      {showRecordForm && selectedAppointment && (
        <MedicalRecordModal
          appointment={selectedAppointment}
          onSave={createMedicalRecord}
          onClose={() => {
            setShowRecordForm(false);
            setSelectedAppointment(null);
          }}
        />
      )}
    </div>
  );
};

const MedicalRecordModal: React.FC<{
  appointment: Appointment;
  onSave: (recordData: any) => void;
  onClose: () => void;
}> = ({ appointment, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    chief_complaint: '',
    diagnosis: '',
    treatment_plan: '',
    examination_notes: '',
    symptoms: [] as string[],
    vital_signs: {
      temperature: '',
      blood_pressure: '',
      heart_rate: '',
      respiratory_rate: '',
      oxygen_saturation: ''
    },
    follow_up_required: false,
    follow_up_date: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      patient_id: appointment.patient_id,
      appointment_id: appointment.id,
      visit_date: appointment.appointment_date
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Medical Record</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-900">
              Patient: {appointment.patient?.patients?.[0]?.first_name} {appointment.patient?.patients?.[0]?.last_name}
            </h3>
            <p className="text-sm text-gray-600">
              Date: {new Date(appointment.appointment_date).toLocaleDateString()} at {appointment.appointment_time}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chief Complaint
                </label>
                <textarea
                  rows={3}
                  value={formData.chief_complaint}
                  onChange={(e) => setFormData({...formData, chief_complaint: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Patient's main concern or reason for visit..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Diagnosis
                </label>
                <textarea
                  rows={3}
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({...formData, diagnosis: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Medical diagnosis..."
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Treatment Plan
              </label>
              <textarea
                rows={4}
                value={formData.treatment_plan}
                onChange={(e) => setFormData({...formData, treatment_plan: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Recommended treatment and care plan..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Examination Notes
              </label>
              <textarea
                rows={4}
                value={formData.examination_notes}
                onChange={(e) => setFormData({...formData, examination_notes: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Physical examination findings and observations..."
              />
            </div>

            {/* Vital Signs */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Vital Signs</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Temperature (°F)
                  </label>
                  <input
                    type="text"
                    value={formData.vital_signs.temperature}
                    onChange={(e) => setFormData({
                      ...formData,
                      vital_signs: {...formData.vital_signs, temperature: e.target.value}
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="98.6"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Blood Pressure
                  </label>
                  <input
                    type="text"
                    value={formData.vital_signs.blood_pressure}
                    onChange={(e) => setFormData({
                      ...formData,
                      vital_signs: {...formData.vital_signs, blood_pressure: e.target.value}
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="120/80"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Heart Rate (bpm)
                  </label>
                  <input
                    type="text"
                    value={formData.vital_signs.heart_rate}
                    onChange={(e) => setFormData({
                      ...formData,
                      vital_signs: {...formData.vital_signs, heart_rate: e.target.value}
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="72"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Respiratory Rate
                  </label>
                  <input
                    type="text"
                    value={formData.vital_signs.respiratory_rate}
                    onChange={(e) => setFormData({
                      ...formData,
                      vital_signs: {...formData.vital_signs, respiratory_rate: e.target.value}
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="16"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    O2 Saturation (%)
                  </label>
                  <input
                    type="text"
                    value={formData.vital_signs.oxygen_saturation}
                    onChange={(e) => setFormData({
                      ...formData,
                      vital_signs: {...formData.vital_signs, oxygen_saturation: e.target.value}
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="98"
                  />
                </div>
              </div>
            </div>

            {/* Follow-up */}
            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.follow_up_required}
                  onChange={(e) => setFormData({...formData, follow_up_required: e.target.checked})}
                  className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <span className="ml-2 text-sm font-medium text-gray-700">Follow-up required</span>
              </label>
              {formData.follow_up_required && (
                <input
                  type="date"
                  value={formData.follow_up_date}
                  onChange={(e) => setFormData({...formData, follow_up_date: e.target.value})}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              )}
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
                className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Save Record
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;