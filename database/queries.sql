-- ============================================================
-- ATTENDANCE TRACKING SYSTEM – Verification Queries
-- Run these queries AFTER executing schema.sql to verify setup
-- ============================================================

-- ============================================================
-- QUERY 1: View all students
-- Expected: 5 students across departments
-- ============================================================
SELECT student_id, name, department
FROM students
ORDER BY student_id;

-- ============================================================
-- QUERY 2: View all courses with credits
-- Expected: 5 courses with their credit values
-- ============================================================
SELECT course_id, course_name, credits
FROM courses
ORDER BY course_id;

-- ============================================================
-- QUERY 3: Full attendance report with student and course names
-- Expected: All attendance rows with human-readable names
-- ============================================================
SELECT
    a.attendance_id,
    s.name         AS student_name,
    s.department,
    c.course_name,
    a.date,
    a.status
FROM attendance a
JOIN students s ON s.student_id = a.student_id
JOIN courses  c ON c.course_id  = a.course_id
ORDER BY a.date, s.name;

-- ============================================================
-- QUERY 4: Attendance Summary with grades (using get_grade func)
-- Expected: Percentage and grade for each student-course pair
-- ============================================================
SELECT
    s.name             AS student_name,
    s.department,
    c.course_name,
    c.credits,
    a.total_classes,
    a.attended_classes,
    a.percentage,
    get_grade(a.percentage) AS grade
FROM attendance_summary a
JOIN students s ON s.student_id = a.student_id
JOIN courses  c ON c.course_id  = a.course_id
ORDER BY a.percentage DESC;

-- ============================================================
-- QUERY 5: Low Attendance View (< 75%)
-- Expected: Students at risk – with grade showing 'Poor'
-- ============================================================
SELECT * FROM low_attendance;

-- ============================================================
-- QUERY 6: Grade Distribution Report
-- Expected: Count per grade category
-- ============================================================
SELECT
    get_grade(percentage) AS grade,
    COUNT(*)              AS student_count,
    ROUND(AVG(percentage), 2) AS avg_percentage
FROM attendance_summary
GROUP BY get_grade(percentage)
ORDER BY avg_percentage DESC;

-- ============================================================
-- QUERY 7: Department-wise attendance average
-- Expected: Average attendance percentage per department
-- ============================================================
SELECT
    s.department,
    COUNT(DISTINCT a.student_id)        AS total_students,
    ROUND(AVG(a.percentage), 2)         AS avg_attendance_pct
FROM attendance_summary a
JOIN students s ON s.student_id = a.student_id
GROUP BY s.department
ORDER BY avg_attendance_pct DESC;

-- ============================================================
-- QUERY 8: Test DUPLICATE PREVENTION trigger
-- Expected: ERROR – "Duplicate attendance: Student 1 already
--           marked for course 1 on 2024-01-10"
-- ============================================================
-- UNCOMMENT to test:
-- INSERT INTO attendance (student_id, course_id, date, status)
-- VALUES (1, 1, '2024-01-10', 'Present');

-- ============================================================
-- QUERY 9: Verify composite index exists
-- Expected: Index "idx_attendance_composite" listed
-- ============================================================
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'attendance';

-- ============================================================
-- QUERY 10: Test get_grade() function directly
-- Expected: 'Excellent', 'Good', 'Poor'
-- ============================================================
SELECT
    get_grade(90)  AS test_excellent,
    get_grade(70)  AS test_good,
    get_grade(50)  AS test_poor;

-- ============================================================
-- QUERY 11: All courses and their student count 
-- Expected: Shows how many students are enrolled per course
-- ============================================================
SELECT
    c.course_name,
    c.credits,
    COUNT(DISTINCT a.student_id) AS enrolled_students,
    ROUND(AVG(a.percentage), 2)  AS avg_attendance_pct
FROM courses c
LEFT JOIN attendance_summary a ON a.course_id = c.course_id
GROUP BY c.course_id, c.course_name, c.credits
ORDER BY c.course_id;

-- ============================================================
-- QUERY 12: Full student performance report with CASE grades
-- (Alternative to get_grade function using inline CASE)
-- ============================================================
SELECT
    s.name        AS student_name,
    c.course_name,
    a.percentage,
    CASE
        WHEN a.percentage >= 85 THEN '⭐ Excellent'
        WHEN a.percentage >= 65 THEN '✅ Good'
        ELSE                         '⚠️ Poor'
    END AS grade_label,
    CASE
        WHEN a.percentage >= 75 THEN 'ELIGIBLE'
        ELSE                         'DETAINED'
    END AS eligibility_status
FROM attendance_summary a
JOIN students s ON s.student_id = a.student_id
JOIN courses  c ON c.course_id  = a.course_id
ORDER BY s.name, c.course_name;
