import React, { useEffect, useState } from "react";
import axios from 'axios';
import "../../sass/FacultyProfiles.scss";

function FacultyProfiles() {
    const [faculties, setFaculties] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    const [selectedYearId, setSelectedYearId] = useState('');
    const [facultiesByYear, setFacultiesByYear] = useState([]);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedFaculty, setSelectedFaculty] = useState(null);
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
            .then(res => {
                const years = res.data || [];
                setAcademicYears(years);
                try {
                    // Prefer a persisted selection if available
                    const persisted = localStorage.getItem('lastCreatedAcademicYearId');
                    if (persisted && years.find(y => String(y.id) === String(persisted))) {
                        setSelectedYearId(String(persisted));
                    } else if (years.length > 0) {
                        // choose the most recent/advanced year; fall back to highest id
                        const latest = years.reduce((a, b) => {
                            const aid = Number(a.id || 0);
                            const bid = Number(b.id || 0);
                            return (aid >= bid) ? a : b;
                        }, years[0]);
                        setSelectedYearId(String(latest.id));
                        try { localStorage.setItem('lastCreatedAcademicYearId', String(latest.id)); } catch (e) { /* ignore */ }
                    }
                } catch (e) {
                    console.warn('Failed to auto-select academic year', e);
                }
            })
            .catch(err => console.error('Error fetching academic years:', err));

        // archived faculties are not fetched here anymore
    }, []);

    useEffect(() => {
        if (!selectedYearId) {
            setFacultiesByYear([]);
            return;
        }
        const token = localStorage.getItem('token');
        const headers = token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' };
        axios.get(`/api/academic-years/${selectedYearId}/faculties`, { headers })
            .then(res => setFacultiesByYear(res.data))
            .catch(err => { console.warn('Failed to fetch faculties by year', err); setFacultiesByYear([]); });
    }, [selectedYearId]);

    // react to academic-year-created events and read localStorage on mount
    useEffect(() => {
        try {
            const v = localStorage.getItem('lastCreatedAcademicYearId');
            if (v) setSelectedYearId(v);
        } catch (e) { /* ignore */ }

        const handler = (e) => {
            const id = e?.detail?.id || (e?.detail || null);
            if (id) setSelectedYearId(String(id));
        };
        window.addEventListener('academic-year-created', handler);
        return () => window.removeEventListener('academic-year-created', handler);
    }, []);

    // If only a single academic year exists, auto-select it after the list loads
    useEffect(() => {
        if (!academicYears || academicYears.length === 0) return;
        if (selectedYearId) return;
        if (academicYears.length === 1) {
            const only = academicYears[0];
            setSelectedYearId(String(only.id));
            try { localStorage.setItem('lastCreatedAcademicYearId', String(only.id)); } catch (err) { /* ignore */ }

            // re-fetch faculties so any academic_year_id updates from the server are visible
            const token = localStorage.getItem('token');
            const headers = token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' };
            axios.get('/api/faculties', { headers })
                .then(res => setFaculties(res.data))
                .catch(err => console.warn('Failed to re-fetch faculties after academic-year assignment', err));
        }
    }, [academicYears]);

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
                try { window.dispatchEvent(new CustomEvent('faculty-updated', { detail: { record: data } })); } catch (e) { /* ignore */ }
            } else {
                setFaculties(prev => [...prev, data]);
                try { window.dispatchEvent(new CustomEvent('faculty-created', { detail: { record: data } })); } catch (e) { /* ignore */ }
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
                    .then(() => {
                        // notify other components so dashboard/recents update
                        try { window.dispatchEvent(new CustomEvent('faculty-archived', { detail: { id } })); } catch (e) { /* ignore */ }
                    })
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
                    .then(() => {
                        // notify other components so dashboard/recents update
                        try { window.dispatchEvent(new CustomEvent('faculty-deleted', { detail: { id } })); } catch (e) { /* ignore */ }
                    })
                .catch(async err => {
                    const payload = err.response?.data || null;
                    console.error('Delete failed', err.response?.status, payload);
                    alert(payload?.message || 'Failed to delete faculty');
                });
        }
    };

    // Listen to faculty events so UI updates without manual refresh
    useEffect(() => {
        const onCreated = (e) => {
            const faculty = e?.detail?.record || e?.detail || null;
            if (!faculty) return;
            setFaculties(prev => {
                if (prev.find(f => String(f.id) === String(faculty.id))) return prev;
                return [...prev, faculty];
            });
            if (faculty.academic_year_id && String(faculty.academic_year_id) === String(selectedYearId)) {
                setFacultiesByYear(prev => {
                    if (prev.find(f => String(f.id) === String(faculty.id))) return prev;
                    return [...prev, faculty];
                });
            }
        };
        const onUpdated = (e) => {
            const faculty = e?.detail?.record || e?.detail || null;
            if (!faculty) return;
            setFaculties(prev => prev.map(f => String(f.id) === String(faculty.id) ? faculty : f));
            setFacultiesByYear(prev => prev.map(f => String(f.id) === String(faculty.id) ? faculty : f));
        };
        const onDeleted = (e) => {
            const id = e?.detail?.id || e?.detail || null;
            if (!id) return;
            setFaculties(prev => prev.filter(f => String(f.id) !== String(id)));
            setFacultiesByYear(prev => prev.filter(f => String(f.id) !== String(id)));
        };
        const onArchived = (e) => {
            const id = e?.detail?.id || e?.detail || null;
            if (!id) return;
            setFaculties(prev => prev.filter(f => String(f.id) !== String(id)));
            setFacultiesByYear(prev => prev.filter(f => String(f.id) !== String(id)));
        };

        window.addEventListener('faculty-created', onCreated);
        window.addEventListener('faculty-updated', onUpdated);
        window.addEventListener('faculty-deleted', onDeleted);
        window.addEventListener('faculty-archived', onArchived);
        const onRestored = async (e) => {
            const id = e?.detail?.id || e?.detail || null;
            if (!id) return;
            try {
                const token = localStorage.getItem('token');
                const headers = token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' };
                const res = await axios.get(`/api/faculties/${id}`, { headers });
                const faculty = res.data;
                if (!faculty) return;
                setFaculties(prev => {
                    if (prev.find(f => String(f.id) === String(faculty.id))) return prev;
                    return [...prev, faculty];
                });
                if (faculty.academic_year_id && String(faculty.academic_year_id) === String(selectedYearId)) {
                    setFacultiesByYear(prev => {
                        if (prev.find(f => String(f.id) === String(faculty.id))) return prev;
                        return [...prev, faculty];
                    });
                }
            } catch (err) {
                console.warn('Failed to fetch restored faculty', err);
            }
        };
        window.addEventListener('faculty-restored', onRestored);

        const onYearMembers = (e) => {
            const yearId = e?.detail?.yearId || e?.detail || null;
            if (!yearId) return;
            if (String(yearId) !== String(selectedYearId)) return;
            const token = localStorage.getItem('token');
            const headers = token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' };
            axios.get(`/api/academic-years/${selectedYearId}/faculties`, { headers })
                .then(res => setFacultiesByYear(res.data || []))
                .catch(err => console.warn('Failed to reload faculties by year after update', err));
        };
        window.addEventListener('academic-year-members-updated', onYearMembers);

        return () => {
            window.removeEventListener('faculty-created', onCreated);
            window.removeEventListener('faculty-updated', onUpdated);
            window.removeEventListener('faculty-deleted', onDeleted);
            window.removeEventListener('faculty-archived', onArchived);
            window.removeEventListener('faculty-restored', onRestored);
            window.removeEventListener('academic-year-members-updated', onYearMembers);
        };
    }, [selectedYearId]);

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

    const showFacultyDetails = (faculty) => {
        setSelectedFaculty(faculty);
        setShowDetailsModal(true);
    };

    return (
        <div className="page faculty-profiles">
            <div className="page-header">
                <div className="title-section">
                    <h2>Faculty Profiles</h2>
                    <p className="subtitle">Manage and view all faculty members</p>
                </div>
                <div className="header-actions">
                    <button 
                        className="btn-add" 
                        onClick={() => { 
                            setEditingId(null); 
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
                            setShowAddModal(true); 
                        }}
                    >
                        Add New Faculty
                    </button>
                </div>
            </div>

            <div className="actions-bar">
                <div className="search-section">
                    <div className="search-wrapper">
                        <i className="fas fa-search"></i>
                        <input
                            type="search"
                            placeholder="Search faculty by name, id, email or department..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </div>
                
                <div className="filters-section">
                    <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} className="filter-select">
                        <option value="">All Departments</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>

                    <select value={selectedYearId} onChange={e => setSelectedYearId(e.target.value)} className="filter-select">
                        {academicYears && academicYears.length > 0 ? (
                            academicYears.map(y => <option key={y.id} value={y.id}>{y.year}</option>)
                        ) : (
                            <option value="" disabled>No Academic Years</option>
                        )}
                    </select>
                </div>
            </div>

            {/* debug output removed */}

            <div className="table-container">
                <div className="table-header">
                    <h3>All Faculty Members</h3>
                    <p>{(selectedYearId ? facultiesByYear : faculties).length} faculty members</p>
                </div>

                <table className="data-table">
                    <thead>
                        <tr>
                            <th className="text-center">#</th>
                            <th>Faculty ID</th>
                            <th>Full Name</th>
                            <th>Email</th>
                            <th>Department</th>
                            <th>Position</th>
                            <th className="text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(selectedYearId ? facultiesByYear : faculties)
                            .filter(f => {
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
                                    <td className="text-center">{i + 1}</td>
                                    <td>
                                        <div className="faculty-id" onClick={() => showFacultyDetails(f)}>
                                            {f.faculty_id}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="faculty-name" onClick={() => showFacultyDetails(f)}>
                                            {f.name}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="faculty-email">{f.email || '—'}</div>
                                    </td>
                                    <td>
                                        {(f.department && typeof f.department === 'object' && f.department.name) ? f.department.name
                                            : (f.department && typeof f.department === 'string') ? f.department
                                            : (f.department_id ? (departments.find(d => String(d.id) === String(f.department_id))?.name || 'N/A') : 'N/A')}
                                    </td>
                                    <td>{f.position}</td>
                                    <td className="actions text-right">
                                        <div className="action-stack">
                                            <button className="edit-btn" onClick={() => startEdit(f)}>Edit</button>
                                            <button className="delete-btn" onClick={() => deleteFaculty(f.id)}>Delete</button>
                                            <button className="archive-btn" onClick={() => archiveFaculty(f.id)}>Archive</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                    </tbody>
                </table>
            </div>

            {/* Add/Edit Faculty Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal edit-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{editingId ? 'Edit Faculty Member' : 'Add New Faculty Member'}</h3>
                            <button className="close" onClick={() => { setShowAddModal(false); setEditingId(null); }}>
                                ×
                            </button>
                        </div>
                        <div className="modal-body">
                            <form onSubmit={async (e) => { try { await handleSubmit(e); setShowAddModal(false); } catch (err) { /* keep modal open on error */ } }} className="student-form">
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
                                    name="faculty_id"
                                    value={form.faculty_id}
                                    placeholder="Faculty ID"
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

                                <select name="department_id" value={form.department_id} onChange={handleChange} required>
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
                                    <button type="button" className="btn-cancel" onClick={() => { setShowAddModal(false); setEditingId(null); }}>Cancel</button>
                                    <button type="submit" className="btn-add">{editingId ? 'Save Changes' : 'Add Faculty'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Faculty Details Modal */}
            {showDetailsModal && selectedFaculty && (
                <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
                    <div className="modal details-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Faculty Details</h3>
                            <button className="close" onClick={() => setShowDetailsModal(false)}>
                                ×
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="details-grid">
                                <div className="detail-item">
                                    <label>Faculty ID</label>
                                    <p>{selectedFaculty.faculty_id}</p>
                                </div>
                                <div className="detail-item">
                                    <label>Full Name</label>
                                    <p>{selectedFaculty.name}</p>
                                </div>
                                <div className="detail-item">
                                    <label>Gender</label>
                                    <p>{selectedFaculty.gender}</p>
                                </div>
                                <div className="detail-item">
                                    <label>Birthdate</label>
                                    <p>{formatDate(selectedFaculty.birthdate, selectedFaculty)}</p>
                                </div>
                                <div className="detail-item">
                                    <label>Email</label>
                                    <p>{selectedFaculty.email}</p>
                                </div>
                                <div className="detail-item">
                                    <label>Department</label>
                                    <p>
                                        {(selectedFaculty.department && typeof selectedFaculty.department === 'object' && selectedFaculty.department.name) 
                                            ? selectedFaculty.department.name
                                            : (selectedFaculty.department && typeof selectedFaculty.department === 'string') 
                                                ? selectedFaculty.department
                                                : (selectedFaculty.department_id 
                                                    ? (departments.find(d => String(d.id) === String(selectedFaculty.department_id))?.name || 'N/A') 
                                                    : 'N/A')}
                                    </p>
                                </div>
                                <div className="detail-item">
                                    <label>Position</label>
                                    <p>{selectedFaculty.position}</p>
                                </div>
                                <div className="detail-item">
                                    <label>Status</label>
                                    <p><span className="status-badge active">Active</span></p>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowDetailsModal(false)}>Close</button>
                            <button className="btn btn-primary" onClick={() => {
                                setShowDetailsModal(false);
                                startEdit(selectedFaculty);
                            }}>Edit Faculty</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default FacultyProfiles;
