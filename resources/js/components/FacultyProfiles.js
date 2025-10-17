import React, { useEffect, useState } from "react";
import axios from 'axios';
import "../../sass/FacultyProfiles.scss";

function FacultyProfiles() {
    const [faculties, setFaculties] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    // archived faculties UI removed - archived list shown only in SystemSettings
    const [form, setForm] = useState({
        faculty_id: "",
        first_name: "",
        last_name: "",
        gender: "",
        birthdate: "",
        email: "",
        department_id: "",
        academic_year_id: "",
        position: ""
    });
    const [editingId, setEditingId] = useState(null);

    // Fetch faculties + departments
    useEffect(() => {
        const token = localStorage.getItem('token');
        const headers = token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' };

        axios.get('/api/faculties', { headers })
            .then(res => { setFaculties(res.data); })
            .catch(err => console.error('Error fetching faculties:', err));

        axios.get('/api/departments', { headers })
            .then(res => setDepartments(res.data))
            .catch(err => console.error('Error fetching departments:', err));

        // fetch academic years for selection
        axios.get('/api/academic-years', { headers })
            .then(res => setAcademicYears(res.data))
            .catch(err => console.error('Error fetching academic years:', err));

        // archived faculties are not fetched here anymore
    }, []);

    const formatDate = (input, fallbackObj = null) => {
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

        if (typeof input === 'object') {
            const fromInput = findInObject(input);
            if (fromInput) return fromInput;
        }
        if (fallbackObj && typeof fallbackObj === 'object') {
            const fromFallback = findInObject(fallbackObj);
            if (fromFallback) return fromFallback;
        }
        return '—';
    };

    const [showAddModal, setShowAddModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e && e.preventDefault && e.preventDefault();
        try {
            const combinedName = `${(form.first_name || '').trim()} ${(form.last_name || '').trim()}`.trim();
            const payload = { ...form, name: combinedName, academic_year_id: form.academic_year_id || null };
            const url = editingId ? `/api/faculties/${editingId}` : '/api/faculties';
            const method = editingId ? 'PUT' : 'POST';

            const token = localStorage.getItem('token');
            const headers = token ? { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${token}` } : { 'Content-Type': 'application/json', Accept: 'application/json' };
            const axiosMethod = editingId ? axios.put : axios.post;
            const res = await axiosMethod(url, payload, { headers });
            const data = res.data;
            if (editingId) {
                setFaculties(prev => prev.map(f => f.id === data.id ? data : f));
                setEditingId(null);
            } else {
                setFaculties(prev => [...prev, data]);
            }

            setForm({
                faculty_id: "",
                first_name: "",
                last_name: "",
                gender: "",
                birthdate: "",
                email: "",
                department_id: "",
                academic_year_id: "",
                position: ""
            });
            return data;
        } catch (err) {
            console.error('Error saving faculty:', err);
            throw err;
        }
    };

    // Archive a faculty (move to archived_faculties)
    const archiveFaculty = (id) => {
        if (!confirm('Archive this faculty?')) return;
        {
            const token = localStorage.getItem('token');
            const headers = token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' };
            axios.post(`/api/archive/faculties/${id}`, null, { headers })
                .then(res => setFaculties(prev => prev.filter(f => f.id !== id)))
                .catch(async err => {
                    const payload = err.response?.data || null;
                    console.error('Archive failed', err.response?.status, payload);
                    alert(payload?.message || 'Failed to archive faculty');
                });
        }
    };

    // Permanently delete a faculty
    const deleteFaculty = (id) => {
        if (!confirm('Delete this faculty permanently? This cannot be undone.')) return;
        {
            const token = localStorage.getItem('token');
            const headers = token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' };
            axios.delete(`/api/faculties/${id}`, { headers })
                .then(() => setFaculties(prev => prev.filter(f => f.id !== id)))
                .catch(async err => {
                    const payload = err.response?.data || null;
                    console.error('Delete failed', err.response?.status, payload);
                    alert(payload?.message || 'Failed to delete faculty');
                });
        }
    };

    // restore functionality moved to SystemSettings; not handled here

    const startEdit = (faculty) => {
        setEditingId(faculty.id);
        // split full name into first/last for editing
        const parts = (faculty.name || '').trim().split(/\s+/);
        const last = parts.length > 1 ? parts.pop() : '';
        const first = parts.join(' ');
        setForm({
            faculty_id: faculty.faculty_id || "",
            first_name: first || (faculty.name || ''),
            last_name: last || '',
            gender: faculty.gender || "",
            birthdate: (faculty.birthdate && typeof faculty.birthdate === 'string') ? faculty.birthdate.split('T')[0] : (faculty.birthdate || ""),
            email: faculty.email || "",
            department_id: faculty.department_id || (faculty.department && faculty.department.id) || "",
            academic_year_id: faculty.academic_year_id || (faculty.academic_year && faculty.academic_year.id) || "",
            position: faculty.position || "",
        });
        setShowAddModal(true);
    };

    return (
        <div className="page faculty-profiles">
            <h2>Faculty Profiles</h2>

                <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
                <button className="primary" onClick={() => { setEditingId(null); setForm({ faculty_id: "", first_name: "", last_name: "", gender: "", birthdate: "", email: "", department_id: "", academic_year_id: "", position: "" }); setShowAddModal(true); }}>+ Add Faculty</button>
                <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} style={{ minWidth: 220, padding: '6px' }}>
                    <option value="">All Departments</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <input
                    type="search"
                    placeholder="Search faculty by name, id, email or department..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ flex: 1, padding: '8px 12px' }}
                />
            </div>

            {/* debug output removed */}

            {/* Add Faculty Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                                <div className="modal-header">
                            <h3>{editingId ? 'Edit Faculty' : 'Add New Faculty'}</h3>
                            <button className="close" onClick={() => { setShowAddModal(false); setEditingId(null); }}>{/* close */}×</button>
                        </div>
                        <div className="modal-body">
                            <form onSubmit={async (e) => { try { await handleSubmit(e); setShowAddModal(false); } catch (err) { /* keep modal open on error */ } }} className="faculty-form">
                                <input type="text" name="first_name" value={form.first_name} placeholder="First Name" onChange={handleChange} required />
                                <input type="text" name="faculty_id" value={form.faculty_id} placeholder="Faculty ID" onChange={handleChange} required />
                                <input type="text" name="last_name" value={form.last_name} placeholder="Last Name" onChange={handleChange} required />
                                <select name="gender" value={form.gender} onChange={handleChange} required>
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                                <input type="date" name="birthdate" value={form.birthdate} onChange={handleChange} required={!editingId} />
                                <input type="email" name="email" value={form.email} placeholder="Email" onChange={handleChange} required />
                                <select name="department_id" value={form.department_id} onChange={handleChange} required>
                                    <option value="">Select Department</option>
                                    {departments.map(dep => <option key={dep.id} value={dep.id}>{dep.name}</option>)}
                                </select>
                                <select name="academic_year_id" value={form.academic_year_id || ''} onChange={handleChange}>
                                    <option value="">Select Academic Year</option>
                                    {academicYears.map(y => <option key={y.id} value={y.id}>{y.year}</option>)}
                                </select>
                                <select name="position" value={form.position} onChange={handleChange} required>
                                    <option value="">Select Position</option>
                                    <option value="Professor">Professor</option>
                                    <option value="Associate Professor">Associate Professor</option>
                                    <option value="Assistant Professor">Assistant Professor</option>
                                    <option value="Lecturer">Lecturer</option>
                                    <option value="Dean">Dean</option>
                                    <option value="Staff">Staff</option>
                                </select>
                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                    <button type="button" onClick={() => { setShowAddModal(false); setEditingId(null); }}>Cancel</button>
                                    <button type="submit">{editingId ? 'Save' : 'Add Faculty'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Table Container */}
            <div className="table-container">
                <h3>All Faculty</h3>
                <table className="faculty-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Faculty ID</th>
                            <th>Full Name</th>
                            <th>Gender</th>
                            <th>Birthdate</th>
                            <th>Email</th>
                            <th>Department</th>
                            <th>Position</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                                {faculties
                                    .filter(f => {
                                        // derive department id from possible shapes
                                        const getFacultyDepartmentId = (fac) => {
                                            if (!fac) return null;
                                            if (fac.department && typeof fac.department === 'object' && fac.department.id) return String(fac.department.id);
                                            if (fac.department && typeof fac.department === 'string') {
                                                const matched = departments.find(d => String(d.name) === String(fac.department));
                                                if (matched) return String(matched.id);
                                            }
                                            if (fac.department_id) return String(fac.department_id);
                                            return null;
                                        };
                                        // Apply department filter first (so it works even when searchQuery is empty)
                                        if (departmentFilter) {
                                            const depId = getFacultyDepartmentId(f);
                                            if (depId !== String(departmentFilter)) return false;
                                        }

                                        if (!searchQuery) return true;
                                        const q = searchQuery.toLowerCase();
                                        const departmentName = (f.department && typeof f.department === 'object') ? f.department.name : (f.department || '');
                                        return (
                                            String(f.name || '').toLowerCase().includes(q) ||
                                            String(f.faculty_id || '').toLowerCase().includes(q) ||
                                            String(f.email || '').toLowerCase().includes(q) ||
                                            String(departmentName || '').toLowerCase().includes(q)
                                        );
                                    })
                                    .map((f, i) => (
                                    <tr key={f.id}>
                                        <td>{i + 1}</td>
                                        <td>{f.faculty_id}</td>
                                        <td>{f.name}</td>
                                        <td>{f.gender}</td>
                                        <td>{formatDate(f.birthdate, f)}</td>
                                        <td>{f.email}</td>
                                        <td>{
                                            (f.department && typeof f.department === 'object' && f.department.name) ? f.department.name
                                            : (f.department && typeof f.department === 'string') ? f.department
                                            : (f.department_id ? (departments.find(d => String(d.id) === String(f.department_id))?.name || 'N/A') : 'N/A')
                                        }</td>
                                        <td>{f.position}</td>
                                        <td>
                                            <button onClick={() => startEdit(f)} className="edit-btn">Edit</button>
                                            <button onClick={() => archiveFaculty(f.id)} className="archive-btn">Archive</button>
                                            <button onClick={() => deleteFaculty(f.id)} className="delete-btn">Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                </table>
            </div>
        </div>
    );
}

export default FacultyProfiles;
