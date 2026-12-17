-- Migration 007: Employee Master & Cross-Module Employee Interlink

CREATE TABLE IF NOT EXISTS public."EmployeeMaster" (
  id text PRIMARY KEY DEFAULT ('emp-' || substr(md5(random()::text), 1, 8)),
  employee_id text UNIQUE NOT NULL,
  employee_name text NOT NULL,
  designation text NOT NULL DEFAULT 'Engineer',
  department text NOT NULL DEFAULT 'Operations',
  location_code text NOT NULL DEFAULT 'LOC-PUN-01',
  plant_branch text DEFAULT 'Chakan Manufacturing Unit I',
  cost_center text DEFAULT 'CC-PUN-CNC-01',
  reporting_manager text DEFAULT 'Arvind Mehta (Plant Head)',
  email text,
  phone text,
  employment_type text DEFAULT 'Permanent',
  joining_date date,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_employee_master_dept ON public."EmployeeMaster" (department, location_code);
CREATE INDEX IF NOT EXISTS idx_employee_master_status ON public."EmployeeMaster" (status);

ALTER TABLE public."EmployeeMaster" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all EmployeeMaster access" ON public."EmployeeMaster";
CREATE POLICY "Allow all EmployeeMaster access"
  ON public."EmployeeMaster"
  FOR ALL
  USING (true)
  WITH CHECK (true);
