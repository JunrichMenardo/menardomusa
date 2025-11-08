import React, { useEffect, useState } from "react";
import axios from 'axios';
import "../../sass/Reports.scss";

function Reports() {
    const [activeTab, setActiveTab] = useState('students');
    const [students, setStudents] = useState([]);
    const [faculties, setFaculties] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);

    const [courseFilter, setCourseFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        setLoading(true);
        Promise.all([
            axios.get('/api/students', { headers }).then(r => r.data).catch(() => []),
            axios.get('/api/faculties', { headers }).then(r => r.data).catch(() => []),
            axios.get('/api/courses', { headers }).then(r => r.data).catch(() => []),
            axios.get('/api/departments', { headers }).then(r => r.data).catch(() => []),
        ]).then(([st, f, c, d]) => {
            setStudents(Array.isArray(st) ? st : []);
            setFaculties(Array.isArray(f) ? f : []);
            setCourses(Array.isArray(c) ? c : []);
            setDepartments(Array.isArray(d) ? d : []);
        }).catch(err => {
            console.error('Failed to load report data', err);
            setError('Failed to load data');
        }).finally(() => setLoading(false));
    }, []);

    const filteredStudents = students.filter(s => {
        // If a courseFilter is provided we'll check it below; otherwise
        // continue so searchQuery can still filter the full list.
        // derive course id from possible shapes
        const getCourseId = (st) => {
            if (!st) return null;
            if (st.course && typeof st.course === 'object' && st.course.id) return String(st.course.id);
            if (st.course_id) return String(st.course_id);
            if (typeof st.course === 'string') {
                const match = courses.find(c => String(c.name) === String(st.course) || String(c.code) === String(st.course));
                if (match) return String(match.id);
            }
            return null;
        };
    if (courseFilter && String(getCourseId(s)) !== String(courseFilter)) return false;

    if (!searchQuery) return true;
        const q = String(searchQuery).toLowerCase();
        const courseName = (s.course && typeof s.course === 'object') ? s.course.name : (s.course || '');
        const deptName = (s.department && typeof s.department === 'object') ? s.department.name : (s.department || '');
        return (
            String(s.name || '').toLowerCase().includes(q) ||
            String(s.student_id || '').toLowerCase().includes(q) ||
            String(s.email || '').toLowerCase().includes(q) ||
            String(courseName || '').toLowerCase().includes(q) ||
            String(deptName || '').toLowerCase().includes(q)
        );
    });

    const filteredFaculties = faculties.filter(f => {
        // If a departmentFilter is provided we'll check it below; otherwise
        // continue so searchQuery can still filter the full list.
        const getDepId = (fac) => {
            if (!fac) return null;
            if (fac.department && typeof fac.department === 'object' && fac.department.id) return String(fac.department.id);
            if (fac.department_id) return String(fac.department_id);
            if (typeof fac.department === 'string') {
                const match = departments.find(d => String(d.name) === String(fac.department));
                if (match) return String(match.id);
            }
            return null;
        };
    if (departmentFilter && String(getDepId(f)) !== String(departmentFilter)) return false;

    if (!searchQuery) return true;
        const q = String(searchQuery).toLowerCase();
        const depName = (f.department && typeof f.department === 'object') ? f.department.name : (f.department || '');
        return (
            String(f.name || '').toLowerCase().includes(q) ||
            String(f.email || '').toLowerCase().includes(q) ||
            String(f.position || '').toLowerCase().includes(q) ||
            String(depName || '').toLowerCase().includes(q)
        );
    });

    // Helper to format a date field (birthdate or dob)
    const formatBirthdate = (obj) => {
        if (!obj) return '';
        const val = obj.birthdate || obj.dob || obj.date_of_birth || obj.birth_date;
        if (!val) return '';
        try {
            const d = new Date(val);
            if (isNaN(d.getTime())) return '';
            return d.toLocaleDateString();
        } catch (e) {
            return '';
        }
    };

    const downloadCSV = (rows, columns, filename) => {
        const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
        const header = columns.map(c => esc(c.label)).join(',');
        const body = rows.map(r => columns.map(c => esc(c.value(r))).join(',')).join('\n');
        const csv = header + '\n' + body;
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'report.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    const handleDownloadStudents = () => {
        const cols = [
            { label: 'Name', value: s => s.name || '' },
            { label: 'Course', value: s => (s.course && s.course.name) ? s.course.name : (s.course || (s.course_id ? (courses.find(c => String(c.id) === String(s.course_id))?.name || '') : '')) },
            { label: 'Year Level', value: s => s.year_level ?? '' },
            { label: 'Sex', value: s => s.gender ?? s.sex ?? '' },
            { label: 'Date of Birth', value: s => (s.birthdate ? (new Date(s.birthdate).toLocaleDateString()) : (s.dob ? (new Date(s.dob).toLocaleDateString()) : '')) },
            { label: 'Email', value: s => s.email || '' },
            { label: 'Phone', value: s => s.phone || '' },
        ];
        downloadCSV(filteredStudents, cols, `students-report${courseFilter ? '-course-' + courseFilter : ''}.csv`);
    };

    const handleDownloadFaculties = () => {
        const cols = [
            { label: 'Name', value: f => f.name || '' },
            { label: 'Department', value: f => (f.department && f.department.name) ? f.department.name : (f.department || (f.department_id ? (departments.find(d => String(d.id) === String(f.department_id))?.name || '') : '')) },
            { label: 'Position', value: f => f.position || '' },
            { label: 'Email', value: f => f.email || '' },
            { label: 'Birthdate', value: f => formatBirthdate(f) || '' },
        ];
        downloadCSV(filteredFaculties, cols, `faculty-report${departmentFilter ? '-dept-' + departmentFilter : ''}.csv`);
    };

    return (
        <div className="page reports-page">
            <h2>Reports</h2>
            <p className="muted">Generate and download reports for students and faculty</p>

            <div className="tabs">
                <button className={activeTab === 'students' ? 'active' : ''} onClick={() => setActiveTab('students')}>Student Reports</button>
                <button className={activeTab === 'faculties' ? 'active' : ''} onClick={() => setActiveTab('faculties')}>Faculty Reports</button>
            </div>

            <div className="report-card">
                <div className="report-card-header">
                    <h3>{activeTab === 'students' ? 'Student Report' : 'Faculty Report'}</h3>
                    <div className="report-controls">
                        <input
                            type="search"
                            className="search-input"
                            placeholder="Search by name, id, email, course or department..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                        {activeTab === 'students' ? (
                            <select value={courseFilter} onChange={e => setCourseFilter(e.target.value)}>
                                <option value="">All Courses</option>
                                {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        ) : (
                            <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)}>
                                <option value="">All Departments</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                        )}
                        <button className="primary" onClick={activeTab === 'students' ? handleDownloadStudents : handleDownloadFaculties} disabled={loading}>{loading ? 'Preparing…' : 'Download Report'}</button>
                    </div>
                </div>

                <div className="report-summary">Total {activeTab === 'students' ? 'Students' : 'Faculties'}: {activeTab === 'students' ? filteredStudents.length : filteredFaculties.length}</div>

                <div className="table-wrap">
                    {loading && <div className="muted">Loading…</div>}
                    {!loading && activeTab === 'students' && (
                        <table className="report-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Course</th>
                                    <th>Year Level</th>
                                    <th>Sex</th>
                                    <th>Date of Birth</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStudents.map(s => (
                                    <tr key={s.id}>
                                        <td>{s.name || ''}</td>
                                        <td>{(s.course && s.course.name) ? s.course.name : (s.course || (s.course_id ? (courses.find(c => String(c.id) === String(s.course_id))?.name || '') : ''))}</td>
                                        <td>{s.year_level ?? ''}</td>
                                        <td>{s.gender ?? s.sex ?? ''}</td>
                                        <td>{s.birthdate ? new Date(s.birthdate).toLocaleDateString() : (s.dob ? new Date(s.dob).toLocaleDateString() : '')}</td>
                                        <td>{s.email || ''}</td>
                                        <td>{s.phone || ''}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {!loading && activeTab === 'faculties' && (
                        <table className="report-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Department</th>
                                    <th>Position</th>
                                    <th>Email</th>
                                    <th>Birthdate</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredFaculties.map(f => (
                                    <tr key={f.id}>
                                        <td>{f.name || ''}</td>
                                        <td>{(f.department && f.department.name) ? f.department.name : (f.department || (f.department_id ? (departments.find(d => String(d.id) === String(f.department_id))?.name || '') : ''))}</td>
                                        <td>{f.position || ''}</td>
                                        <td>{f.email || ''}</td>
                                        <td>{(f.birthdate ? new Date(f.birthdate).toLocaleDateString() : (f.dob ? new Date(f.dob).toLocaleDateString() : '—'))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Reports;
