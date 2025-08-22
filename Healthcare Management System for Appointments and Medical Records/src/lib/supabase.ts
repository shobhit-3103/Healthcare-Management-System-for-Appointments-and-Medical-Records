import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

export type UserRole = 'patient' | 'doctor' | 'receptionist' | 'admin';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  description: string;
  head_doctor_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Patient {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  blood_group: string;
  allergies: string[];
  medical_conditions: string[];
  insurance_number: string;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  specialization: string;
  license_number: string;
  department_id?: string;
  phone: string;
  consultation_fee: number;
  experience_years: number;
  qualifications: string[];
  available_days: string[];
  available_hours_start: string;
  available_hours_end: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  department?: Department;
}

export interface Staff {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  department_id?: string;
  position: string;
  hire_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  department?: Department;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  appointment_type: 'consultation' | 'follow_up' | 'emergency' | 'routine_checkup';
  reason: string;
  notes: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  patient?: Patient;
  doctor?: Doctor;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  visit_date: string;
  chief_complaint: string;
  diagnosis: string;
  treatment_plan: string;
  vital_signs: Record<string, any>;
  symptoms: string[];
  examination_notes: string;
  follow_up_required: boolean;
  follow_up_date?: string;
  created_at: string;
  updated_at: string;
  patient?: Patient;
  doctor?: Doctor;
  appointment?: Appointment;
}

export interface Prescription {
  id: string;
  medical_record_id: string;
  patient_id: string;
  doctor_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  quantity: number;
  refills_allowed: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  patient?: Patient;
  doctor?: Doctor;
  medical_record?: MedicalRecord;
}

export interface Billing {
  id: string;
  patient_id: string;
  appointment_id?: string;
  bill_date: string;
  total_amount: number;
  paid_amount: number;
  payment_status: 'pending' | 'partial' | 'paid' | 'overdue';
  payment_method: string;
  insurance_claim_amount: number;
  items: any[];
  notes: string;
  due_date: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  patient?: Patient;
  appointment?: Appointment;
}