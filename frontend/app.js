/* ============================================================
   AttendAce – Supabase JavaScript Application
   ============================================================
   SETUP INSTRUCTIONS:
   1. Go to https://supabase.com and create a free project
   2. Go to Settings → API in your Supabase dashboard
   3. Copy your "Project URL" and "anon public" key
   4. Replace SUPABASE_URL and SUPABASE_ANON_KEY below
   5. Run the SQL from schema.sql in the Supabase SQL editor
   6. Open index.html in a browser
   ============================================================ */

// ============================================================
// CONFIGURATION – Replace with your Supabase credentials
// ============================================================
const SUPABASE_URL = 'https://zdbjldzwanrlocpagkqh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpkYmpsZHp3YW5ybG9jcGFna3FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzOTM3ODYsImV4cCI6MjA5MDk2OTc4Nn0.BFDYQ20e2d0Qf66wJL-pEIZUH689Lz9ESw3AUbwaREg';

// ============================================================
// INITIALIZE SUPABASE CLIENT
// ============================================================
const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================================
// DEMO MODE – Activated when Supabase credentials are not set
// Allows UI testing without a real database connection
// ============================================================
let DEMO_MODE = false;

// Lightweight in-memory data store for demo mode
const demoData = {
    students: [
        { student_id: 1, name: 'Alice Johnson', department: 'Computer Science' },
        { student_id: 2, name: 'Bob Smith', department: 'Electronics' },
        { student_id: 3, name: 'Charlie Brown', department: 'Mechanical' },
        { student_id: 4, name: 'Diana Prince', department: 'Computer Science' },
        { student_id: 5, name: 'Ethan Hunt', department: 'Civil Engineering' },
    ],
    courses: [
        { course_id: 1, course_name: 'Data Structures', credits: 4 },
        { course_id: 2, course_name: 'Digital Electronics', credits: 3 },
        { course_id: 3, course_name: 'Thermodynamics', credits: 3 },
        { course_id: 4, course_name: 'Database Management', credits: 4 },
        { course_id: 5, course_name: 'Engineering Mathematics', credits: 4 },
    ],
    attendance: [
        { attendance_id: 1, student_id: 1, course_id: 1, date: '2024-01-10', status: 'Present' },
        { attendance_id: 2, student_id: 1, course_id: 1, date: '2024-01-12', status: 'Present' },
        { attendance_id: 3, student_id: 1, course_id: 1, date: '2024-01-15', status: 'Absent' },
        { attendance_id: 4, student_id: 2, course_id: 2, date: '2024-01-10', status: 'Present' },
        { attendance_id: 5, student_id: 2, course_id: 2, date: '2024-01-12', status: 'Absent' },
        { attendance_id: 6, student_id: 3, course_id: 3, date: '2024-01-10', status: 'Present' },
        { attendance_id: 7, student_id: 4, course_id: 1, date: '2024-01-10', status: 'Absent' },
        { attendance_id: 8, student_id: 5, course_id: 5, date: '2024-01-10', status: 'Present' },
    ],
    attendance_summary: [
        { student_id: 1, course_id: 1, total_classes: 8, attended_classes: 6, percentage: 75.00 },
        { student_id: 1, course_id: 4, total_classes: 5, attended_classes: 4, percentage: 80.00 },
        { student_id: 2, course_id: 2, total_classes: 6, attended_classes: 2, percentage: 33.33 },
        { student_id: 3, course_id: 3, total_classes: 6, attended_classes: 5, percentage: 83.33 },
        { student_id: 4, course_id: 1, total_classes: 8, attended_classes: 2, percentage: 25.00 },
        { student_id: 5, course_id: 5, total_classes: 7, attended_classes: 6, percentage: 85.71 },
    ],
    nextStudentId: 6,
    nextCourseId: 6,
    nextAttendanceId: 9,
};

// ============================================================
// UTILITY: Grade calculation (mirrors database get_grade func)
// ============================================================
function getGrade(percentage) {
    if (percentage >= 85) return 'Excellent';
    if (percentage >= 65) return 'Good';
    return 'Poor';
}

// Returns CSS class for a grade string
function gradeClass(grade) {
    if (grade === 'Excellent') return 'grade-excellent';
    if (grade === 'Good') return 'grade-good';
    return 'grade-poor';
}

// Returns CSS fill class for progress bar based on percentage
function progressClass(pct) {
    if (pct >= 85) return 'fill-excellent';
    if (pct >= 65) return 'fill-good';
    return 'fill-poor';
}

// ============================================================
// UTILITY: Toast Notification
// ============================================================
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast toast-${type} show`;
    setTimeout(() => { toast.classList.remove('show'); }, 3500);
}

// ============================================================
// UTILITY: Set connection status indicator in the navbar
// ============================================================
function setConnectionStatus(status, label) {
    const dot = document.getElementById('connection-dot');
    const text = document.getElementById('connection-text');
    dot.className = `status-dot ${status}`;
    text.textContent = label;
}

// ============================================================
// UTILITY: Render a progress bar + percentage cell
// ============================================================
function renderProgress(percentage) {
    const pct = parseFloat(percentage) || 0;
    const grade = getGrade(pct);
    const cls = progressClass(pct);
    return `
        <div class="progress-wrap">
            <div class="progress-bar">
                <div class="progress-fill ${cls}" style="width:${Math.min(pct, 100)}%"></div>
            </div>
            <span class="progress-label">${pct.toFixed(1)}%</span>
        </div>`;
}

// ============================================================
// UTILITY: Render grade badge HTML
// ============================================================
function renderGrade(grade) {
    return `<span class="grade-badge ${gradeClass(grade)}">${grade}</span>`;
}

// ============================================================
// NAVIGATION – Switch between page sections
// ============================================================
function showSection(name) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
    });

    // Activate the target section and tab
    document.getElementById(`section-${name}`).classList.add('active');
    const tab = document.getElementById(`tab-${name}`);
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');

    // Lazy-load data for the selected section
    if (name === 'dashboard') loadDashboard();
    if (name === 'students') loadStudents();
    if (name === 'courses') loadCourses();
    if (name === 'attendance') loadAttendanceDropdowns();
    if (name === 'summary') { loadSummaryFilters(); loadSummary(); }
    if (name === 'board') loadBoardSelector();
}

// ============================================================
// STUDENT BOARD – Populate the student selector dropdown
// ============================================================
async function loadBoardSelector() {
    const sel = document.getElementById('board-student-select');
    const { data } = await fetchStudents();
    sel.innerHTML = '<option value="" disabled selected>Choose a student…</option>' +
        (data || []).map(s =>
            `<option value="${s.student_id}">${s.name} – ${s.department}</option>`
        ).join('');
}

// ============================================================
// STUDENT BOARD – Load all 5 panels for a selected student
// ============================================================
async function loadBoard() {
    const studentId = parseInt(document.getElementById('board-student-select').value);
    if (!studentId) return;

    // Show the board content area
    document.getElementById('board-content').style.display = 'block';

    // Find student details
    const { data: students } = await fetchStudents();
    const student = students?.find(s => s.student_id === studentId);
    if (!student) return;

    // Update profile card
    document.getElementById('board-avatar').textContent = student.name.charAt(0).toUpperCase();
    document.getElementById('board-name').textContent = student.name;
    document.getElementById('board-dept').textContent = student.department;

    // Load all panels in parallel
    const [summaryRes, asgnRes, libRes] = await Promise.all([
        DEMO_MODE
            ? Promise.resolve({ data: demoData.attendance_summary.filter(s => s.student_id === studentId) })
            : db.from('attendance_summary').select('*, courses(course_name, credits)').eq('student_id', studentId),
        DEMO_MODE
            ? Promise.resolve({ data: [] })
            : db.from('assignments').select('*, courses(course_name)').eq('student_id', studentId),
        DEMO_MODE
            ? Promise.resolve({ data: [] })
            : db.from('library').select('*').eq('student_id', studentId),
    ]);

    // Update profile stats
    const summaryRows = summaryRes.data || [];
    const avgPct = summaryRows.length
        ? (summaryRows.reduce((acc, r) => acc + parseFloat(r.percentage), 0) / summaryRows.length).toFixed(1)
        : '—';
    const asgnDone = (asgnRes.data || []).filter(a => a.status === 'Submitted').length;
    const booksCount = (libRes.data || []).filter(b => b.status === 'Borrowed').length;

    document.getElementById('board-avg-pct').textContent = avgPct !== '—' ? avgPct + '%' : '—';
    document.getElementById('board-assignments-done').textContent = asgnDone;
    document.getElementById('board-books').textContent = booksCount;

    // Render Attendance sub-tab
    const attBody = document.getElementById('board-attendance-tbody');
    if (!summaryRows.length) {
        attBody.innerHTML = '<tr><td colspan="6" class="empty-row">No attendance records yet.</td></tr>';
    } else {
        attBody.innerHTML = summaryRows.map(r => {
            const cname = DEMO_MODE
                ? (demoData.courses.find(c => c.course_id === r.course_id)?.course_name ?? '—')
                : (r.courses?.course_name ?? '—');
            const credits = DEMO_MODE
                ? (demoData.courses.find(c => c.course_id === r.course_id)?.credits ?? '—')
                : (r.courses?.credits ?? '—');
            const grade = getGrade(r.percentage);
            return `<tr>
                <td><strong>${cname}</strong></td>
                <td><span class="grade-badge grade-excellent">${credits} cr</span></td>
                <td>${r.attended_classes}</td>
                <td>${r.total_classes}</td>
                <td>${renderProgress(r.percentage)}</td>
                <td>${renderGrade(grade)}</td>
            </tr>`;
        }).join('');
    }

    // Load remaining panels
    await Promise.all([
        loadBoardSyllabus(),
        loadBoardLibrary(studentId, libRes.data),
        loadBoardAssignments(studentId, asgnRes.data),
        loadBoardRemarks(studentId),
    ]);
}

// ============================================================
// STUDENT BOARD – Switch sub-tab
// ============================================================
function switchBoardTab(name) {
    document.querySelectorAll('.board-tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
    document.querySelectorAll('.board-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`btab-${name}`).classList.add('active');
    document.getElementById(`btab-${name}`).setAttribute('aria-selected', 'true');
    document.getElementById(`bpanel-${name}`).classList.add('active');
}

// ============================================================
// STUDENT BOARD – Syllabus (not student-specific, course-wide)
// ============================================================
async function loadBoardSyllabus() {
    const tbody = document.getElementById('board-syllabus-tbody');
    const { data: courses } = await fetchCourses();

    // Populate course dropdowns in syllabus/assignment forms
    ['syl-course', 'asgn-course'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = '<option value="" disabled selected>Select course…</option>' +
            (courses || []).map(c => `<option value="${c.course_id}">${c.course_name}</option>`).join('');
    });

    if (DEMO_MODE) {
        tbody.innerHTML = `
            <tr><td><span class="grade-badge grade-good">Week 1</span></td><td>Data Structures</td><td>Introduction to Arrays</td><td><span class="grade-badge grade-excellent">✅ Done</span></td></tr>
            <tr><td><span class="grade-badge grade-good">Week 2</span></td><td>Data Structures</td><td>Stacks and Queues</td><td><span class="grade-badge grade-excellent">✅ Done</span></td></tr>
            <tr><td><span class="grade-badge grade-good">Week 3</span></td><td>Data Structures</td><td>Binary Trees</td><td><span class="grade-badge grade-poor">⏳ Pending</span></td></tr>`;
        return;
    }
    const { data, error } = await db.from('syllabus')
        .select('*, courses(course_name)')
        .order('week_number');
    if (error || !data?.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-row">No syllabus topics added yet.</td></tr>';
        return;
    }
    tbody.innerHTML = data.map(s => `
        <tr>
            <td><span class="grade-badge grade-good">Week ${s.week_number}</span></td>
            <td>${s.courses?.course_name ?? '—'}</td>
            <td>${s.topic}</td>
            <td>${s.is_completed
            ? '<span class="grade-badge grade-excellent">✅ Done</span>'
            : '<span class="grade-badge grade-poor">⏳ Pending</span>'}</td>
        </tr>`).join('');
}

async function addSyllabus(event) {
    event.preventDefault();
    const courseId = parseInt(document.getElementById('syl-course').value);
    const week = parseInt(document.getElementById('syl-week').value);
    const topic = document.getElementById('syl-topic').value.trim();
    if (!courseId || !week || !topic) { showToast('Fill all syllabus fields.', 'error'); return; }

    if (!DEMO_MODE) {
        const { error } = await db.from('syllabus').insert({ course_id: courseId, week_number: week, topic });
        if (error) { showToast(`Error: ${error.message}`, 'error'); return; }
    }
    showToast('Syllabus topic added!', 'success');
    document.getElementById('syl-week').value = '';
    document.getElementById('syl-topic').value = '';
    loadBoardSyllabus();
}

// ============================================================
// STUDENT BOARD – Library
// ============================================================
async function loadBoardLibrary(studentId, prefetchedData) {
    const tbody = document.getElementById('board-library-tbody');
    document.getElementById('lib-borrow-date').valueAsDate = new Date();

    let data = prefetchedData;
    if (!data) {
        const res = DEMO_MODE
            ? { data: [] }
            : await db.from('library').select('*').eq('student_id', studentId);
        data = res.data || [];
    }

    if (!data.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No books borrowed yet.</td></tr>';
        return;
    }
    tbody.innerHTML = data.map(b => {
        const isReturned = b.status === 'Returned';
        const badge = isReturned
            ? '<span class="grade-badge grade-excellent">✅ Returned</span>'
            : '<span class="grade-badge grade-poor">📖 Borrowed</span>';
        const action = isReturned ? '–' :
            `<button class="btn btn-ghost btn-sm" onclick="returnBook(${b.borrow_id})">↩ Return</button>`;
        return `<tr>
            <td><strong>${b.book_title}</strong></td>
            <td>${b.author || '—'}</td>
            <td>${b.borrow_date}</td>
            <td>${b.return_date || '—'}</td>
            <td>${badge}</td>
            <td>${action}</td>
        </tr>`;
    }).join('');
}

async function addLibraryBook(event) {
    event.preventDefault();
    const studentId = parseInt(document.getElementById('board-student-select').value);
    const title = document.getElementById('lib-title').value.trim();
    const author = document.getElementById('lib-author').value.trim();
    const date = document.getElementById('lib-borrow-date').value;
    if (!title || !date) { showToast('Book title and borrow date are required.', 'error'); return; }

    if (!DEMO_MODE) {
        const { error } = await db.from('library').insert({
            student_id: studentId, book_title: title, author: author || null, borrow_date: date
        });
        if (error) { showToast(`Error: ${error.message}`, 'error'); return; }
    }
    showToast(`"${title}" added to library!`, 'success');
    document.getElementById('lib-title').value = '';
    document.getElementById('lib-author').value = '';
    loadBoardLibrary(studentId, null);
    loadBoard();
}

async function returnBook(borrowId) {
    if (!DEMO_MODE) {
        const { error } = await db.from('library')
            .update({ status: 'Returned', return_date: new Date().toISOString().split('T')[0] })
            .eq('borrow_id', borrowId);
        if (error) { showToast(`Error: ${error.message}`, 'error'); return; }
    }
    showToast('Book marked as returned!', 'success');
    loadBoard();
}

// ============================================================
// STUDENT BOARD – Assignments
// ============================================================
async function loadBoardAssignments(studentId, prefetchedData) {
    const tbody = document.getElementById('board-assignments-tbody');
    let data = prefetchedData;
    if (!data) {
        const res = DEMO_MODE
            ? { data: [] }
            : await db.from('assignments').select('*, courses(course_name)').eq('student_id', studentId);
        data = res.data || [];
    }

    if (!data.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-row">No assignments yet.</td></tr>';
        return;
    }

    const statusBadge = s =>
        s === 'Submitted' ? '<span class="grade-badge grade-excellent">✅ Submitted</span>'
            : s === 'Late' ? '<span class="grade-badge grade-poor">⏰ Late</span>'
                : '<span class="grade-badge grade-good">⏳ Pending</span>';

    tbody.innerHTML = data.map(a => {
        const cname = DEMO_MODE ? '—' : (a.courses?.course_name ?? '—');
        const marks = a.marks_obtained !== null ? `${a.marks_obtained}/${a.max_marks}` : '—';
        return `<tr>
            <td><strong>${a.title}</strong></td>
            <td>${cname}</td>
            <td>${a.due_date || '—'}</td>
            <td>${statusBadge(a.status)}</td>
            <td>${marks}</td>
        </tr>`;
    }).join('');
}

async function addAssignment(event) {
    event.preventDefault();
    const studentId = parseInt(document.getElementById('board-student-select').value);
    const title = document.getElementById('asgn-title').value.trim();
    const courseId = parseInt(document.getElementById('asgn-course').value);
    const due = document.getElementById('asgn-due').value;
    const maxMarks = parseInt(document.getElementById('asgn-max').value) || 100;
    if (!title || !courseId) { showToast('Title and course are required.', 'error'); return; }

    if (!DEMO_MODE) {
        const { error } = await db.from('assignments').insert({
            student_id: studentId, course_id: courseId, title,
            due_date: due || null, max_marks: maxMarks
        });
        if (error) { showToast(`Error: ${error.message}`, 'error'); return; }
    }
    showToast(`Assignment "${title}" added!`, 'success');
    document.getElementById('asgn-title').value = '';
    loadBoardAssignments(studentId, null);
}

// ============================================================
// STUDENT BOARD – Remarks
// ============================================================
async function loadBoardRemarks(studentId) {
    const container = document.getElementById('board-remarks-list');
    let data = [];

    if (!DEMO_MODE) {
        const { data: rows } = await db.from('remarks')
            .select('*')
            .eq('student_id', studentId)
            .order('created_at', { ascending: false });
        data = rows || [];
    }

    if (!data.length) {
        container.innerHTML = '<p style="text-align:center;color:var(--clr-text-dim);padding:24px">No remarks yet.</p>';
        return;
    }

    const icons = { Positive: '✅', Negative: '⚠️', Neutral: '💬' };
    container.innerHTML = data.map(r => `
        <div class="remark-card remark-${r.remark_type.toLowerCase()}">
            <span class="remark-icon">${icons[r.remark_type] ?? '💬'}</span>
            <div class="remark-body">
                <p class="remark-text">${r.remark_text}</p>
                <p class="remark-meta">${r.remark_type} &nbsp;•&nbsp; ${new Date(r.created_at).toLocaleDateString()}</p>
            </div>
        </div>`).join('');
}

async function addRemark(event) {
    event.preventDefault();
    const studentId = parseInt(document.getElementById('board-student-select').value);
    const text = document.getElementById('rmk-text').value.trim();
    const type = document.getElementById('rmk-type').value;
    if (!text) { showToast('Remark text cannot be empty.', 'error'); return; }

    if (!DEMO_MODE) {
        const { error } = await db.from('remarks').insert({ student_id: studentId, remark_text: text, remark_type: type });
        if (error) { showToast(`Error: ${error.message}`, 'error'); return; }
    }
    showToast('Remark added!', 'success');
    document.getElementById('rmk-text').value = '';
    loadBoardRemarks(studentId);
}

// ============================================================
// BOOTSTRAP – Initialize app on page load
// ============================================================
window.addEventListener('DOMContentLoaded', async () => {
    // Set today's date as default for attendance form
    document.getElementById('att-date').valueAsDate = new Date();

    // Check if credentials have been updated
    if (
        SUPABASE_URL.includes('YOUR_PROJECT_ID') ||
        SUPABASE_ANON_KEY.includes('YOUR_ANON_PUBLIC_KEY')
    ) {
        DEMO_MODE = true;
        setConnectionStatus('demo', 'Demo Mode');
        showToast('Running in Demo Mode. Update Supabase credentials in app.js to connect live.', 'info');
    } else {
        // Test real connection
        try {
            const { error } = await db.from('students').select('count', { count: 'exact', head: true });
            if (error) throw error;
            setConnectionStatus('connected', 'Connected');
            showToast('Supabase connected successfully!', 'success');
        } catch (err) {
            setConnectionStatus('error', 'Connection Failed');
            showToast(`Supabase connection failed: ${err.message}. Switched to Demo Mode.`, 'error');
            DEMO_MODE = true;
        }
    }

    // Load initial dashboard data
    loadDashboard();
});

// ============================================================
// DATA LAYER – Abstracted fetch functions
// Returns data from Supabase or demoData depending on mode
// ============================================================

async function fetchStudents() {
    if (DEMO_MODE) return { data: [...demoData.students] };
    return db.from('students').select('*').order('student_id');
}

async function fetchCourses() {
    if (DEMO_MODE) return { data: [...demoData.courses] };
    return db.from('courses').select('*').order('course_id');
}

async function fetchAttendanceSummary({ studentId, courseId, grade } = {}) {
    if (DEMO_MODE) {
        let rows = demoData.attendance_summary.map(s => ({
            ...s,
            students: demoData.students.find(st => st.student_id === s.student_id),
            courses: demoData.courses.find(c => c.course_id === s.course_id),
        }));
        if (studentId) rows = rows.filter(r => r.student_id === parseInt(studentId));
        if (courseId) rows = rows.filter(r => r.course_id === parseInt(courseId));
        if (grade) rows = rows.filter(r => getGrade(r.percentage) === grade);
        return { data: rows };
    }

    let query = db
        .from('attendance_summary')
        .select('*, students(name, department), courses(course_name, credits)')
        .order('percentage', { ascending: false });

    if (studentId) query = query.eq('student_id', studentId);
    if (courseId) query = query.eq('course_id', courseId);
    return query;
}

async function fetchLowAttendance() {
    if (DEMO_MODE) {
        return {
            data: demoData.attendance_summary
                .filter(s => s.percentage < 75)
                .map(s => ({
                    ...s,
                    students: demoData.students.find(st => st.student_id === s.student_id),
                    courses: demoData.courses.find(c => c.course_id === s.course_id),
                }))
        };
    }
    return db
        .from('attendance_summary')
        .select('*, students(name, department), courses(course_name, credits)')
        .lt('percentage', 75)
        .order('percentage', { ascending: true });
}

async function fetchRecentAttendance() {
    if (DEMO_MODE) {
        return {
            data: [...demoData.attendance]
                .sort((a, b) => b.attendance_id - a.attendance_id)
                .slice(0, 15)
                .map(a => ({
                    ...a,
                    students: demoData.students.find(s => s.student_id === a.student_id),
                    courses: demoData.courses.find(c => c.course_id === a.course_id),
                }))
        };
    }
    return db
        .from('attendance')
        .select('*, students(name), courses(course_name)')
        .order('attendance_id', { ascending: false })
        .limit(15);
}

// ============================================================
// DASHBOARD – Load stats and tables
// ============================================================
async function loadDashboard() {
    const btnRefresh = document.getElementById('btn-refresh-dashboard');
    if (btnRefresh) btnRefresh.textContent = '⏳ Loading…';

    // Load all required data in parallel
    const [studentsRes, coursesRes, summaryRes, lowRes, attendanceRes] = await Promise.all([
        fetchStudents(),
        fetchCourses(),
        fetchAttendanceSummary(),
        fetchLowAttendance(),
        fetchRecentAttendance(),
    ]);

    // Update stat cards
    document.getElementById('stat-students').textContent = studentsRes.data?.length ?? '—';
    document.getElementById('stat-courses').textContent = coursesRes.data?.length ?? '—';
    document.getElementById('stat-records').textContent = (DEMO_MODE ? demoData.attendance.length : attendanceRes.data?.length) ?? '—';
    document.getElementById('stat-low').textContent = lowRes.data?.length ?? '—';

    // Render low-attendance table
    const lowBody = document.getElementById('low-attendance-body');
    if (!lowRes.data?.length) {
        lowBody.innerHTML = '<tr><td colspan="6" class="empty-row">🎉 No students with low attendance!</td></tr>';
    } else {
        lowBody.innerHTML = lowRes.data.map(row => {
            const grade = getGrade(row.percentage);
            return `
            <tr>
                <td><strong>${row.students?.name ?? '—'}</strong></td>
                <td>${row.students?.department ?? '—'}</td>
                <td>${row.courses?.course_name ?? '—'}</td>
                <td>${row.attended_classes} / ${row.total_classes}</td>
                <td>${renderProgress(row.percentage)}</td>
                <td>${renderGrade(grade)}</td>
            </tr>`;
        }).join('');
    }

    // Render all-students summary table
    const dashBody = document.getElementById('dash-summary-body');
    if (!summaryRes.data?.length) {
        dashBody.innerHTML = '<tr><td colspan="7" class="empty-row">No summary data yet. Add students and mark attendance!</td></tr>';
    } else {
        dashBody.innerHTML = summaryRes.data.map(row => {
            const grade = getGrade(row.percentage);
            return `
            <tr>
                <td><strong>${row.students?.name ?? '—'}</strong></td>
                <td>${row.students?.department ?? '—'}</td>
                <td>${row.courses?.course_name ?? '—'}</td>
                <td>${row.attended_classes}</td>
                <td>${row.total_classes}</td>
                <td>${renderProgress(row.percentage)}</td>
                <td>${renderGrade(grade)}</td>
            </tr>`;
        }).join('');
    }

    if (btnRefresh) btnRefresh.textContent = '🔄 Refresh';
}

// ============================================================
// STUDENTS – Load and display student list
// ============================================================
async function loadStudents() {
    const tbody = document.getElementById('students-tbody');
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Loading…</td></tr>';

    const { data, error } = await fetchStudents();
    if (error) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty-row">Error: ${error.message}</td></tr>`;
        return;
    }

    tbody.innerHTML = data.map(s => `
        <tr>
            <td><span class="grade-badge grade-good">#${s.student_id}</span></td>
            <td><strong>${s.name}</strong></td>
            <td>${s.department}</td>
            <td>
                <button
                    class="btn btn-danger btn-sm btn-icon-only"
                    onclick="deleteStudent(${s.student_id}, '${s.name.replace(/'/g, "\\'")}')"
                    title="Delete student"
                >
                    🗑️ Delete
                </button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="4" class="empty-row">No students found.</td></tr>';
}

// ============================================================
// STUDENTS – Delete a single student by ID
// ON DELETE CASCADE removes their attendance + summary too
// ============================================================
async function deleteStudent(id, name) {
    // Confirm before deleting
    if (!confirm(`Delete "${name}"?\n\nThis will also remove all their attendance records.`)) return;

    if (DEMO_MODE) {
        demoData.students = demoData.students.filter(s => s.student_id !== id);
        demoData.attendance = demoData.attendance.filter(a => a.student_id !== id);
        demoData.attendance_summary = demoData.attendance_summary.filter(s => s.student_id !== id);
        showToast(`"${name}" deleted! (Demo Mode)`, 'success');
    } else {
        const { error } = await db.from('students').delete().eq('student_id', id);
        if (error) { showToast(`Error: ${error.message}`, 'error'); return; }
        showToast(`"${name}" deleted successfully!`, 'success');
    }
    loadStudents();
    loadDashboard();
}

// ============================================================
// STUDENTS – Delete ALL students (and all related data)
// ============================================================
async function deleteAllStudents() {
    const { data } = await fetchStudents();
    const count = data?.length ?? 0;
    if (count === 0) { showToast('No students to delete.', 'info'); return; }

    if (!confirm(`Delete ALL ${count} student(s)?\n\nThis will permanently remove all students, attendance records, and summaries.`)) return;

    if (DEMO_MODE) {
        demoData.students = [];
        demoData.attendance = [];
        demoData.attendance_summary = [];
        showToast('All students deleted! (Demo Mode)', 'success');
    } else {
        // Delete all students – CASCADE removes attendance + summary
        const { error } = await db.from('students').delete().neq('student_id', 0);
        if (error) { showToast(`Error: ${error.message}`, 'error'); return; }
        showToast('All students deleted successfully!', 'success');
    }
    loadStudents();
    loadDashboard();
}

// ============================================================
// STUDENTS – Add a new student
// ============================================================
async function addStudent(event) {
    event.preventDefault();

    const name = document.getElementById('student-name').value.trim();
    const dept = document.getElementById('student-dept').value;

    if (!name || !dept) {
        showToast('Please fill in all fields.', 'error');
        return;
    }

    const btn = document.getElementById('btn-add-student');
    btn.disabled = true;
    btn.textContent = '⏳ Adding…';

    if (DEMO_MODE) {
        // Demo mode: push to in-memory store
        demoData.students.push({
            student_id: demoData.nextStudentId++,
            name,
            department: dept,
        });
        showToast(`Student "${name}" added! (Demo Mode)`, 'success');
    } else {
        const { error } = await db.from('students').insert({ name, department: dept });
        if (error) {
            showToast(`Error: ${error.message}`, 'error');
            btn.disabled = false; btn.textContent = '🎓 Add Student';
            return;
        }
        showToast(`Student "${name}" added successfully!`, 'success');
    }

    document.getElementById('student-form').reset();
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">🎓</span> Add Student';
    loadStudents();
}

// ============================================================
// COURSES – Load and display courses list
// ============================================================
async function loadCourses() {
    const tbody = document.getElementById('courses-tbody');
    tbody.innerHTML = '<tr><td colspan="3" class="empty-row">Loading…</td></tr>';

    const { data, error } = await fetchCourses();
    if (error) {
        tbody.innerHTML = `<tr><td colspan="3" class="empty-row">Error: ${error.message}</td></tr>`;
        return;
    }

    tbody.innerHTML = data.map(c => `
        <tr>
            <td><span class="grade-badge grade-good">#${c.course_id}</span></td>
            <td><strong>${c.course_name}</strong></td>
            <td><span class="grade-badge grade-excellent">${c.credits} cr</span></td>
        </tr>
    `).join('') || '<tr><td colspan="3" class="empty-row">No courses found.</td></tr>';
}

// ============================================================
// COURSES – Add a new course
// ============================================================
async function addCourse(event) {
    event.preventDefault();

    const name = document.getElementById('course-name').value.trim();
    const credits = parseInt(document.getElementById('course-credits').value);

    if (!name || !credits || credits < 1) {
        showToast('Please fill in all fields with valid values.', 'error');
        return;
    }

    const btn = document.getElementById('btn-add-course');
    btn.disabled = true;
    btn.textContent = '⏳ Adding…';

    if (DEMO_MODE) {
        demoData.courses.push({
            course_id: demoData.nextCourseId++,
            course_name: name,
            credits,
        });
        showToast(`Course "${name}" added! (Demo Mode)`, 'success');
    } else {
        const { error } = await db.from('courses').insert({ course_name: name, credits });
        if (error) {
            showToast(`Error: ${error.message}`, 'error');
            btn.disabled = false; btn.textContent = '📚 Add Course';
            return;
        }
        showToast(`Course "${name}" added successfully!`, 'success');
    }

    document.getElementById('course-form').reset();
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">📚</span> Add Course';
    loadCourses();
}

// ============================================================
// ATTENDANCE – Load dropdowns with students and courses
// ============================================================
async function loadAttendanceDropdowns() {
    const [studentsRes, coursesRes] = await Promise.all([fetchStudents(), fetchCourses()]);

    // Populate student select
    const studentSel = document.getElementById('att-student');
    studentSel.innerHTML = '<option value="" disabled selected>Select student…</option>' +
        (studentsRes.data || []).map(s =>
            `<option value="${s.student_id}">${s.name} – ${s.department}</option>`
        ).join('');

    // Populate course select
    const courseSel = document.getElementById('att-course');
    courseSel.innerHTML = '<option value="" disabled selected>Select course…</option>' +
        (coursesRes.data || []).map(c =>
            `<option value="${c.course_id}">${c.course_name} (${c.credits} cr)</option>`
        ).join('');

    // Load recent records
    loadRecentAttendance();
}

// ============================================================
// ATTENDANCE – Toggle Present/Absent UI
// ============================================================
function setStatus(value) {
    document.getElementById('att-status').value = value;

    const presentBtn = document.getElementById('status-present-btn');
    const absentBtn = document.getElementById('status-absent-btn');

    if (value === 'Present') {
        presentBtn.classList.add('active');
        absentBtn.classList.remove('active');
        presentBtn.setAttribute('aria-pressed', 'true');
        absentBtn.setAttribute('aria-pressed', 'false');
    } else {
        absentBtn.classList.add('active');
        presentBtn.classList.remove('active');
        absentBtn.setAttribute('aria-pressed', 'true');
        presentBtn.setAttribute('aria-pressed', 'false');
    }
}

// ============================================================
// ATTENDANCE – Mark attendance for a student
// ============================================================
async function markAttendance(event) {
    event.preventDefault();

    const studentId = parseInt(document.getElementById('att-student').value);
    const courseId = parseInt(document.getElementById('att-course').value);
    const date = document.getElementById('att-date').value;
    const status = document.getElementById('att-status').value;

    if (!studentId || !courseId || !date || !status) {
        showToast('Please fill in all attendance fields.', 'error');
        return;
    }

    const btn = document.getElementById('btn-mark-attendance');
    btn.disabled = true;
    btn.textContent = '⏳ Submitting…';

    if (DEMO_MODE) {
        // Check for duplicate in demo mode
        const duplicate = demoData.attendance.find(a =>
            a.student_id === studentId &&
            a.course_id === courseId &&
            a.date === date
        );

        if (duplicate) {
            showToast('⚠️ Duplicate! Attendance already marked for this student, course, and date.', 'error');
        } else {
            // Insert into demo attendance
            demoData.attendance.push({
                attendance_id: demoData.nextAttendanceId++,
                student_id: studentId, course_id: courseId, date, status
            });

            // Recalculate demo summary (mirrors AFTER INSERT trigger logic)
            const allForPair = demoData.attendance.filter(
                a => a.student_id === studentId && a.course_id === courseId
            );
            const total = allForPair.length;
            const attended = allForPair.filter(a => a.status === 'Present').length;
            const pct = total > 0 ? Math.round((attended / total) * 10000) / 100 : 0;

            const existingIdx = demoData.attendance_summary.findIndex(
                s => s.student_id === studentId && s.course_id === courseId
            );
            const summaryRow = { student_id: studentId, course_id: courseId, total_classes: total, attended_classes: attended, percentage: pct };
            if (existingIdx >= 0) demoData.attendance_summary[existingIdx] = summaryRow;
            else demoData.attendance_summary.push(summaryRow);

            showToast(`Attendance marked as "${status}"! (Demo Mode)`, 'success');
        }
    } else {
        const { error } = await db.from('attendance').insert({
            student_id: studentId, course_id: courseId, date, status
        });

        if (error) {
            // Duplicate key or trigger exception
            const msg = error.message.includes('Duplicate')
                ? '⚠️ Duplicate! Attendance already marked for this student, course, and date.'
                : `Error: ${error.message}`;
            showToast(msg, 'error');
            btn.disabled = false;
            btn.innerHTML = '<span class="btn-icon">📝</span> Submit Attendance';
            return;
        }
        showToast(`Attendance marked as "${status}" successfully!`, 'success');
    }

    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">📝</span> Submit Attendance';
    loadRecentAttendance();
}

// ============================================================
// ATTENDANCE – Load recent records table
// ============================================================
async function loadRecentAttendance() {
    const tbody = document.getElementById('recent-attendance-tbody');
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Loading…</td></tr>';

    const { data, error } = await fetchRecentAttendance();
    if (error) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty-row">Error: ${error.message}</td></tr>`;
        return;
    }

    tbody.innerHTML = (data || []).map(a => {
        const isPresent = a.status === 'Present';
        const badge = `<span class="status-badge ${isPresent ? 'status-badge-present' : 'status-badge-absent'}">
            ${isPresent ? '✅' : '❌'} ${a.status}
        </span>`;
        return `
        <tr>
            <td><strong>${a.students?.name ?? '—'}</strong></td>
            <td>${a.courses?.course_name ?? '—'}</td>
            <td>${a.date}</td>
            <td>${badge}</td>
        </tr>`;
    }).join('') || '<tr><td colspan="4" class="empty-row">No records yet.</td></tr>';
}

// ============================================================
// SUMMARY – Populate filter dropdowns
// ============================================================
async function loadSummaryFilters() {
    const [studentsRes, coursesRes] = await Promise.all([fetchStudents(), fetchCourses()]);

    const studentFilter = document.getElementById('filter-student');
    studentFilter.innerHTML = '<option value="">All Students</option>' +
        (studentsRes.data || []).map(s =>
            `<option value="${s.student_id}">${s.name}</option>`
        ).join('');

    const courseFilter = document.getElementById('filter-course');
    courseFilter.innerHTML = '<option value="">All Courses</option>' +
        (coursesRes.data || []).map(c =>
            `<option value="${c.course_id}">${c.course_name}</option>`
        ).join('');
}

// ============================================================
// SUMMARY – Load and display attendance summary with grades
// ============================================================
async function loadSummary() {
    const tbody = document.getElementById('summary-tbody');
    tbody.innerHTML = '<tr><td colspan="8" class="empty-row">Loading…</td></tr>';

    const studentId = document.getElementById('filter-student').value;
    const courseId = document.getElementById('filter-course').value;
    const grade = document.getElementById('filter-grade').value;

    const { data, error } = await fetchAttendanceSummary({ studentId, courseId, grade });

    if (error) {
        tbody.innerHTML = `<tr><td colspan="8" class="empty-row">Error: ${error.message}</td></tr>`;
        return;
    }

    // Apply grade filter in-memory for demo or post-fetch filtering
    let rows = data || [];
    if (grade) rows = rows.filter(r => getGrade(r.percentage) === grade);

    tbody.innerHTML = rows.map(row => {
        const g = getGrade(row.percentage);
        return `
        <tr>
            <td><strong>${row.students?.name ?? '—'}</strong></td>
            <td>${row.students?.department ?? '—'}</td>
            <td>${row.courses?.course_name ?? '—'}</td>
            <td><span class="grade-badge grade-excellent">${row.courses?.credits ?? '—'}</span></td>
            <td>${row.attended_classes}</td>
            <td>${row.total_classes}</td>
            <td>${renderProgress(row.percentage)}</td>
            <td>${renderGrade(g)}</td>
        </tr>`;
    }).join('') || '<tr><td colspan="8" class="empty-row">No records match the selected filters.</td></tr>';
}
