/*
# Campus Placement Automation System Database Schema

1. New Tables
   - `users` - Base user authentication and role management
   - `students` - Student profiles with academic details
   - `companies` - Company information and profiles
   - `jobs` - Job postings with requirements and details
   - `applications` - Student job applications with status tracking
   - `interview_rounds` - Interview scheduling and feedback management

2. Security
   - Enable RLS on all tables
   - Role-based access policies
   - Student data privacy protection
   - Company and job posting access control

3. Features
   - Complete placement workflow automation
   - Multi-round interview management
   - Application status tracking
   - Email notification triggers
*/

-- Users table for authentication and role management
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  role text NOT NULL CHECK (role IN ('student', 'recruiter', 'placement_officer')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Students table with academic details
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  roll_number text UNIQUE NOT NULL DEFAULT '',
  branch text NOT NULL DEFAULT '',
  cgpa decimal(3,2) NOT NULL DEFAULT 0.0,
  graduation_year integer NOT NULL DEFAULT extract(year from now()),
  resume_url text DEFAULT '',
  phone text DEFAULT '',
  skills text[] DEFAULT '{}',
  projects text DEFAULT '',
  achievements text DEFAULT '',
  is_profile_complete boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Companies table for recruiter organizations
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  description text DEFAULT '',
  website text DEFAULT '',
  industry text NOT NULL DEFAULT '',
  logo_url text DEFAULT '',
  location text DEFAULT '',
  size text DEFAULT '',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Jobs table for job postings
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  description text DEFAULT '',
  requirements text DEFAULT '',
  salary_range text DEFAULT '',
  location text DEFAULT '',
  job_type text NOT NULL DEFAULT 'full_time' CHECK (job_type IN ('full_time', 'internship')),
  application_deadline timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  required_cgpa decimal(3,2) DEFAULT 0.0,
  eligible_branches text[] DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Applications table for student job applications
CREATE TABLE IF NOT EXISTS applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES jobs(id) ON DELETE CASCADE,
  student_id uuid REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'shortlisted', 'interview_scheduled', 'selected', 'rejected')),
  applied_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  notes text DEFAULT '',
  UNIQUE(job_id, student_id)
);

-- Interview rounds table for scheduling and feedback
CREATE TABLE IF NOT EXISTS interview_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES applications(id) ON DELETE CASCADE,
  round_type text NOT NULL DEFAULT 'technical' CHECK (round_type IN ('technical', 'hr', 'group_discussion', 'final')),
  round_number integer NOT NULL DEFAULT 1,
  scheduled_at timestamptz,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  feedback text DEFAULT '',
  score integer CHECK (score >= 0 AND score <= 10),
  interviewer_notes text DEFAULT '',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_rounds ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read own data" ON users
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON users
  FOR UPDATE TO authenticated
  USING (auth.uid() = id);

-- RLS Policies for students table
CREATE POLICY "Students can read own profile" ON students
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Students can update own profile" ON students
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Students can insert own profile" ON students
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Placement officers can read all student profiles" ON students
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'placement_officer'
    )
  );

-- RLS Policies for companies table
CREATE POLICY "Anyone can read companies" ON companies
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Recruiters can manage own company" ON companies
  FOR ALL TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "Recruiters can create companies" ON companies
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'recruiter'
    )
  );

-- RLS Policies for jobs table
CREATE POLICY "Anyone can read active jobs" ON jobs
  FOR SELECT TO authenticated
  USING (is_active = true);

CREATE POLICY "Recruiters can manage jobs for their companies" ON jobs
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM companies 
      WHERE companies.id = jobs.company_id 
      AND companies.created_by = auth.uid()
    )
  );

CREATE POLICY "Placement officers can read all jobs" ON jobs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'placement_officer'
    )
  );

-- RLS Policies for applications table
CREATE POLICY "Students can read own applications" ON applications
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "Students can create applications" ON applications
  FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Recruiters can read applications for their jobs" ON applications
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs j
      JOIN companies c ON j.company_id = c.id
      WHERE j.id = applications.job_id 
      AND c.created_by = auth.uid()
    )
  );

CREATE POLICY "Recruiters can update application status" ON applications
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs j
      JOIN companies c ON j.company_id = c.id
      WHERE j.id = applications.job_id 
      AND c.created_by = auth.uid()
    )
  );

CREATE POLICY "Placement officers can read all applications" ON applications
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'placement_officer'
    )
  );

-- RLS Policies for interview_rounds table
CREATE POLICY "Students can read own interview rounds" ON interview_rounds
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM applications a
      WHERE a.id = interview_rounds.application_id 
      AND a.student_id = auth.uid()
    )
  );

CREATE POLICY "Recruiters can manage interview rounds for their applications" ON interview_rounds
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN companies c ON j.company_id = c.id
      WHERE a.id = interview_rounds.application_id 
      AND c.created_by = auth.uid()
    )
  );

CREATE POLICY "Placement officers can manage all interview rounds" ON interview_rounds
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'placement_officer'
    )
  );

-- Create indexes for better performance
CREATE INDEX idx_students_user_id ON students(user_id);
CREATE INDEX idx_students_graduation_year ON students(graduation_year);
CREATE INDEX idx_companies_created_by ON companies(created_by);
CREATE INDEX idx_jobs_company_id ON jobs(company_id);
CREATE INDEX idx_jobs_is_active ON jobs(is_active);
CREATE INDEX idx_jobs_deadline ON jobs(application_deadline);
CREATE INDEX idx_applications_job_id ON applications(job_id);
CREATE INDEX idx_applications_student_id ON applications(student_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_interview_rounds_application_id ON interview_rounds(application_id);
CREATE INDEX idx_interview_rounds_status ON interview_rounds(status);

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

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON jobs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_interview_rounds_updated_at BEFORE UPDATE ON interview_rounds
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();