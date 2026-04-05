# 🎓 AttendAce – Attendance Tracking System

A complete full-stack Attendance Tracking System built with **Supabase (PostgreSQL)** as the backend and a modern **HTML/CSS/JavaScript** frontend.

---

## 📁 Project Structure

```
attendance-system/
├── database/
│   ├── schema.sql        ← Full SQL: tables, triggers, functions, view, index, sample data
│   └── queries.sql       ← Verification queries to test the database
├── frontend/
│   ├── index.html        ← Complete single-page application
│   ├── style.css         ← Premium dark glassmorphism UI
│   └── app.js            ← Supabase client + all JS logic
└── README.md             ← This file
```

---

## ⚙️ Step-by-Step Setup Guide

### STEP 1 – Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign up (free)
2. Click **"New Project"**
3. Give it a name (e.g., `AttendAce`) and set a database password
4. Wait ~2 minutes for provisioning

---

### STEP 2 – Run the SQL Schema

1. In your Supabase dashboard, click **"SQL Editor"** in the left sidebar
2. Click **"New Query"**
3. Open `database/schema.sql` from this project
4. **Copy the entire file contents** and paste into the editor
5. Click **"Run"** (or press `Ctrl+Enter`)

✅ This will create:
- `students`, `courses`, `attendance`, `attendance_summary` tables
- `prevent_duplicate_attendance` BEFORE INSERT trigger
- `update_attendance_summary` AFTER INSERT trigger
- `get_grade(percentage)` function
- `low_attendance` view
- Composite index on `(student_id, course_id, date)`
- 5 sample students, 5 sample courses, and attendance records

---

### STEP 3 – Get Your Supabase Credentials

1. In your Supabase dashboard, click **"Settings"** → **"API"**
2. Copy:
   - **Project URL** (looks like `https://xyzabc.supabase.co`)
   - **anon / public** key (a long JWT string)

---

### STEP 4 – Configure the Frontend

1. Open `frontend/app.js`
2. Find these two lines near the top:

```js
const SUPABASE_URL      = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_PUBLIC_KEY_HERE';
```

3. Replace with your actual credentials:

```js
const SUPABASE_URL      = 'https://xyzabc.supabase.co';        // ← your URL
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVC...'; // ← your key
```

---

### STEP 5 – Run the Frontend

Since it's a plain HTML project, **no build step is needed**.

**Option A – Open directly in browser:**
- Double-click `frontend/index.html`
- Works immediately in Chrome, Firefox, Edge

**Option B – Use VS Code Live Server:**
- Install the "Live Server" extension in VS Code
- Right-click `index.html` → "Open with Live Server"

**Option C – Simple local server (Python):**
```bash
cd attendance-system/frontend
python -m http.server 8080
# Then open http://localhost:8080
```

---

## 🎯 Features

| Feature | Description |
|---|---|
| 📊 Dashboard | Stats cards + low-attendance alert table + full summary |
| 🎓 Students | Add students with name & department |
| 📚 Courses | Add courses with name & credit hours |
| ✅ Mark Attendance | Mark Present/Absent with duplicate prevention |
| 📈 Summary | Filtered view with percentage bar + grade badges |
| 🔔 Toast Alerts | Success/error/info notifications |
| 🌐 Demo Mode | Auto-activates if credentials aren't set – no setup needed to preview |

---

## 🗄️ Database Design

### Tables

```
students            courses
──────────────      ──────────────────
student_id (PK)     course_id (PK)
name                course_name
department          credits

attendance                          attendance_summary
────────────────────────────────    ──────────────────────────────────
attendance_id (PK)                  student_id (FK → students) ┐ PK
student_id    (FK → students)       course_id  (FK → courses)  ┘
course_id     (FK → courses)        total_classes
date                                attended_classes
status (CHECK: Present/Absent)      percentage
```

### Triggers

| Trigger | Fires | Action |
|---|---|---|
| `trg_prevent_duplicate` | BEFORE INSERT on `attendance` | Raises error if same student+course+date exists |
| `trg_update_summary` | AFTER INSERT on `attendance` | Recalculates and upserts `attendance_summary` |

### Grade Logic

```
percentage ≥ 85  →  Excellent
percentage ≥ 65  →  Good
percentage < 65  →  Poor
```

---

## ✅ Verification Queries

After running `schema.sql`, run these in the SQL Editor to verify everything works:

```sql
-- 1. Check all students
SELECT * FROM students;

-- 2. Check attendance summary with grades
SELECT s.name, c.course_name, a.percentage, get_grade(a.percentage) AS grade
FROM attendance_summary a
JOIN students s ON s.student_id = a.student_id
JOIN courses  c ON c.course_id  = a.course_id;

-- 3. Check low attendance view
SELECT * FROM low_attendance;

-- 4. Test duplicate prevention (should FAIL with error)
INSERT INTO attendance (student_id, course_id, date, status)
VALUES (1, 1, '2024-01-10', 'Present');

-- 5. Test get_grade function
SELECT get_grade(90), get_grade(70), get_grade(50);
```

---

## 🔒 Supabase Row Level Security (RLS)

> For a college demo, RLS can be disabled. For production, enable it.

To allow the frontend to read/write data via the anon key, run in SQL Editor:

```sql
-- Allow public read/write (demo only – disable RLS)
ALTER TABLE students           DISABLE ROW LEVEL SECURITY;
ALTER TABLE courses            DISABLE ROW LEVEL SECURITY;
ALTER TABLE attendance         DISABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_summary DISABLE ROW LEVEL SECURITY;
```

---

## 🚀 Technologies Used

| Layer | Technology |
|---|---|
| Database | Supabase (PostgreSQL) |
| Backend Logic | PostgreSQL Triggers, Functions, Views |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Supabase Client | `@supabase/supabase-js` v2 (CDN) |
| Fonts | Google Fonts (Inter + Space Grotesk) |

---

## 👨‍🎓 College Submission Notes

- **Demo Mode**: The app works offline with sample data if Supabase is not configured
- **No npm/build tools required**: Just open `index.html` in a browser
- **Well-commented**: Both SQL and JavaScript code are extensively documented
- **All requirements met**: Tables, triggers, functions, view, index, grades, and frontend
