/*
# Healthcare Management System Database Schema

1. New Tables
   - `users` - Base user authentication and role management
   - `patients` - Patient profiles with medical information
   - `doctors` - Doctor profiles with specializations
   - `staff` - Receptionist and admin staff profiles
   - `appointments` - Appointment scheduling and management
   - `medical_records` - Patient medical history and treatment records
   - `prescriptions` - Medication prescriptions
   - `billing` - Billing and payment management
   - `departments` - Hospital departments and specializations

2. Security
   - Enable RLS on all tables
   - Role-based access policies
   - Patient data privacy protection
   - Medical record confidentiality

3. Features
   - Complete appointment workflow
   - Medical record management
   - Prescription tracking
   - Billing and payment processing
   - Department and staff management
*/

-- Users table for authentication and role management
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  role text NOT NULL CHECK (role IN ('patient', 'doctor', 'receptionist', 'admin')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Departments table
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  description text DEFAULT '',
  head_doctor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Patients table with medical information
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  date_of_birth date NOT NULL DEFAULT CURRENT_DATE,
  gender text NOT NULL DEFAULT 'other' CHECK (gender IN ('male', 'female', 'other')),
  phone text DEFAULT '',
  address text DEFAULT '',
  emergency_contact_name text DEFAULT '',
  emergency_contact_phone text DEFAULT '',
  blood_group text DEFAULT '',
  allergies text[] DEFAULT '{}',
  medical_conditions text[] DEFAULT '{}',
  insurance_number text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Doctors table with specializations
CREATE TABLE IF NOT EXISTS doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  specialization text NOT NULL DEFAULT '',
  license_number text UNIQUE NOT NULL DEFAULT '',
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  phone text DEFAULT '',
  consultation_fee decimal(10,2) DEFAULT 0.00,
  experience_years integer DEFAULT 0,
  qualifications text[] DEFAULT '{}',
  available_days text[] DEFAULT '{}',
  available_hours_start time DEFAULT '09:00',
  available_hours_end time DEFAULT '17:00',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Staff table for receptionists and admins
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  position text DEFAULT '',
  hire_date date DEFAULT CURRENT_DATE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES users(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES users(id) ON DELETE CASCADE,
  appointment_date date NOT NULL DEFAULT CURRENT_DATE,
  appointment_time time NOT NULL DEFAULT CURRENT_TIME,
  duration_minutes integer DEFAULT 30,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
  appointment_type text NOT NULL DEFAULT 'consultation' CHECK (appointment_type IN ('consultation', 'follow_up', 'emergency', 'routine_checkup')),
  reason text DEFAULT '',
  notes text DEFAULT '',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Medical records table
CREATE TABLE IF NOT EXISTS medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES users(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES users(id) ON DELETE CASCADE,
  appointment_id uuid REFERENCES appointments(id) ON DELETE SET NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  chief_complaint text DEFAULT '',
  diagnosis text DEFAULT '',
  treatment_plan text DEFAULT '',
  vital_signs jsonb DEFAULT '{}',
  symptoms text[] DEFAULT '{}',
  examination_notes text DEFAULT '',
  follow_up_required boolean DEFAULT false,
  follow_up_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Prescriptions table
CREATE TABLE IF NOT EXISTS prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medical_record_id uuid REFERENCES medical_records(id) ON DELETE CASCADE,
  patient_id uuid REFERENCES users(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES users(id) ON DELETE CASCADE,
  medication_name text NOT NULL DEFAULT '',
  dosage text NOT NULL DEFAULT '',
  frequency text NOT NULL DEFAULT '',
  duration text NOT NULL DEFAULT '',
  instructions text DEFAULT '',
  quantity integer DEFAULT 1,
  refills_allowed integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Billing table
CREATE TABLE IF NOT EXISTS billing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES users(id) ON DELETE CASCADE,
  appointment_id uuid REFERENCES appointments(id) ON DELETE SET NULL,
  bill_date date NOT NULL DEFAULT CURRENT_DATE,
  total_amount decimal(10,2) NOT NULL DEFAULT 0.00,
  paid_amount decimal(10,2) DEFAULT 0.00,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'partial', 'paid', 'overdue')),
  payment_method text DEFAULT '',
  insurance_claim_amount decimal(10,2) DEFAULT 0.00,
  items jsonb DEFAULT '[]',
  notes text DEFAULT '',
  due_date date DEFAULT (CURRENT_DATE + interval '30 days'),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read own data" ON users
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON users
  FOR UPDATE TO authenticated
  USING (auth.uid() = id);

-- RLS Policies for departments table
CREATE POLICY "Anyone can read departments" ON departments
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins can manage departments" ON departments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );

-- RLS Policies for patients table
CREATE POLICY "Patients can read own profile" ON patients
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Patients can update own profile" ON patients
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Patients can insert own profile" ON patients
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Doctors can read patient profiles" ON patients
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'doctor'
    )
  );

CREATE POLICY "Staff can read patient profiles" ON patients
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role IN ('receptionist', 'admin')
    )
  );

-- RLS Policies for doctors table
CREATE POLICY "Anyone can read doctor profiles" ON doctors
  FOR SELECT TO authenticated
  USING (is_active = true);

CREATE POLICY "Doctors can update own profile" ON doctors
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Doctors can insert own profile" ON doctors
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can manage doctor profiles" ON doctors
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );

-- RLS Policies for staff table
CREATE POLICY "Staff can read own profile" ON staff
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Staff can update own profile" ON staff
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Staff can insert own profile" ON staff
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can manage staff profiles" ON staff
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );

-- RLS Policies for appointments table
CREATE POLICY "Patients can read own appointments" ON appointments
  FOR SELECT TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Patients can create appointments" ON appointments
  FOR INSERT TO authenticated
  WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Patients can update own appointments" ON appointments
  FOR UPDATE TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Doctors can read their appointments" ON appointments
  FOR SELECT TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can update their appointments" ON appointments
  FOR UPDATE TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Staff can manage all appointments" ON appointments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role IN ('receptionist', 'admin')
    )
  );

-- RLS Policies for medical_records table
CREATE POLICY "Patients can read own medical records" ON medical_records
  FOR SELECT TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Doctors can read medical records for their patients" ON medical_records
  FOR SELECT TO authenticated
  USING (
    doctor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'doctor'
    )
  );

CREATE POLICY "Doctors can create medical records" ON medical_records
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'doctor'
    )
  );

CREATE POLICY "Doctors can update medical records" ON medical_records
  FOR UPDATE TO authenticated
  USING (
    doctor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'doctor'
    )
  );

-- RLS Policies for prescriptions table
CREATE POLICY "Patients can read own prescriptions" ON prescriptions
  FOR SELECT TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Doctors can manage prescriptions" ON prescriptions
  FOR ALL TO authenticated
  USING (
    doctor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'doctor'
    )
  );

-- RLS Policies for billing table
CREATE POLICY "Patients can read own bills" ON billing
  FOR SELECT TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Staff can manage billing" ON billing
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role IN ('receptionist', 'admin')
    )
  );

-- Create indexes for better performance
CREATE INDEX idx_patients_user_id ON patients(user_id);
CREATE INDEX idx_doctors_user_id ON doctors(user_id);
CREATE INDEX idx_doctors_department_id ON doctors(department_id);
CREATE INDEX idx_staff_user_id ON staff(user_id);
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX idx_medical_records_doctor_id ON medical_records(doctor_id);
CREATE INDEX idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX idx_prescriptions_doctor_id ON prescriptions(doctor_id);
CREATE INDEX idx_billing_patient_id ON billing(patient_id);
CREATE INDEX idx_billing_status ON billing(payment_status);

-- Functions for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updating timestamps
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON patients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_doctors_updated_at BEFORE UPDATE ON doctors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_staff_updated_at BEFORE UPDATE ON staff
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medical_records_updated_at BEFORE UPDATE ON medical_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prescriptions_updated_at BEFORE UPDATE ON prescriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_billing_updated_at BEFORE UPDATE ON billing
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();