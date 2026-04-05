-- ============================================================
-- ATTENDANCE TRACKING SYSTEM - Complete SQL Schema
-- Compatible with: Supabase (PostgreSQL)
-- Author: Attendance System
-- ============================================================

-- ============================================================
-- STEP 1: DROP EXISTING TABLES (for clean re-run)
-- ============================================================
DROP TABLE IF EXISTS attendance_summary CASCADE;
DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS courses CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP FUNCTION IF EXISTS get_grade(NUMERIC) CASCADE;
DROP FUNCTION IF EXISTS prevent_duplicate_attendance() CASCADE;
DROP FUNCTION IF EXISTS update_attendance_summary() CASCADE;
DROP VIEW IF EXISTS low_attendance CASCADE;

-- ============================================================
-- STEP 2: CREATE TABLES
-- ============================================================

-- Table: students
-- Stores student information
CREATE TABLE students (
    student_id   SERIAL PRIMARY KEY,                  -- Auto-increment unique ID
    name         VARCHAR(100) NOT NULL,               -- Student full name
    department   VARCHAR(100) NOT NULL                -- Department (CSE, ECE, etc.)
);

-- Table: courses
-- Stores course/subject information
CREATE TABLE courses (
    course_id    SERIAL PRIMARY KEY,                  -- Auto-increment unique ID
    course_name  VARCHAR(150) NOT NULL,               -- Course title
    credits      INT NOT NULL CHECK (credits > 0)     -- Credit hours must be positive
);

-- Table: attendance
-- Records individual attendance entries
CREATE TABLE attendance (
    attendance_id SERIAL PRIMARY KEY,                 -- Auto-increment unique ID
    student_id    INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    course_id     INT NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    date          DATE NOT NULL,                      -- Date of class
    status        VARCHAR(10) NOT NULL                -- Only 'Present' or 'Absent'
        CHECK (status IN ('Present', 'Absent'))
);

-- Table: attendance_summary
-- Aggregated attendance data per student per course
CREATE TABLE attendance_summary (
    summary_id       SERIAL PRIMARY KEY,
    student_id       INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    course_id        INT NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    total_classes    INT DEFAULT 0,                   -- Total classes held
    attended_classes INT DEFAULT 0,                  -- Classes attended by student
    percentage       NUMERIC(5, 2) DEFAULT 0.00,     -- Attendance percentage
    UNIQUE (student_id, course_id)                   -- One row per student-course pair
);

-- ============================================================
-- STEP 3: COMPOSITE INDEX for fast lookups
-- Speeds up queries on attendance by student, course, and date
-- ============================================================
CREATE INDEX idx_attendance_composite
    ON attendance(student_id, course_id, date);

-- ============================================================
-- STEP 4: FUNCTION - get_grade(percentage)
-- Returns grade label based on attendance percentage
-- ============================================================
CREATE OR REPLACE FUNCTION get_grade(p_percentage NUMERIC)
RETURNS VARCHAR AS $$
BEGIN
    RETURN CASE
        WHEN p_percentage >= 85 THEN 'Excellent'  -- 85% and above
        WHEN p_percentage >= 65 THEN 'Good'        -- 65% to 84%
        ELSE 'Poor'                                -- Below 65%
    END;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- STEP 5: TRIGGER FUNCTION - prevent_duplicate_attendance
-- Prevents inserting attendance for same student+course+date
-- Fires BEFORE INSERT on attendance table
-- ============================================================
CREATE OR REPLACE FUNCTION prevent_duplicate_attendance()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if record already exists for same student, course, and date
    IF EXISTS (
        SELECT 1 FROM attendance
        WHERE student_id = NEW.student_id
          AND course_id  = NEW.course_id
          AND date       = NEW.date
    ) THEN
        RAISE EXCEPTION 'Duplicate attendance: Student % already marked for course % on %',
            NEW.student_id, NEW.course_id, NEW.date;
    END IF;
    RETURN NEW;  -- Allow insert if no duplicate found
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to attendance table (fires BEFORE each INSERT)
CREATE TRIGGER trg_prevent_duplicate
BEFORE INSERT ON attendance
FOR EACH ROW EXECUTE FUNCTION prevent_duplicate_attendance();

-- ============================================================
-- STEP 6: TRIGGER FUNCTION - update_attendance_summary
-- Automatically updates the summary table after each attendance insert
-- Fires AFTER INSERT on attendance table
-- ============================================================
CREATE OR REPLACE FUNCTION update_attendance_summary()
RETURNS TRIGGER AS $$
DECLARE
    v_total    INT;
    v_attended INT;
    v_percent  NUMERIC(5, 2);
BEGIN
    -- Count total classes for this student-course pair
    SELECT COUNT(*) INTO v_total
    FROM attendance
    WHERE student_id = NEW.student_id AND course_id = NEW.course_id;

    -- Count attended (Present) classes
    SELECT COUNT(*) INTO v_attended
    FROM attendance
    WHERE student_id = NEW.student_id
      AND course_id  = NEW.course_id
      AND status     = 'Present';

    -- Calculate attendance percentage
    IF v_total > 0 THEN
        v_percent := ROUND((v_attended::NUMERIC / v_total) * 100, 2);
    ELSE
        v_percent := 0;
    END IF;

    -- Insert or update summary row (UPSERT)
    INSERT INTO attendance_summary (student_id, course_id, total_classes, attended_classes, percentage)
    VALUES (NEW.student_id, NEW.course_id, v_total, v_attended, v_percent)
    ON CONFLICT (student_id, course_id)
    DO UPDATE SET
        total_classes    = EXCLUDED.total_classes,
        attended_classes = EXCLUDED.attended_classes,
        percentage       = EXCLUDED.percentage;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to attendance table (fires AFTER each INSERT)
CREATE TRIGGER trg_update_summary
AFTER INSERT ON attendance
FOR EACH ROW EXECUTE FUNCTION update_attendance_summary();

-- ============================================================
-- STEP 7: VIEW - low_attendance
-- Shows students with attendance below 75%
-- ============================================================
CREATE OR REPLACE VIEW low_attendance AS
SELECT
    s.student_id,
    s.name         AS student_name,
    s.department,
    c.course_id,
    c.course_name,
    a.total_classes,
    a.attended_classes,
    a.percentage,
    get_grade(a.percentage) AS grade   -- Uses the get_grade() function
FROM attendance_summary a
JOIN students s ON s.student_id = a.student_id
JOIN courses  c ON c.course_id  = a.course_id
WHERE a.percentage < 75;               -- Filter: only low attendance

-- ============================================================
-- STEP 8: SAMPLE TEST DATA
-- ============================================================

-- Insert Students
INSERT INTO students (name, department) VALUES
    ('Alice Johnson',  'Computer Science'),
    ('Bob Smith',      'Electronics'),
    ('Charlie Brown',  'Mechanical'),
    ('Diana Prince',   'Computer Science'),
    ('Ethan Hunt',     'Civil Engineering');

-- Insert Courses
INSERT INTO courses (course_name, credits) VALUES
    ('Data Structures',          4),
    ('Digital Electronics',      3),
    ('Thermodynamics',           3),
    ('Database Management',      4),
    ('Engineering Mathematics',  4);

-- Insert Attendance Records (mix of Present/Absent)
-- Alice - Data Structures
INSERT INTO attendance (student_id, course_id, date, status) VALUES
    (1, 1, '2024-01-10', 'Present'),
    (1, 1, '2024-01-12', 'Present'),
    (1, 1, '2024-01-15', 'Absent'),
    (1, 1, '2024-01-17', 'Present'),
    (1, 1, '2024-01-19', 'Present'),
    (1, 1, '2024-01-22', 'Present'),
    (1, 1, '2024-01-24', 'Present'),
    (1, 1, '2024-01-26', 'Absent');

-- Alice - Database Management
INSERT INTO attendance (student_id, course_id, date, status) VALUES
    (1, 4, '2024-01-10', 'Present'),
    (1, 4, '2024-01-13', 'Present'),
    (1, 4, '2024-01-16', 'Present'),
    (1, 4, '2024-01-19', 'Absent'),
    (1, 4, '2024-01-22', 'Present');

-- Bob - Digital Electronics
INSERT INTO attendance (student_id, course_id, date, status) VALUES
    (2, 2, '2024-01-10', 'Present'),
    (2, 2, '2024-01-12', 'Absent'),
    (2, 2, '2024-01-15', 'Absent'),
    (2, 2, '2024-01-17', 'Present'),
    (2, 2, '2024-01-19', 'Absent'),
    (2, 2, '2024-01-22', 'Absent');

-- Charlie - Thermodynamics
INSERT INTO attendance (student_id, course_id, date, status) VALUES
    (3, 3, '2024-01-10', 'Present'),
    (3, 3, '2024-01-12', 'Present'),
    (3, 3, '2024-01-15', 'Present'),
    (3, 3, '2024-01-17', 'Absent'),
    (3, 3, '2024-01-19', 'Present'),
    (3, 3, '2024-01-22', 'Present');

-- Diana - Data Structures
INSERT INTO attendance (student_id, course_id, date, status) VALUES
    (4, 1, '2024-01-10', 'Absent'),
    (4, 1, '2024-01-12', 'Absent'),
    (4, 1, '2024-01-15', 'Absent'),
    (4, 1, '2024-01-17', 'Present'),
    (4, 1, '2024-01-19', 'Absent'),
    (4, 1, '2024-01-22', 'Absent'),
    (4, 1, '2024-01-24', 'Present'),
    (4, 1, '2024-01-26', 'Absent');

-- Ethan - Engineering Mathematics
INSERT INTO attendance (student_id, course_id, date, status) VALUES
    (5, 5, '2024-01-10', 'Present'),
    (5, 5, '2024-01-12', 'Present'),
    (5, 5, '2024-01-15', 'Present'),
    (5, 5, '2024-01-17', 'Present'),
    (5, 5, '2024-01-19', 'Present'),
    (5, 5, '2024-01-22', 'Absent'),
    (5, 5, '2024-01-24', 'Present');

-- ============================================================
-- STEP 9: VERIFICATION QUERIES
-- Run these to confirm everything works correctly
-- ============================================================

-- Query 1: View all students
-- SELECT * FROM students;

-- Query 2: View all courses
-- SELECT * FROM courses;

-- Query 3: View raw attendance records
-- SELECT a.attendance_id, s.name, c.course_name, a.date, a.status
-- FROM attendance a
-- JOIN students s ON s.student_id = a.student_id
-- JOIN courses c ON c.course_id = a.course_id
-- ORDER BY a.date;

-- Query 4: View attendance summary with grades
-- SELECT
--     s.name AS student_name,
--     c.course_name,
--     a.total_classes,
--     a.attended_classes,
--     a.percentage,
--     get_grade(a.percentage) AS grade
-- FROM attendance_summary a
-- JOIN students s ON s.student_id = a.student_id
-- JOIN courses c ON c.course_id = a.course_id
-- ORDER BY a.percentage DESC;

-- Query 5: Check low attendance view
-- SELECT * FROM low_attendance;

-- Query 6: Test duplicate prevention (this should FAIL with an error)
-- INSERT INTO attendance (student_id, course_id, date, status)
-- VALUES (1, 1, '2024-01-10', 'Present');

-- Query 7: Grade distribution report
-- SELECT
--     get_grade(percentage) AS grade,
--     COUNT(*) AS count
-- FROM attendance_summary
-- GROUP BY get_grade(percentage);
