-- College Placement Management System Database

CREATE DATABASE IF NOT EXISTS placement_system;
USE placement_system;

-- Users table (Students and Admins)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') DEFAULT 'student',
    roll_number VARCHAR(20),
    department VARCHAR(50),
    phone VARCHAR(15),
    cgpa DECIMAL(3,2) DEFAULT 0.00,
    skills TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Companies table
CREATE TABLE companies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    requirements TEXT,
    package_offered DECIMAL(10,2),
    location VARCHAR(100),
    application_deadline DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Applications table
CREATE TABLE applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    company_id INT NOT NULL,
    resume_path VARCHAR(255),
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- Placement results table
CREATE TABLE placements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    company_id INT NOT NULL,
    package_offered DECIMAL(10,2),
    placement_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- Insert sample admin user
INSERT INTO users (name, email, password, role) VALUES 
('Admin User', 'admin@college.edu', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

-- Insert sample companies
INSERT INTO companies (name, description, requirements, package_offered, location, application_deadline) VALUES 
('TechCorp Solutions', 'Leading technology company specializing in software development and digital transformation.', 'B.Tech/M.Tech in CSE/IT, CGPA > 7.0, Strong programming skills in Java/Python', 12.50, 'Bangalore', '2024-03-15'),
('DataFlow Systems', 'Data analytics and business intelligence solutions provider.', 'B.Tech/M.Tech in CSE/IT/ECE, CGPA > 6.5, Knowledge of SQL, Python, R', 10.00, 'Hyderabad', '2024-03-20'),
('CloudTech Innovations', 'Cloud computing and infrastructure services company.', 'B.Tech in CSE/IT, CGPA > 7.5, AWS/Azure certifications preferred', 15.00, 'Pune', '2024-03-25'),
('FinanceAI Corp', 'Fintech company developing AI-powered financial solutions.', 'B.Tech/M.Tech in CSE/IT, CGPA > 8.0, Machine Learning knowledge', 18.00, 'Mumbai', '2024-04-01'),
('GreenEnergy Solutions', 'Renewable energy and sustainability technology company.', 'B.Tech in EEE/ECE/Mechanical, CGPA > 6.0, Interest in renewable energy', 8.50, 'Chennai', '2024-04-05');

-- Create indexes for better performance
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_application_user ON applications(user_id);
CREATE INDEX idx_application_company ON applications(company_id);
CREATE INDEX idx_application_status ON applications(status);