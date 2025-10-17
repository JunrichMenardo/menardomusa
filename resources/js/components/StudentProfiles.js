import React, { useEffect, useState } from "react";
import axios from 'axios';
import "../../sass/StudentProfiles.scss";

function StudentProfiles() {
    const [students, setStudents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    const [form, setForm] = useState({
        student_id: "",
        first_name: "",
        last_name: "",
        gender: "",
        birthdate: "",
        email: "",
        phone: "",
        course_id: "",
        department_id: "",
        year_level: "",
        academic_year_id: ""
    });
    const [editingId, setEditingId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [courseFilter, setCourseFilter] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("");

    // Fetch students + courses
    useEffect(() => {
        const token = localStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        axios.get('/api/students', { headers })
            .then(res => {
                setStudents(res.data);
            })
            .catch(err => console.error('Error fetching students:', err));

        axios.get('/api/courses', { headers })
            .then(res => setCourses(res.data))
            .catch(err => console.error('Error fetching courses:', err));

        axios.get('/api/academic-years', { headers })
            .then(res => setAcademicYears(res.data))
            .catch(err => console.error('Error fetching academic years:', err));

        axios.get('/api/departments', { headers })
            .then(res => setDepartments(res.data))
            .catch(err => console.error('Error fetching departments:', err));
    }, []);

    // robust helper to extract and format birthdate from various possible keys/paths
    const formatDate = (input, fallbackObj = null) => {
        // If explicit primitive provided
        if (!input && !fallbackObj) return '—';
        const tryParse = (val) => {
            if (!val && val !== 0) return null;
            if (typeof val === 'string' || typeof val === 'number') {
                const dt = new Date(val);
                if (!isNaN(dt)) return dt.toLocaleDateString();
                return String(val);
            }
            return null;
        };

        // Check direct input first
        const direct = tryParse(input);
        if (direct) return direct;

        // If the input is an object, try common keys and known nested containers only.
        const keys = ['birthdate','birth_date','dob','date_of_birth','birth','birthday'];
        const profileKeys = ['profile','details','meta','person'];
        const findInObject = (obj, visited = new Set()) => {
            if (!obj || typeof obj !== 'object' || visited.has(obj)) return null;
            visited.add(obj);
            for (const k of keys) {
                if (k in obj && obj[k]) {
                    const p = tryParse(obj[k]);
                    if (p) return p;
                }
            }
            for (const pk of profileKeys) {
                if (pk in obj && obj[pk]) {
                    const p = findInObject(obj[pk], visited);
                    if (p) return p;
                }
            }
            return null;
        };

        // prefer searching the input object first (if object)
        if (typeof input === 'object') {
            const fromInput = findInObject(input);
            if (fromInput) return fromInput;
        }

        // if fallbackObj provided (e.g., the whole student record), search it
        if (fallbackObj && typeof fallbackObj === 'object') {
            const fromFallback = findInObject(fallbackObj);
            if (fromFallback) return fromFallback;
        }

        return '—';
    };

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Convert course_id to course name expected by backend
        const selectedCourse = courses.find(c => String(c.id) === String(form.course_id));
        const combinedName = `${(form.first_name || '').trim()} ${(form.last_name || '').trim()}`.trim();

        const basePayload = {
            name: combinedName,
            gender: form.gender,
            email: form.email,
            birthdate: form.birthdate || null,
            phone: form.phone || null,
            course: selectedCourse ? selectedCourse.name : form.course_id,
            department_id: form.department_id || null,
            year_level: form.year_level,
            academic_year_id: form.academic_year_id || null,
        };

        const payload = editingId ? basePayload : { student_id: form.student_id || null, ...basePayload };

        try {
            const url = editingId ? `/api/students/${editingId}` : "/api/students";
            const method = editingId ? 'put' : 'post';
            const token = localStorage.getItem('token');
            const headers = token ? { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${token}` } : { 'Content-Type': 'application/json', Accept: 'application/json' };

            let data;
            try {
                const res = await axios({ method, url, data: payload, headers });
                data = res.data;
            } catch (err) {
                const payloadErr = err.response?.data || err.message || err;
                console.error('Failed to add/update student', payloadErr);
                alert(typeof payloadErr === 'string' ? payloadErr : (payloadErr.message || JSON.stringify(payloadErr)));
                return;
            }

            // If backend didn't include department relation, enrich it locally so UI shows department name immediately
            if (!data.department && payload.department_id) {
                const dep = departments.find(d => String(d.id) === String(payload.department_id));
                if (dep) data.department = dep;
            }

            if (editingId) {
                // update existing in list (use functional updater to avoid stale state)
                setStudents(prev => prev.map(s => s.id === data.id ? data : s));
                setEditingId(null);
            } else {
                setStudents(prev => [...prev, data]);
            }
            setForm({
                student_id: "",
                first_name: "",
                last_name: "",
                gender: "",
                birthdate: "",
                email: "",
                phone: "",
                course_id: "",
                department_id: "",
                year_level: "",
                academic_year_id: ""
            });
        } catch (err) {
            console.error("Error adding student:", err);
        }
    };

    const startEdit = (student) => {
        setEditingId(student.id);
        // Map course string back to course_id if possible
        let course_id = "";
        if (student.course && typeof student.course === 'object' && student.course.id) {
            course_id = student.course.id;
        } else if (typeof student.course === 'string' && student.course.length) {
            const matched = courses.find(c => c.name === student.course);
            if (matched) course_id = matched.id;
        }

        setForm({
            student_id: student.student_id || "",
            // split stored full name into first/last for editing convenience
            first_name: (student.name || '').split(' ').slice(0, -1).join(' ') || (student.name || ''),
            last_name: (student.name || '').split(' ').slice(-1).join('') || '',
            gender: student.gender || "",
            birthdate: (student.birthdate && typeof student.birthdate === 'string') ? student.birthdate.split('T')[0] : (student.birthdate || ""),
            email: student.email || "",
            phone: student.phone || "",
            course_id: course_id,
            department_id: student.department_id || (student.department && student.department.id) || "",
            year_level: String(student.year_level || ""),
            academic_year_id: student.academic_year_id || (student.academic_year && student.academic_year.id) || ""
        });
        // open the modal for editing
        setShowAddModal(true);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setForm({
            student_id: "",
            name: "",
            gender: "",
            birthdate: "",
            email: "",
            phone: "",
            course_id: "",
            department_id: "",
            year_level: "",
            academic_year_id: ""
        });
        setShowAddModal(false);
    };

    const deleteStudent = async (id) => {
        if (!confirm('Delete this student?')) return;
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            await axios.delete(`/api/students/${id}`, { headers });
            setStudents(students.filter(s => s.id !== id));
        } catch (err) {
            console.error('Error deleting student', err.response?.data || err.message || err);
        }
    };

    const archiveStudent = async (id) => {
        if (!confirm('Archive this student?')) return;
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            await axios.post(`/api/archive/students/${id}`, null, { headers });
            setStudents(students.filter(s => s.id !== id));
        } catch (err) {
            console.error('Error archiving student', err.response?.data || err.message || err);
        }
    };

    return (
        <div className="page student-profiles">
            <h2>Student Profiles</h2>

            {/* debug output removed */}

            {/* Add button and modal trigger - search input spans the header */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
                <button className="primary" onClick={() => { setEditingId(null); setForm({ student_id: "", first_name: "", last_name: "", gender: "", birthdate: "", email: "", phone: "", course_id: "", department_id: "", year_level: "", academic_year_id: "" }); setShowAddModal(true); }}>+ Add Student</button>

                <select value={courseFilter} onChange={e => setCourseFilter(e.target.value)} style={{ minWidth: 220, padding: '6px' }}>
                    <option value="">All Courses</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>

                <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} style={{ minWidth: 200, padding: '6px' }}>
                    <option value="">All Departments</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>

                <input
                    type="search"
                    placeholder="Search students by name, id, email, course or department..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ flex: 1, padding: '8px 12px' }}
                />
            </div>

            {/* Modal for Add / Edit */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{editingId ? 'Edit Student' : 'Add New Student'}</h3>
                            <button className="close" onClick={() => setShowAddModal(false)}>×</button>
                        </div>
                        <div className="modal-body">
                            <form onSubmit={async (e) => { await handleSubmit(e); setShowAddModal(false); }} className="student-form">
                            <input
                                type="text"
                                name="first_name"
                                value={form.first_name}
                                placeholder="First Name"
                                onChange={handleChange}
                                required
                            />
                            <input
                                type="text"
                                name="student_id"
                                value={form.student_id}
                                placeholder="Student ID"
                                onChange={handleChange}
                                required={!editingId}
                                disabled={!!editingId}
                            />
                            <input
                                type="text"
                                name="last_name"
                                value={form.last_name}
                                placeholder="Last Name"
                                onChange={handleChange}
                                required
                            />
                            <select name="gender" value={form.gender} onChange={handleChange} required>
                                <option value="">Select Gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                            <input
                                type="date"
                                name="birthdate"
                                value={form.birthdate}
                                onChange={handleChange}
                                required={!editingId}
                            />
                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                placeholder="Email"
                                onChange={handleChange}
                                required
                            />
                            <input
                                type="text"
                                name="phone"
                                value={form.phone}
                                placeholder="Phone"
                                onChange={handleChange}
                            />
                            <select name="course_id" value={form.course_id} onChange={handleChange} required>
                                <option value="">Select Course</option>
                                {courses.map(course => (
                                    <option key={course.id} value={course.id}>{course.name}</option>
                                ))}
                            </select>
                            <select name="department_id" value={form.department_id || ''} onChange={handleChange}>
                                <option value="">Select Department</option>
                                {departments.map(dep => (
                                    <option key={dep.id} value={dep.id}>{dep.name}</option>
                                ))}
                            </select>
                            <select name="academic_year_id" value={form.academic_year_id || ''} onChange={handleChange}>
                                <option value="">Select Academic Year</option>
                                {academicYears.map(y => (
                                    <option key={y.id} value={y.id}>{y.year}</option>
                                ))}
                            </select>
                            <select name="year_level" value={form.year_level} onChange={handleChange} required>
                                <option value="">Select Year Level</option>
                                <option value="1">1st Year</option>
                                <option value="2">2nd Year</option>
                                <option value="3">3rd Year</option>
                                <option value="4">4th Year</option>
                                <option value="5">5th Year</option>
                            </select>
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                <button type="button" className="btn-cancel" onClick={cancelEdit}>Cancel</button>
                                <button type="submit" className="btn-add">{editingId ? 'Save' : 'Add Student'}</button>
                            </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Table Container */}
            <div className="table-container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3>All Students</h3>
                </div>
                <table className="student-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Student ID</th>
                            <th>Full Name</th>
                            <th>Gender</th>
                            <th>Birthdate</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Course</th>
                            <th>Department</th>
                            <th>Year Level</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students
                            .filter(s => {
                                // Helper: derive course id for the student from multiple possible shapes
                                const getStudentCourseId = (st) => {
                                    if (!st) return null;
                                    if (st.course && typeof st.course === 'object' && st.course.id) return String(st.course.id);
                                    if (st.course && typeof st.course === 'string') {
                                        const matched = courses.find(c => String(c.name) === String(st.course));
                                        if (matched) return String(matched.id);
                                    }
                                    if (st.course_id) return String(st.course_id);
                                    return null;
                                };

                                const getStudentDepartmentId = (st) => {
                                    if (!st) return null;
                                    if (st.department && typeof st.department === 'object' && st.department.id) return String(st.department.id);
                                    if (st.department && typeof st.department === 'string') {
                                        const matched = departments.find(d => String(d.name) === String(st.department));
                                        if (matched) return String(matched.id);
                                    }
                                    if (st.department_id) return String(st.department_id);
                                    return null;
                                };

                                // course/department filters
                                if (courseFilter) {
                                    const courseId = getStudentCourseId(s);
                                    if (courseId !== String(courseFilter)) return false;
                                }
                                if (departmentFilter) {
                                    const depId = getStudentDepartmentId(s);
                                    if (depId !== String(departmentFilter)) return false;
                                }

                                if (!searchQuery) return true;
                                const q = searchQuery.toLowerCase();
                                const courseName = (s.course && typeof s.course === 'object') ? s.course.name : (s.course || '');
                                const departmentName = (s.department && typeof s.department === 'object') ? s.department.name : (s.department || '');
                                return (
                                    String(s.name || '').toLowerCase().includes(q) ||
                                    String(s.student_id || '').toLowerCase().includes(q) ||
                                    String(s.email || '').toLowerCase().includes(q) ||
                                    String(courseName || '').toLowerCase().includes(q) ||
                                    String(departmentName || '').toLowerCase().includes(q)
                                );
                            })
                            .map((s, i) => (
                            <tr key={s.id}>
                                <td>{i + 1}</td>
                                <td>{s.student_id}</td>
                                <td>{s.name}</td>
                                <td>{s.gender}</td>
                                <td>{formatDate(s.birthdate, s)}</td>
                                <td>{s.email}</td>
                                <td>{s.phone}</td>
                                <td>{
                                    // Render course name from relation, or resolve via courses list, or fallback to raw value
                                    (s.course && typeof s.course === 'object' && s.course.name) ? s.course.name
                                    : (s.course && typeof s.course === 'string') ? s.course
                                    : (s.course_id ? (courses.find(c => String(c.id) === String(s.course_id))?.name || 'N/A') : 'N/A')
                                }</td>
                                <td>{
                                    // Render department name from relation, or resolve via departments list, or fallback to raw value
                                    (s.department && typeof s.department === 'object' && s.department.name) ? s.department.name
                                    : (s.department && typeof s.department === 'string') ? s.department
                                    : (s.department_id ? (departments.find(d => String(d.id) === String(s.department_id))?.name || 'N/A') : 'N/A')
                                }</td>
                                <td>{s.year_level}</td>
                                <td>
                                    <button className="edit-btn" onClick={() => startEdit(s)}>Edit</button>
                                        <button className="delete-btn" onClick={() => deleteStudent(s.id)} style={{ marginLeft: 8 }}>Delete</button>
                                        <button className="archive-btn" onClick={() => archiveStudent(s.id)} style={{ marginLeft: 8 }}>Archive</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default StudentProfiles;
