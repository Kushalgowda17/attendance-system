-- ============================================================
-- STUDENT BOARD – Additional Tables
-- Run this AFTER schema.sql in Supabase SQL Editor
-- ============================================================

-- Drop if re-running
DROP TABLE IF EXISTS remarks     CASCADE;
DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS library     CASCADE;
DROP TABLE IF EXISTS syllabus    CASCADE;

-- ============================================================
-- TABLE: syllabus
-- Topics / units planned per course
-- ============================================================
CREATE TABLE syllabus (
    syllabus_id  SERIAL PRIMARY KEY,
    course_id    INT NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    week_number  INT NOT NULL CHECK (week_number > 0),
    topic        VARCHAR(200) NOT NULL,
    description  TEXT,
    is_completed BOOLEAN DEFAULT FALSE
);

-- ============================================================
-- TABLE: library
-- Books borrowed by students
-- ============================================================
CREATE TABLE library (
    borrow_id   SERIAL PRIMARY KEY,
    student_id  INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    book_title  VARCHAR(200) NOT NULL,
    author      VARCHAR(150),
    borrow_date DATE NOT NULL DEFAULT CURRENT_DATE,
    return_date DATE,
    status      VARCHAR(10) NOT NULL DEFAULT 'Borrowed'
        CHECK (status IN ('Borrowed', 'Returned'))
);

-- ============================================================
-- TABLE: assignments
-- Assignments given to students per course
-- ============================================================
CREATE TABLE assignments (
    assignment_id SERIAL PRIMARY KEY,
    student_id    INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    course_id     INT NOT NULL REFERENCES courses(course_id)  ON DELETE CASCADE,
    title         VARCHAR(200) NOT NULL,
    due_date      DATE,
    status        VARCHAR(10) NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'Submitted', 'Late')),
    marks_obtained NUMERIC(5,2) DEFAULT NULL,
    max_marks      NUMERIC(5,2) DEFAULT 100
);

-- ============================================================
-- TABLE: remarks
-- Teacher remarks / notes for students
-- ============================================================
CREATE TABLE remarks (
    remark_id   SERIAL PRIMARY KEY,
    student_id  INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    remark_text TEXT NOT NULL,
    remark_type VARCHAR(10) NOT NULL DEFAULT 'Neutral'
        CHECK (remark_type IN ('Positive', 'Negative', 'Neutral')),
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- Disable RLS on new tables (for frontend access)
-- ============================================================
ALTER TABLE syllabus    DISABLE ROW LEVEL SECURITY;
ALTER TABLE library     DISABLE ROW LEVEL SECURITY;
ALTER TABLE assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE remarks     DISABLE ROW LEVEL SECURITY;

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- Syllabus for Data Structures (course_id = 1)
INSERT INTO syllabus (course_id, week_number, topic, description, is_completed) VALUES
(1, 1, 'Introduction to Data Structures', 'Arrays, linked lists overview', TRUE),
(1, 2, 'Stacks and Queues',               'Push/pop operations, applications', TRUE),
(1, 3, 'Trees and Binary Trees',           'BST, traversals', FALSE),
(1, 4, 'Graphs',                           'BFS, DFS algorithms', FALSE),
-- Syllabus for Database Management (course_id = 4)
(4, 1, 'ER Diagrams',            'Entity relationship modelling', TRUE),
(4, 2, 'Normalization',          '1NF, 2NF, 3NF, BCNF', TRUE),
(4, 3, 'SQL Queries',            'SELECT, JOIN, subqueries', FALSE),
(4, 4, 'Transactions & Indexes', 'ACID properties, indexes', FALSE);

-- Library books for student 1 (Alice)
INSERT INTO library (student_id, book_title, author, borrow_date, return_date, status) VALUES
(1, 'Introduction to Algorithms',     'Cormen et al.',   '2024-01-05', '2024-01-20', 'Returned'),
(1, 'Database System Concepts',       'Silberschatz',    '2024-01-22', NULL,          'Borrowed'),
(2, 'Digital Design',                 'Morris Mano',     '2024-01-10', NULL,          'Borrowed'),
(3, 'Engineering Thermodynamics',     'P.K. Nag',        '2024-01-08', '2024-01-25', 'Returned'),
(4, 'Let Us C',                       'Yashavant Kanetkar','2024-01-15',NULL,         'Borrowed');

-- Assignments for student 1 (Alice) – Data Structures
INSERT INTO assignments (student_id, course_id, title, due_date, status, marks_obtained, max_marks) VALUES
(1, 1, 'Linked List Implementation', '2024-01-20', 'Submitted', 45, 50),
(1, 1, 'Binary Search Tree',         '2024-02-05', 'Submitted', 38, 50),
(1, 4, 'ER Diagram Project',         '2024-01-25', 'Submitted', 47, 50),
(1, 4, 'SQL Query Assignment',       '2024-02-10', 'Pending',   NULL, 50),
(2, 2, 'Logic Gates Lab',            '2024-01-22', 'Submitted', 40, 50),
(2, 2, 'Flip Flop Design',           '2024-02-08', 'Late',      28, 50),
(3, 3, 'Heat Engine Numerical',      '2024-01-28', 'Submitted', 42, 50),
(4, 1, 'Array Sorting Program',      '2024-01-20', 'Late',      20, 50),
(5, 5, 'Integration Problems',       '2024-02-01', 'Submitted', 44, 50);

-- Remarks for students
INSERT INTO remarks (student_id, remark_text, remark_type) VALUES
(1, 'Excellent performance in lab sessions. Keep it up!',       'Positive'),
(1, 'Needs to improve assignment submission time.',              'Neutral'),
(2, 'Frequently absent. Please attend classes regularly.',       'Negative'),
(3, 'Good understanding of thermodynamics concepts.',            'Positive'),
(4, 'Very low attendance. At risk of being detained.',          'Negative'),
(5, 'Outstanding mathematical ability. Recommended for honors.','Positive');
