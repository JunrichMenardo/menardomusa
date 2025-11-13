import React, { useEffect, useState } from "react";
import "../../sass/SystemSettings.scss";
import axios from 'axios';

function SystemSettings() {
    const [departments, setDepartments] = useState([]);
    const [courses, setCourses] = useState([]);
    const [years, setYears] = useState([]);
    const [students, setStudents] = useState([]);
    const [facultiesList, setFacultiesList] = useState([]);
    const [archivedStudents, setArchivedStudents] = useState([]);
    const [archivedFaculties, setArchivedFaculties] = useState([]);
    const [archivedCourses, setArchivedCourses] = useState([]);
    const [archivedDepartments, setArchivedDepartments] = useState([]);
    const [archivedYears, setArchivedYears] = useState([]);
    const [archiveTab, setArchiveTab] = useState('students'); // 'students' | 'faculties'
    const [activeTab, setActiveTab] = useState('courses'); // 'courses' | 'departments' | 'years' | 'archives'

    // Department form states
    const [deptName, setDeptName] = useState("");
    const [deptCode, setDeptCode] = useState("");
    const [deptErrors, setDeptErrors] = useState(null);

    // Course form state
    const [courseForm, setCourseForm] = useState({ name: "", code: "", department_id: "" });
    const [courseErrors, setCourseErrors] = useState(null);

    // Academic year form state
        const [yearForm, setYearForm] = useState({ year: "", active: false });
        const [yearEnrollments, setYearEnrollments] = useState({ students: [], faculties: [], enrollAllStudents: false });
    // grouping / UI state for pickers (folder-like groups by academic year)
    const [expandedStudentGroups, setExpandedStudentGroups] = useState({});
    const [expandedFacultyGroups, setExpandedFacultyGroups] = useState({});
    // top-level folder open state (Students and Faculties folders)
    const [studentsFolderOpen, setStudentsFolderOpen] = useState(false);
    const [facultiesFolderOpen, setFacultiesFolderOpen] = useState(false);
        const [yearModalState, setYearModalState] = useState({ loading: false, message: null, error: null });
        const [yearErrors, setYearErrors] = useState(null);
        const [studentsFilter, setStudentsFilter] = useState('');
        const [facultiesFilter, setFacultiesFilter] = useState('');

        // Modal visibility states for add forms
        const [showDeptModal, setShowDeptModal] = useState(false);
        const [showCourseModal, setShowCourseModal] = useState(false);
        const [showYearModal, setShowYearModal] = useState(false);

        // Search/filter states for each tab
        const [coursesSearch, setCoursesSearch] = useState('');
        const [departmentsSearch, setDepartmentsSearch] = useState('');
        const [yearsSearch, setYearsSearch] = useState('');
        const [archivesSearch, setArchivesSearch] = useState('');
        // Editing states (null = creating)
        const [editingCourseId, setEditingCourseId] = useState(null);
        const [editingDeptId, setEditingDeptId] = useState(null);
        const [editingYearId, setEditingYearId] = useState(null);

        // Refs removed: no runtime underline required

    // Fetch initial data
    // Helper to call API endpoints with credentials and unified error handling
    // No auth UI here (we're allowing unauthenticated access for dev)

    const apiFetch = async (path, options = {}) => {
        const headers = { Accept: 'application/json', ...(options.headers || {}) };
        const token = localStorage.getItem('token');
        if (token && !headers.Authorization) headers.Authorization = `Bearer ${token}`;

        const method = (options.method || 'GET').toLowerCase();

        try {
            const axiosCfg = {
                url: path,
                method,
                headers,
                withCredentials: options.credentials === 'same-origin' || path === '/sanctum/csrf-cookie',
            };
            if (options.body) axiosCfg.data = options.body;
            const res = await axios(axiosCfg);
            return { status: res.status, ok: true, json: async () => res.data };
        } catch (err) {
            if (err.response) {
                return { status: err.response.status, ok: false, json: async () => err.response.data };
            }
            throw err;
        }
    };

    // extract data loading so it can be re-run after login
    const loadData = async () => {
        // Ensure CSRF cookie is set (Sanctum SPA flow) before making authenticated requests.
        try {
            await axios.get('/sanctum/csrf-cookie', { withCredentials: true });
        } catch (err) {
            console.warn('CSRF cookie fetch failed', err);
        }

        try {
            const depRes = await apiFetch('/api/departments');
            if (depRes.status === 401) return;
            const deps = depRes.ok ? await depRes.json() : [];
            setDepartments(deps);
        } catch (err) {
            console.error('Failed to fetch departments', err);
        }

        try {
            const courseRes = await apiFetch('/api/courses');
            if (courseRes.status === 401) return;
            const cs = courseRes.ok ? await courseRes.json() : [];
            setCourses(cs);
        } catch (err) {
            console.error('Failed to fetch courses', err);
        }

        try {
            const yearRes = await apiFetch('/api/academic-years');
            if (yearRes.status === 401) return;
            const ys = yearRes.ok ? await yearRes.json() : [];
            setYears(ys);
        } catch (err) {
            console.error('Failed to fetch academic years', err);
        }

        // fetch students and faculties for enrollment selection when creating a new year
        try {
            const [stRes, fRes] = await Promise.all([apiFetch('/api/students'), apiFetch('/api/faculties')]);
            const sts = stRes.ok ? await stRes.json() : [];
            const fs = fRes.ok ? await fRes.json() : [];
            setStudents(sts);
            setFacultiesList(fs);
        } catch (err) {
            console.error('Failed to fetch students/faculties', err);
        }

        try {
            const [aRes, afRes, acRes, adRes, ayRes] = await Promise.all([
                apiFetch('/api/archive/students'),
                apiFetch('/api/archive/faculties'),
                apiFetch('/api/archive/courses'),
                apiFetch('/api/archive/departments'),
                apiFetch('/api/archive/academic-years')
            ]);

            if ([aRes, afRes, acRes, adRes, ayRes].some(r => r.status === 401)) return;

            const as = aRes.ok ? await aRes.json() : [];
            const afs = afRes.ok ? await afRes.json() : [];
            const acs = acRes.ok ? await acRes.json() : [];
            const ads = adRes.ok ? await adRes.json() : [];
            const ays = ayRes.ok ? await ayRes.json() : [];
            setArchivedStudents(as);
            setArchivedFaculties(afs);
            setArchivedCourses(acs);
            setArchivedDepartments(ads);
            setArchivedYears(ays);
        } catch (err) {
            console.error('Failed to fetch archived data', err);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

        // Inject a runtime CSS override to aggressively disable any leftover
        // gradient/underline pseudo-elements. This helps when a cached stylesheet
        // or other bundle still defines an accent; the injected style has high
        // specificity and !important flags to neutralize those accents at runtime.
        useEffect(() => {
            const id = 'systemsettings-override-style';
            if (document.getElementById(id)) return;
            const style = document.createElement('style');
            style.id = id;
            style.innerHTML = `
                    /* Only remove moving underline for page-level top-tabs (System Settings)
                       Leave archives nav pseudo-elements alone so their styling can render. */
                    .page.system-settings .top-tabs .tabs-bar ul li .tab-btn.active::after,
                    .page.system-settings .section .top-tabs .tabs-bar ul li .tab-btn.active::after,
                    .page.system-settings .top-tabs .tabs-underline {
                        display: none !important;
                        background-image: none !important;
                        background: transparent !important;
                        box-shadow: none !important;
                        height: 0 !important;
                        opacity: 0 !important;
                    }
                `;
            document.head.appendChild(style);
            return () => { document.getElementById(id)?.remove(); };
        }, []);

    // position animated underline under the active tab
    // Animated underline removed — styling now purely CSS-driven. No runtime measurement needed.

    // Sync active tab with URL hash so tabs become real navigation (deep-linkable)
    useEffect(() => {
        const handleHash = () => {
            const raw = window.location.hash.replace('#', '');
            if (!raw) {
                setActiveTab('courses');
                return;
            }

            // Support hashes like "archives/students" or "archives/faculties"
            if (raw.startsWith('archives')) {
                setActiveTab('archives');
                const parts = raw.split('/');
                setArchiveTab(parts[1] || 'students');
                return;
            }

            // For other tabs, validate and set
            const allowed = ['courses', 'departments', 'years', 'archives'];
            if (allowed.includes(raw)) {
                setActiveTab(raw);
            } else {
                // unknown hash -> default
                setActiveTab('courses');
            }
        };

        // initialize from current hash
        handleHash();

        window.addEventListener('hashchange', handleHash);
        return () => window.removeEventListener('hashchange', handleHash);
    }, []);

    const addDepartment = (e) => {
        e && e.preventDefault && e.preventDefault();
        (async () => {
            setDeptErrors(null);
            try {
                let res;
                if (editingDeptId) {
                    res = await apiFetch(`/api/departments/${editingDeptId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: deptName, code: deptCode }),
                    });
                } else {
                    res = await apiFetch('/api/departments', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: deptName, code: deptCode }),
                    });
                }

                if (res.status === 401) {
                    console.warn('Add department: Unauthenticated (401)');
                    return;
                }

                const payload = res.ok ? await res.json() : await res.json().catch(() => null);
                if (!res.ok) {
                    if (res.status === 422 && payload?.errors) {
                        setDeptErrors(payload.errors);
                    } else {
                        alert(payload?.message || 'Failed to add department.');
                    }
                    return;
                }

                // On success, append or replace then clear form
                if (editingDeptId) {
                    setDepartments(prev => prev.map(d => d.id === payload.id ? payload : d));
                    setEditingDeptId(null);
                    // notify other components
                    try { window.dispatchEvent(new CustomEvent('department-updated', { detail: { record: payload } })); } catch (e) { /* ignore */ }
                } else {
                    setDepartments(prev => [...prev, payload]);
                    try { window.dispatchEvent(new CustomEvent('department-created', { detail: { record: payload } })); } catch (e) { /* ignore */ }
                }
                setDeptName('');
                setDeptCode('');
                setShowDeptModal(false);
            } catch (err) {
                console.error('Add department error', err);
            }
        })();
    };


    // Add Course
    const addCourse = (e) => {
        e && e.preventDefault && e.preventDefault();
        (async () => {
            setCourseErrors(null);
            try {
                let res;
                if (editingCourseId) {
                    res = await apiFetch(`/api/courses/${editingCourseId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(courseForm),
                    });
                } else {
                    res = await apiFetch('/api/courses', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(courseForm),
                    });
                }

                if (res.status === 401) return;

                const payload = res.ok ? await res.json() : await res.json().catch(() => null);
                if (!res.ok) {
                    console.error('Add course failed', res.status, payload);
                    if (res.status === 422 && payload?.errors) {
                        setCourseErrors(payload.errors);
                    } else {
                        alert(payload?.message || `Failed to add course (status ${res.status}). See console.`);
                    }
                    return;
                }

                if (editingCourseId) {
                    setCourses(prev => prev.map(c => c.id === payload.id ? payload : c));
                    setEditingCourseId(null);
                    try { window.dispatchEvent(new CustomEvent('course-updated', { detail: { record: payload } })); } catch (e) { /* ignore */ }
                } else {
                    setCourses(prev => [...prev, payload]);
                    try { window.dispatchEvent(new CustomEvent('course-created', { detail: { record: payload } })); } catch (e) { /* ignore */ }
                }
                setCourseForm({ name: "", code: "", department_id: "" });
                setShowCourseModal(false);
            } catch (err) {
                console.error('Add course error', err);
            }
        })();
    };

    // Add Academic Year
    const addYear = (e) => {
        e && e.preventDefault && e.preventDefault();
            (async () => {
                try {
                    setYearModalState({ loading: true, message: null, error: null });
                    const payloadToSend = {
                        year: yearForm.year,
                        active: !!yearForm.active,
                        start_year: yearForm.start || null,
                        end_year: yearForm.end || null,
                    };

                    let res;
                    if (editingYearId) {
                        res = await apiFetch(`/api/academic-years/${editingYearId}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payloadToSend),
                        });
                    } else {
                        res = await apiFetch('/api/academic-years', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payloadToSend),
                        });
                    }

                    if (res.status === 401) return;

                    const payload = res.ok ? await res.json() : await res.json().catch(() => null);
                    if (!res.ok) {
                        // Surface validation errors from Laravel (422) so user sees which field failed
                        if (res.status === 422 && payload?.errors) {
                            setYearErrors(payload.errors);
                        } else {
                            alert(payload?.message || `Failed to save academic year (status ${res.status}).`);
                        }
                        setYearModalState({ loading: false, message: null, error: null });
                        return;
                    }

                    // Clear any previous field errors on success
                    setYearErrors(null);

                    if (editingYearId) {
                        setYears(prev => prev.map(y => y.id === payload.id ? payload : y));
                        setEditingYearId(null);
                    } else {
                        setYears(prev => [...prev, payload]);
                    }

                    // Publish the newly created/updated academic year so other pages can react
                    try {
                        const createdYearId = payload.id;
                        try { localStorage.setItem('lastCreatedAcademicYearId', String(createdYearId)); } catch (e) { /* ignore storage errors */ }
                        if (typeof window !== 'undefined' && window.dispatchEvent) {
                            window.dispatchEvent(new CustomEvent('academic-year-created', { detail: { id: String(createdYearId) } }));
                            // also notify update for recents feed
                            try { window.dispatchEvent(new CustomEvent('academic-year-updated', { detail: { record: payload } })); } catch (e) { /* ignore */ }
                        }
                    } catch (e) {
                        console.warn('Failed to publish academic year creation event', e);
                    }

                    // after creating the year, optionally enroll students and employ faculties
                    try {
                        const yearId = payload.id;
                        const enrollStudents = yearEnrollments.enrollAllStudents ? students.map(s => s.id) : yearEnrollments.students || [];
                        const employFaculties = yearEnrollments.faculties || [];

                        // enroll students in bulk (if any)
                        if (enrollStudents.length) {
                            const r = await apiFetch(`/api/academic-years/${yearId}/enroll-students`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ student_ids: enrollStudents }),
                            });
                            if (!r.ok) console.warn('Enroll students failed', await r.json().catch(() => null));
                        }

                        // employ faculties in bulk (if any)
                        if (employFaculties.length) {
                            const r2 = await apiFetch(`/api/academic-years/${yearId}/employ-faculties`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ faculty_ids: employFaculties }),
                            });
                            if (!r2.ok) console.warn('Employ faculties failed', await r2.json().catch(() => null));
                        }
                        // Notify other components that members for this academic year changed
                        try { window.dispatchEvent(new CustomEvent('academic-year-members-updated', { detail: { yearId } })); } catch (e) { /* ignore */ }
                    } catch (e) {
                        console.warn('Post-year enrollment/employment failed', e);
                    }

                    setYearForm({ year: "", active: false });
                    setYearEnrollments({ students: [], faculties: [], enrollAllStudents: false });
                    setYearModalState({ loading: false, message: 'Academic year created', error: null });
                    setTimeout(() => setYearModalState({ loading: false, message: null, error: null }), 2500);
                    setShowYearModal(false);
                } catch (err) {
                    console.error('Add year error', err);
                    setYearModalState({ loading: false, message: null, error: 'Failed to create academic year' });
                    setTimeout(() => setYearModalState({ loading: false, message: null, error: null }), 4000);
                }
            })();
    };

    // Restore item (students, faculties, courses, departments, years)
    const restoreItem = async (type, id) => {
        let path;
        switch (type) {
            case 'students': path = `/api/archive/students/restore/${id}`; break;
            case 'faculties': path = `/api/archive/faculties/restore/${id}`; break;
            case 'courses': path = `/api/archive/courses/restore/${id}`; break;
            case 'departments': path = `/api/archive/departments/restore/${id}`; break;
            case 'years': path = `/api/archive/academic-years/restore/${id}`; break;
            default: return;
        }

        try {
            const res = await apiFetch(path, { method: 'POST', credentials: 'same-origin' });
            if (!res.ok) throw new Error('Restore failed');
            // Try to get created/restored record from response (backend now returns it for students)
            const payload = res.ok ? await res.json() : null;

            // Refresh data to reflect restored item
            await loadData();
            // Notify other components so they can refresh their lists without a full page reload
            try {
                switch (type) {
                    case 'students': window.dispatchEvent(new CustomEvent('student-restored', { detail: { id: payload?.id || id, record: payload } })); break;
                    case 'faculties': window.dispatchEvent(new CustomEvent('faculty-restored', { detail: { id: payload?.id || id, record: payload } })); break;
                    case 'courses': window.dispatchEvent(new CustomEvent('course-restored', { detail: { id: payload?.id || id, record: payload } })); break;
                    case 'departments': window.dispatchEvent(new CustomEvent('department-restored', { detail: { id: payload?.id || id, record: payload } })); break;
                    case 'years': window.dispatchEvent(new CustomEvent('academic-year-restored', { detail: { id: payload?.id || id, record: payload } })); break;
                    default: break;
                }
            } catch (e) { /* ignore event dispatch errors */ }
        } catch (err) {
            console.error(err);
            alert('Failed to restore item. See console for details.');
        }
    };

    // Edit handlers (open modal and prefill)
    const startEditCourse = async (course) => {
        setEditingCourseId(course.id);
        setCourseForm({ name: course.name, code: course.code, department_id: course.department_id || '' });
        setShowCourseModal(true);
    };

    const startEditDept = async (dept) => {
        setEditingDeptId(dept.id);
        setDeptName(dept.name);
        setDeptCode(dept.code);
        setShowDeptModal(true);
    };

    const startEditYear = async (y) => {
        setEditingYearId(y.id);
        setYearForm({ year: y.year, active: !!y.active, start: y.start_year || '', end: y.end_year || '' });
        setShowYearModal(true);
    };

    // Delete handlers
    const deleteCourse = async (id) => {
        if (!confirm('Delete this course? This cannot be undone.')) return;
        try {
            const res = await apiFetch(`/api/courses/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed');
            setCourses(prev => prev.filter(c => c.id !== id));
            try { window.dispatchEvent(new CustomEvent('course-deleted', { detail: { id } })); } catch (e) { /* ignore */ }
        } catch (err) {
            console.error(err);
            alert('Failed to delete course. See console.');
        }
    };

    const deleteDept = async (id) => {
        if (!confirm('Delete this department? This cannot be undone.')) return;
        try {
            const res = await apiFetch(`/api/departments/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed');
            setDepartments(prev => prev.filter(d => d.id !== id));
            try { window.dispatchEvent(new CustomEvent('department-deleted', { detail: { id } })); } catch (e) { /* ignore */ }
        } catch (err) {
            console.error(err);
            alert('Failed to delete department. See console.');
        }
    };

    const deleteYear = async (id) => {
        if (!confirm('Delete this academic year? This cannot be undone.')) return;
        try {
            const res = await apiFetch(`/api/academic-years/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed');
            setYears(prev => prev.filter(y => y.id !== id));
            try { window.dispatchEvent(new CustomEvent('academic-year-deleted', { detail: { id } })); } catch (e) { /* ignore */ }
        } catch (err) {
            console.error(err);
            alert('Failed to delete academic year. See console.');
        }
    };

    // Archive handlers for entities without specialized archive endpoints
    const archiveEntity = async (type, id) => {
        if (!confirm('Archive this item?')) return;
        try {
            let path;
            switch (type) {
                case 'students': path = `/api/archive/students/${id}`; break;
                case 'faculties': path = `/api/archive/faculties/${id}`; break;
                case 'courses': path = `/api/archive/courses/${id}`; break;
                case 'departments': path = `/api/archive/departments/${id}`; break;
                case 'years': path = `/api/archive/academic-years/${id}`; break;
                default: throw new Error('Unknown type');
            }

            const res = await apiFetch(path, { method: 'POST' });
            if (!res.ok) throw new Error('Archive failed');
            // Refresh lists to reflect changes
            await loadData();
            // Emit specific events so profile pages update without refresh
            if (type === 'students') {
                try { window.dispatchEvent(new CustomEvent('student-archived', { detail: { id } })); } catch (e) { /* ignore */ }
            }
            if (type === 'faculties') {
                try { window.dispatchEvent(new CustomEvent('faculty-archived', { detail: { id } })); } catch (e) { /* ignore */ }
            }
            // dispatch generic events for departments/courses/years as well
            if (type === 'courses') {
                try { window.dispatchEvent(new CustomEvent('course-archived', { detail: { id } })); } catch (e) { /* ignore */ }
            }
            if (type === 'departments') {
                try { window.dispatchEvent(new CustomEvent('department-archived', { detail: { id } })); } catch (e) { /* ignore */ }
            }
            if (type === 'years') {
                try { window.dispatchEvent(new CustomEvent('academic-year-archived', { detail: { id } })); } catch (e) { /* ignore */ }
            }
        } catch (err) {
            console.error(err);
            alert('Failed to archive item. See console.');
        }
    };

    return (
        <div className="page system-settings">
                        <div className="settings-header">
                                <h2>System Settings</h2>
                        </div>

                        {/* Page-level top tabs: pill strip above the table */}
                        <div className="top-tabs">
                            <div className="tabs-strip">
                                <div className="tabs-wrapper">
                                    <div className="tabs-bar" role="tablist">
                                        <ul>
                                            <li>
                                                <button
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={activeTab === 'courses'}
                                                    className={`tab-btn ${activeTab === 'courses' ? 'active' : ''}`}
                                                    onClick={() => { window.location.hash = 'courses'; setActiveTab('courses'); }}
                                                >
                                                    Courses
                                                </button>
                                            </li>
                                            <li>
                                                <button
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={activeTab === 'departments'}
                                                    className={`tab-btn ${activeTab === 'departments' ? 'active' : ''}`}
                                                    onClick={() => { window.location.hash = 'departments'; setActiveTab('departments'); }}
                                                >
                                                    Departments
                                                </button>
                                            </li>
                                            <li>
                                                <button
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={activeTab === 'years'}
                                                    className={`tab-btn ${activeTab === 'years' ? 'active' : ''}`}
                                                    onClick={() => { window.location.hash = 'years'; setActiveTab('years'); }}
                                                >
                                                    Academic Years
                                                </button>
                                            </li>
                                            <li>
                                                <button
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={activeTab === 'archives'}
                                                    className={`tab-btn ${activeTab === 'archives' ? 'active' : ''}`}
                                                    onClick={() => { window.location.hash = 'archives/students'; setActiveTab('archives'); setArchiveTab('students'); }}
                                                >
                                                    Archives
                                                </button>
                                            </li>
                                        </ul>
                                    </div>

                                                        <div className="tabs-actions">
                                                            {/* actions area intentionally left blank (removed Add button) */}
                                                        </div>
                                </div>
                                {/* underline removed */}
                            </div>
                        </div>
            {/* Courses Tab */}
            {activeTab === 'courses' && (
                <div className="section">
                    <div className="section-header">
                        <h3>Courses</h3>
                        <div className="section-actions">
                            <input className="search-input" type="search" placeholder="Search courses..." value={coursesSearch} onChange={(e) => setCoursesSearch(e.target.value)} />
                            <button className="primary" onClick={() => setShowCourseModal(true)}>+ Add Course</button>
                        </div>
                    </div>

                    {courseErrors && (
                        <div className="form-errors">
                            {Object.entries(courseErrors).map(([k, v]) => (
                                <div key={k} className="error">{k}: {v.join(', ')}</div>
                            ))}
                        </div>
                    )}

                    <table>
                        <thead><tr><th>#</th><th>Course</th><th>Department</th><th>Actions</th></tr></thead>
                        <tbody>
                            {courses.filter(c => `${c.name} ${c.code} ${c.department?.name || ''}`.toLowerCase().includes(coursesSearch.toLowerCase())).map((c, i) => (
                                <tr key={c.id}>
                                    <td>{i + 1}</td>
                                    <td>{c.name}</td>
                                    <td>{c.department?.name} ({c.department?.code})</td>
                                    <td>
                                        <button className="icon" onClick={() => startEditCourse(c)}>✎</button>
                                        <button className="icon" onClick={() => deleteCourse(c.id)}>Delete</button>
                                        <button className="icon" onClick={() => archiveEntity('courses', c.id)}>Archive</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Course Modal */}
                    {showCourseModal && (
                        <div className="modal-overlay">
                            <div className="modal">
                                <div className="modal-header">
                                    <h4>{editingCourseId ? 'Edit Course' : 'Add Course'}</h4>
                                    <button className="close" onClick={() => { setShowCourseModal(false); setEditingCourseId(null); }}>×</button>
                                </div>
                                <div className="modal-body">
                                    <form onSubmit={addCourse}>
                                        <input type="text" placeholder="Course Name" value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} required />
                                        <input type="text" placeholder="Course Code" value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} required />
                                        <select value={courseForm.department_id} onChange={(e) => setCourseForm({ ...courseForm, department_id: e.target.value })} required>
                                            <option value="">Select Department</option>
                                            {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                                        </select>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                                            <button type="button" className="btn-cancel" onClick={() => { setShowCourseModal(false); setEditingCourseId(null); }}>Cancel</button>
                                            <button type="submit" className="primary">{editingCourseId ? 'Save changes' : 'Add Course'}</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Departments Tab */}
            {activeTab === 'departments' && (
                <div className="section">
                    <div className="section-header">
                        <h3>Departments</h3>
                        <div className="section-actions">
                            <input className="search-input" type="search" placeholder="Search departments..." value={departmentsSearch} onChange={(e) => setDepartmentsSearch(e.target.value)} />
                            <button className="primary" onClick={() => setShowDeptModal(true)}>+ Add Department</button>
                        </div>
                    </div>

                    {deptErrors && (
                        <div className="form-errors">
                            {Object.entries(deptErrors).map(([k, v]) => (
                                <div key={k} className="error">{k}: {v.join(', ')}</div>
                            ))}
                        </div>
                    )}

                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Department</th>
                                <th>Code</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {departments.filter(d => `${d.name} ${d.code}`.toLowerCase().includes(departmentsSearch.toLowerCase())).map((d, i) => (
                                <tr key={d.id}>
                                    <td>{i + 1}</td>
                                    <td>{d.name}</td>
                                    <td>{d.code}</td>
                                    <td>
                                        <button className="icon" onClick={() => startEditDept(d)}>✎</button>
                                        <button className="icon" onClick={() => deleteDept(d.id)}>Delete</button>
                                        <button className="icon" onClick={() => archiveEntity('departments', d.id)}>Archive</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Dept Modal */}
                    {showDeptModal && (
                        <div className="modal-overlay">
                            <div className="modal">
                                <div className="modal-header">
                                    <h4>{editingDeptId ? 'Edit Department' : 'Add Department'}</h4>
                                    <button className="close" onClick={() => { setShowDeptModal(false); setEditingDeptId(null); }}>×</button>
                                </div>
                                <div className="modal-body">
                                    <form onSubmit={addDepartment}>
                                        <input type="text" placeholder="Department Name" value={deptName} onChange={(e) => setDeptName(e.target.value)} required />
                                        <input type="text" placeholder="Department Code" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} required />
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                                            <button type="button" className="btn-cancel" onClick={() => { setShowDeptModal(false); setEditingDeptId(null); }}>Cancel</button>
                                            <button type="submit" className="primary">{editingDeptId ? 'Save changes' : 'Add Department'}</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Academic Years Tab */}
            {activeTab === 'years' && (
                <div className="section">
                    <div className="section-header">
                        <h3>Academic Year Management</h3>
                        <div className="section-actions">
                            <input className="search-input" type="search" placeholder="Search years..." value={yearsSearch} onChange={(e) => setYearsSearch(e.target.value)} />
                            <button className="primary" onClick={() => setShowYearModal(true)}>+ Add Academic Year</button>
                        </div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Academic Year</th>
                                <th>Start Year</th>
                                <th>End Year</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {years.filter(y => `${y.year}`.toLowerCase().includes(yearsSearch.toLowerCase())).map((y, i) => (
                                <tr key={y.id}>
                                    <td>{y.year}</td>
                                    <td>{y.start_year || y.year?.split('-')?.[0]?.trim() || ''}</td>
                                    <td>{y.end_year || y.year?.split('-')?.[1]?.trim() || ''}</td>
                                    <td>{new Date(y.created_at).toLocaleDateString()}</td>
                                    <td>
                                        <button className="icon" onClick={() => startEditYear(y)}>✎</button>
                                        <button className="icon" onClick={() => deleteYear(y.id)}>Delete</button>
                                        <button className="icon" onClick={() => archiveEntity('years', y.id)}>Archive</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Year Modal */}
                    {showYearModal && (
                        <div className="modal-overlay">
                            <div className="modal modal--wide">
                                <div className="modal-header">
                                    <h4>{editingYearId ? 'Edit Academic Year' : 'Add Academic Year'}</h4>
                                    <button className="close" onClick={() => { setShowYearModal(false); setEditingYearId(null); }}>×</button>
                                </div>
                                <div className="modal-body">
                                    <form onSubmit={addYear}>
                                        <input type="text" placeholder="e.g. 2024 - 2025" value={yearForm.year} onChange={(e) => setYearForm({ ...yearForm, year: e.target.value })} required />
                                        <input type="text" placeholder="Start Year" value={yearForm.start || ''} onChange={(e) => setYearForm({ ...yearForm, start: e.target.value })} />
                                        <input type="text" placeholder="End Year" value={yearForm.end || ''} onChange={(e) => setYearForm({ ...yearForm, end: e.target.value })} />
                                        <label style={{ display: 'block', marginTop: 8 }}><input type="checkbox" checked={yearForm.active} onChange={(e) => setYearForm({ ...yearForm, active: e.target.checked })} /> Active</label>
                                        {yearErrors && yearErrors.year && (
                                            <div style={{ color: 'crimson', marginTop: 6 }}>{yearErrors.year.join(', ')}</div>
                                        )}
                                        <div className="enrollment-block">
                                            <h4>Enroll students / Employ faculties</h4>
                                            <label className="checkbox-row"><input type="checkbox" checked={yearEnrollments.enrollAllStudents} onChange={(e) => setYearEnrollments(prev => ({ ...prev, enrollAllStudents: e.target.checked, students: e.target.checked ? students.map(s => s.id) : [] }))} /> Enroll all current students</label>

                                            <div className="picker-row">
                                                <div className={`folder folder--students ${studentsFolderOpen ? 'open' : 'closed'}`}>
                                                    <button type="button" className={`folder-btn ${studentsFolderOpen ? 'open' : 'closed'}`} onClick={() => setStudentsFolderOpen(s => !s)} aria-expanded={studentsFolderOpen}>
                                                        <svg className="folder-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                                                            <path fill="currentColor" d="M10 4H4a2 2 0 0 0-2 2v2h20V6a2 2 0 0 0-2-2h-8l-2-2zM2 10v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-8H2z" />
                                                        </svg>
                                                        <strong className="folder-title">Students</strong>
                                                        <span className="folder-meta">{students.length} total</span>
                                                    </button>
                                                    {studentsFolderOpen && (
                                                        <div className="folder-content">
                                                            <div className="picker-header">
                                                                <div className="picker-title">Select students</div>
                                                                <div className="picker-controls">
                                                                    <input className="picker-search" placeholder="Search..." value={studentsFilter} onChange={(e) => setStudentsFilter(e.target.value)} />
                                                                    <button type="button" className="btn-small" onClick={() => { setYearEnrollments(prev => ({ ...prev, students: students.map(s => s.id), enrollAllStudents: true })); }}>Select all</button>
                                                                    <button type="button" className="btn-ghost" onClick={() => { setYearEnrollments(prev => ({ ...prev, students: [], enrollAllStudents: false })); }}>Clear</button>
                                                                </div>
                                                            </div>
                                                            <div className="picker-list">
                                                        {students.length === 0 ? <div className="muted">No students available</div> : (() => {
                                                            // group students by academic_year_id or academic_year.id, fallback to 'unassigned'
                                                            const groups = {};
                                                            students.forEach(s => {
                                                                const k = s.academic_year_id ?? (s.academic_year && s.academic_year.id) ?? 'unassigned';
                                                                const label = (s.academic_year && s.academic_year.year) || (years.find(y => String(y.id) === String(k))?.year) || 'Unassigned';
                                                                if (!groups[k]) groups[k] = { label, items: [] };
                                                                groups[k].items.push(s);
                                                            });

                                                            const keys = Object.keys(groups);
                                                            if (!keys.length) return <div className="muted">No students available</div>;

                                                            return keys.map((k) => {
                                                                const group = groups[k];
                                                                const visible = group.items.filter(s => `${s.name} ${s.email}`.toLowerCase().includes(studentsFilter.toLowerCase()));
                                                                const expanded = !!expandedStudentGroups[k] || (Object.keys(expandedStudentGroups).length === 0 && k === keys[0]);
                                                                return (
                                                                    <div key={k} className="picker-group">
                                                                        <div className="picker-group-header">
                                                                            <button type="button" className="group-toggle" onClick={() => setExpandedStudentGroups(prev => ({ ...prev, [k]: !prev[k] }))} aria-expanded={expanded}>{expanded ? '▾' : '▸'}</button>
                                                                            <strong className="group-label">{group.label}</strong>
                                                                            <span className="group-count">{group.items.length}</span>
                                                                            <div style={{ marginLeft: 'auto' }}>
                                                                                <button type="button" className="btn-small" onClick={() => { setYearEnrollments(prev => ({ ...prev, students: Array.from(new Set([...(prev.students||[]), ...group.items.map(i => i.id)])), enrollAllStudents: false })); }}>Select all</button>
                                                                                <button type="button" className="btn-ghost" onClick={() => { setYearEnrollments(prev => ({ ...prev, students: (prev.students||[]).filter(id => !group.items.find(i => String(i.id) === String(id))) })); }}>Clear</button>
                                                                            </div>
                                                                        </div>
                                                                        {expanded && (
                                                                            <div className="picker-group-list">
                                                                                {visible.length === 0 ? <div className="muted">No students in this group</div> : visible.map(s => (
                                                                                    <label key={s.id} className="picker-item">
                                                                                        <input type="checkbox" checked={yearEnrollments.students.includes(s.id)} onChange={(e) => {
                                                                                            const checked = e.target.checked;
                                                                                            setYearEnrollments(prev => {
                                                                                                const set = new Set(prev.students || []);
                                                                                                if (checked) set.add(s.id); else set.delete(s.id);
                                                                                                return { ...prev, students: Array.from(set), enrollAllStudents: false };
                                                                                            });
                                                                                        }} /> {s.name} {s.email ? `— ${s.email}` : ''}
                                                                                    </label>
                                                                                ))}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            });
                                                        })()}
                                                        </div>
                                                        <div className="picker-count">{yearEnrollments.students.length} selected</div>
                                                    </div>
                                                )}
                                            </div>

                                                <div className={`folder folder--faculties ${facultiesFolderOpen ? 'open' : 'closed'}`}>
                                                    <button type="button" className={`folder-btn ${facultiesFolderOpen ? 'open' : 'closed'}`} onClick={() => setFacultiesFolderOpen(s => !s)} aria-expanded={facultiesFolderOpen}>
                                                        <svg className="folder-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                                                            <path fill="currentColor" d="M10 4H4a2 2 0 0 0-2 2v2h20V6a2 2 0 0 0-2-2h-8l-2-2zM2 10v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-8H2z" />
                                                        </svg>
                                                        <strong className="folder-title">Faculties</strong>
                                                        <span className="folder-meta">{facultiesList.length} total</span>
                                                    </button>
                                                    {facultiesFolderOpen && (
                                                        <div className="folder-content">
                                                            <div className="picker-header">
                                                                <div className="picker-title">Select faculties</div>
                                                                <div className="picker-controls">
                                                                    <input className="picker-search" placeholder="Search..." value={facultiesFilter} onChange={(e) => setFacultiesFilter(e.target.value)} />
                                                                    <button type="button" className="btn-small" onClick={() => { setYearEnrollments(prev => ({ ...prev, faculties: facultiesList.map(f => f.id) })); }}>Select all</button>
                                                                    <button type="button" className="btn-ghost" onClick={() => { setYearEnrollments(prev => ({ ...prev, faculties: [] })); }}>Clear</button>
                                                                </div>
                                                            </div>
                                                            <div className="picker-list">
                                                        {facultiesList.length === 0 ? <div className="muted">No faculties available</div> : (() => {
                                                            const groups = {};
                                                            facultiesList.forEach(f => {
                                                                const k = f.academic_year_id ?? (f.academic_year && f.academic_year.id) ?? 'unassigned';
                                                                const label = (f.academic_year && f.academic_year.year) || (years.find(y => String(y.id) === String(k))?.year) || 'Unassigned';
                                                                if (!groups[k]) groups[k] = { label, items: [] };
                                                                groups[k].items.push(f);
                                                            });
                                                            const keys = Object.keys(groups);
                                                            if (!keys.length) return <div className="muted">No faculties available</div>;
                                                            return keys.map((k) => {
                                                                const group = groups[k];
                                                                const visible = group.items.filter(f => `${f.name} ${f.position}`.toLowerCase().includes(facultiesFilter.toLowerCase()));
                                                                const expanded = !!expandedFacultyGroups[k] || (Object.keys(expandedFacultyGroups).length === 0 && k === keys[0]);
                                                                return (
                                                                    <div key={k} className={`picker-group ${expanded ? 'expanded' : 'collapsed'}`}>
                                                                        <div className="picker-group-header" role="button" tabIndex={0} onClick={() => setExpandedFacultyGroups(prev => ({ ...prev, [k]: !prev[k] }))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedFacultyGroups(prev => ({ ...prev, [k]: !prev[k] })); } }}>
                                                                            <button type="button" className="group-toggle" onClick={(e) => { e.stopPropagation(); setExpandedFacultyGroups(prev => ({ ...prev, [k]: !prev[k] })); }} aria-expanded={expanded}>{expanded ? '▾' : '▸'}</button>
                                                                            <strong className="group-label">{group.label}</strong>
                                                                            <span className="group-count">{group.items.length}</span>
                                                                            <div style={{ marginLeft: 'auto' }}>
                                                                                <button type="button" className="btn-small" onClick={(e) => { e.stopPropagation(); setYearEnrollments(prev => ({ ...prev, faculties: Array.from(new Set([...(prev.faculties||[]), ...group.items.map(i => i.id)])) })); }}>Select all</button>
                                                                                <button type="button" className="btn-ghost" onClick={(e) => { e.stopPropagation(); setYearEnrollments(prev => ({ ...prev, faculties: (prev.faculties||[]).filter(id => !group.items.find(i => String(i.id) === String(id))) })); }}>Clear</button>
                                                                            </div>
                                                                        </div>
                                                                        {expanded && (
                                                                            <div className="picker-group-list">
                                                                                {visible.length === 0 ? <div className="muted">No faculties in this group</div> : visible.map(f => (
                                                                                    <label key={f.id} className="picker-item">
                                                                                        <input type="checkbox" checked={yearEnrollments.faculties.includes(f.id)} onChange={(e) => {
                                                                                            const checked = e.target.checked;
                                                                                            setYearEnrollments(prev => {
                                                                                                const set = new Set(prev.faculties || []);
                                                                                                if (checked) set.add(f.id); else set.delete(f.id);
                                                                                                return { ...prev, faculties: Array.from(set) };
                                                                                            });
                                                                                        }} /> {f.name} {f.position ? `— ${f.position}` : ''}
                                                                                    </label>
                                                                                ))}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            });
                                                        })()}
                                                            </div>
                                                            <div className="picker-count">{yearEnrollments.faculties.length} selected</div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {yearModalState.error && <div style={{ color: 'crimson', marginTop: 8 }}>{yearModalState.error}</div>}
                                        {yearModalState.message && <div style={{ color: 'green', marginTop: 8 }}>{yearModalState.message}</div>}
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                                            <button type="button" className="btn-cancel" onClick={() => { setShowYearModal(false); setEditingYearId(null); }} disabled={yearModalState.loading}>Cancel</button>
                                            <button type="submit" className="primary" disabled={yearModalState.loading}>{yearModalState.loading ? 'Saving…' : (editingYearId ? 'Save changes' : 'Add Academic Year')}</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Archives Tab */}
            {activeTab === 'archives' && (
                <div className="section">
                    <h3>Archives</h3>
                    <div className="archives-layout" style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 8 }}>
                        <aside style={{ width: 220 }}>
                            <nav className="modern-nav vertical" aria-label="Archives navigation">
                                <ul className="nav-list">
                                    <li className="nav-item">
                                        <button type="button" role="tab" aria-selected={archiveTab === 'students'} className={`nav-link tab-btn ${archiveTab === 'students' ? 'active' : ''}`} onClick={() => { window.location.hash = 'archives/students'; setArchiveTab('students'); }}>Students</button>
                                    </li>
                                    <li className="nav-item">
                                        <button type="button" role="tab" aria-selected={archiveTab === 'faculties'} className={`nav-link tab-btn ${archiveTab === 'faculties' ? 'active' : ''}`} onClick={() => { window.location.hash = 'archives/faculties'; setArchiveTab('faculties'); }}>Faculties</button>
                                    </li>
                                    <li className="nav-item">
                                        <button type="button" role="tab" aria-selected={archiveTab === 'courses'} className={`nav-link tab-btn ${archiveTab === 'courses' ? 'active' : ''}`} onClick={() => { window.location.hash = 'archives/courses'; setArchiveTab('courses'); }}>Courses</button>
                                    </li>
                                    <li className="nav-item">
                                        <button type="button" role="tab" aria-selected={archiveTab === 'departments'} className={`nav-link tab-btn ${archiveTab === 'departments' ? 'active' : ''}`} onClick={() => { window.location.hash = 'archives/departments'; setArchiveTab('departments'); }}>Departments</button>
                                    </li>
                                    <li className="nav-item">
                                        <button type="button" role="tab" aria-selected={archiveTab === 'years'} className={`nav-link tab-btn ${archiveTab === 'years' ? 'active' : ''}`} onClick={() => { window.location.hash = 'archives/years'; setArchiveTab('years'); }}>Academic Years</button>
                                    </li>
                                </ul>
                            </nav>
                        </aside>

                        <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                                <input className="search-long" type="search" placeholder="Search archives..." value={archivesSearch} onChange={(e) => setArchivesSearch(e.target.value)} />
                            </div>
                        </div>
                    </div>

                    {archiveTab === 'students' && (
                        <table>
                            <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Action</th></tr></thead>
                            <tbody>
                                {archivedStudents.filter(s => `${s.name} ${s.email}`.toLowerCase().includes(archivesSearch.toLowerCase())).map((s, i) => (
                                    <tr key={s.id}>
                                        <td>{i + 1}</td>
                                        <td>{s.name}</td>
                                        <td>{s.email}</td>
                                        <td>
                                            <button onClick={() => restoreItem('students', s.id)} className="restore-btn">Restore</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {archiveTab === 'faculties' && (
                        <table>
                            <thead><tr><th>#</th><th>Name</th><th>Position</th><th>Action</th></tr></thead>
                            <tbody>
                                {archivedFaculties.filter(f => `${f.name} ${f.position}`.toLowerCase().includes(archivesSearch.toLowerCase())).map((f, i) => (
                                    <tr key={f.id}>
                                        <td>{i + 1}</td>
                                        <td>{f.name}</td>
                                        <td>{f.position}</td>
                                        <td>
                                            <button onClick={() => restoreItem('faculties', f.id)} className="restore-btn">Restore</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    {archiveTab === 'courses' && (
                        <table>
                            <thead><tr><th>#</th><th>Course</th><th>Code</th><th>Action</th></tr></thead>
                            <tbody>
                                {archivedCourses.filter(c => `${c.name} ${c.code}`.toLowerCase().includes(archivesSearch.toLowerCase())).map((c, i) => (
                                    <tr key={c.id}>
                                        <td>{i + 1}</td>
                                        <td>{c.name}</td>
                                        <td>{c.code}</td>
                                        <td>
                                            <button onClick={() => restoreItem('courses', c.id)} className="restore-btn">Restore</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {archiveTab === 'departments' && (
                        <table>
                            <thead><tr><th>#</th><th>Department</th><th>Code</th><th>Action</th></tr></thead>
                            <tbody>
                                {archivedDepartments.filter(d => `${d.name} ${d.code}`.toLowerCase().includes(archivesSearch.toLowerCase())).map((d, i) => (
                                    <tr key={d.id}>
                                        <td>{i + 1}</td>
                                        <td>{d.name}</td>
                                        <td>{d.code}</td>
                                        <td>
                                            <button onClick={() => restoreItem('departments', d.id)} className="restore-btn">Restore</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {archiveTab === 'years' && (
                        <table>
                            <thead><tr><th>#</th><th>Academic Year</th><th>Start</th><th>End</th><th>Action</th></tr></thead>
                            <tbody>
                                {archivedYears.filter(y => `${y.year}`.toLowerCase().includes(archivesSearch.toLowerCase())).map((y, i) => (
                                    <tr key={y.id}>
                                        <td>{i + 1}</td>
                                        <td>{y.year}</td>
                                        <td>{y.start_year || ''}</td>
                                        <td>{y.end_year || ''}</td>
                                        <td>
                                            <button onClick={() => restoreItem('years', y.id)} className="restore-btn">Restore</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
}

export default SystemSettings;
