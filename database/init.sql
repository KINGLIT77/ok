-- database/init.sql

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'staff', 'admin')),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create departments table
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    head_of_department_id INTEGER REFERENCES users(id),
    description TEXT,
    clearance_requirements TEXT DEFAULT 'No specific requirements',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create students table
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(50) NOT NULL UNIQUE,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    department_id INTEGER NOT NULL REFERENCES departments(id),
    program VARCHAR(100) NOT NULL,
    year_of_study INTEGER NOT NULL CHECK (year_of_study >= 1 AND year_of_study <= 7),
    expected_graduation_year INTEGER NOT NULL,
    has_outstanding_fees BOOLEAN DEFAULT false,
    has_library_dues BOOLEAN DEFAULT false,
    has_returned_university_property BOOLEAN DEFAULT false,
    clearance_status VARCHAR(20) DEFAULT 'not_started' CHECK (clearance_status IN ('not_started', 'in_progress', 'completed', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create clearances table
CREATE TABLE IF NOT EXISTS clearances (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    department_id INTEGER NOT NULL REFERENCES departments(id),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    comments TEXT,
    cleared_by INTEGER REFERENCES users(id),
    clearance_date TIMESTAMP WITH TIME ZONE,
    documents_submitted JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, department_id)
);

-- Create indexes for better performance
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_students_user_id ON students(user_id);
CREATE INDEX idx_students_department_id ON students(department_id);
CREATE INDEX idx_students_student_id ON students(student_id);
CREATE INDEX idx_departments_code ON departments(code);
CREATE INDEX idx_clearances_student_id ON clearances(student_id);
CREATE INDEX idx_clearances_department_id ON clearances(department_id);
CREATE INDEX idx_clearances_status ON clearances(status);
CREATE INDEX idx_clearances_cleared_by ON clearances(cleared_by);

-- Create trigger function for updating updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for all tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clearances_updated_at BEFORE UPDATE ON clearances
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data
INSERT INTO users (username, password, email, role, first_name, last_name) VALUES
('admin', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'admin@university.edu', 'admin', 'System', 'Administrator'),
('hod_cs', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'hod.cs@university.edu', 'staff', 'John', 'Smith'),
('hod_math', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'hod.math@university.edu', 'staff', 'Jane', 'Doe');

INSERT INTO departments (name, code, head_of_department_id, description) VALUES
('Computer Science', 'CS', 2, 'Department of Computer Science'),
('Mathematics', 'MATH', 3, 'Department of Mathematics'),
('Physics', 'PHY', NULL, 'Department of Physics'),
('Chemistry', 'CHEM', NULL, 'Department of Chemistry');

INSERT INTO users (username, password, email, role, first_name, last_name) VALUES
('student1', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'student1@university.edu', 'student', 'Alice', 'Johnson'),
('student2', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'student2@university.edu', 'student', 'Bob', 'Williams');

INSERT INTO students (student_id, user_id, department_id, program, year_of_study, expected_graduation_year) VALUES
('CS2021001', 4, 1, 'BSc Computer Science', 4, 2023),
('MATH2021002', 5, 2, 'BSc Mathematics', 3, 2024);