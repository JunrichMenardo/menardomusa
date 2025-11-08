import React, { useEffect, useRef, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
} from "chart.js";

import "../../sass/Dashboard.scss";
import { Pie } from 'react-chartjs-2';
import { Bar as HorizontalBar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);


function Dashboard() {
    const [counts, setCounts] = useState({
        students: 0,
        faculties: 0,
        departments: 0,
        courses: 0,
    });

    // full lists returned by API
    const [lists, setLists] = useState({
        students_list: [],
        faculties_list: [],
        departments_list: [],
        courses_list: [],
    });

    const [showListModal, setShowListModal] = useState(false);
    const [selectedEntity, setSelectedEntity] = useState(null); // 'students'|'departments'|'courses'|'faculties'
    const chartRef = useRef();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    // academic year state
    const [academicYears, setAcademicYears] = useState([]);
    const [selectedYear, setSelectedYear] = useState(null); // null = all years
    // calendar state
    // pie chart / calendar replacement state
    const [selectedDate, setSelectedDate] = useState(null);
    const [departmentFilter, setDepartmentFilter] = useState(null); // department id for modal filtering
    const [activities, setActivities] = useState([]);

    const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
    const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const prevMonth = () => setCalendarDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
    const nextMonth = () => setCalendarDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));

    const buildMonthMatrix = (d) => {
        const start = startOfMonth(d);
        const end = endOfMonth(d);
        const matrix = [];
        let week = [];
        // weekday index: 0 (Sun) - 6 (Sat)
        const firstWeekday = start.getDay();
        // pad first week with nulls
        for (let i = 0; i < firstWeekday; i++) week.push(null);
        for (let day = 1; day <= end.getDate(); day++) {
            week.push(new Date(d.getFullYear(), d.getMonth(), day));
            if (week.length === 7) { matrix.push(week); week = []; }
        }
        if (week.length) {
            while (week.length < 7) week.push(null);
            matrix.push(week);
        }
        return matrix;
    };

    // fetch stats for the currently selected year or for an override year when provided
    const fetchStats = (yearOverride) => {
        setLoading(true);
        setError(null);
        const y = yearOverride != null ? yearOverride : selectedYear;
        let q = "";
        if (y != null) {
            // if y looks like an integer id (numeric string), prefer id-based query param
            if (/^\d+$/.test(String(y))) {
                q = `?academic_year_id=${encodeURIComponent(String(y))}`;
            } else {
                // fallback to year string (e.g. "2024-2025")
                q = `?year=${encodeURIComponent(String(y))}`;
            }
        }
        return fetch(`/api/dashboard-stats${q}`)
            .then((res) => {
                if (!res.ok) throw new Error(`Server responded ${res.status}`);
                return res.json();
            })
            .then((data) => {
                setCounts({
                    students: data.students || 0,
                    faculties: data.faculties || 0,
                    departments: data.departments || 0,
                    courses: data.courses || 0,
                });

                setLists({
                    students_list: data.students_list || [],
                    faculties_list: data.faculties_list || [],
                    departments_list: data.departments_list || [],
                    courses_list: data.courses_list || [],
                });
                // recent activities (created/updated/archived) from server
                setActivities(data.activities || []);
            })
            .catch((err) => {
                console.error(err);
                setError(err.message || String(err));
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        // first load academic years — fetchAcademicYears will call fetchStats() for the selected year or fallback to global
        fetchAcademicYears().catch(() => {});

        // optional: auto-refresh every 30s while the page is open
        const id = setInterval(() => fetchStats(), 30000);
        return () => clearInterval(id);
    }, []);

    // fetch available academic years (best-effort; backend may expose /api/academic-years)
    const fetchAcademicYears = () => {
        // return promise so caller can chain
        return fetch('/api/academic-years')
            .then(res => {
                if (!res.ok) throw new Error('Failed to load academic years');
                return res.json();
            })
            .then(data => {
                let years = Array.isArray(data) ? data : [];

                // If API returns primitive values (e.g. [1,9] or ["2024-2025"]), normalize them
                if (years.length && typeof years[0] !== 'object') {
                    years = years.map(y => ({ id: String(y), year: String(y) }));
                } else {
                    // ensure id and year are strings when present
                    years = years.map(y => ({ id: y.id != null ? String(y.id) : undefined, year: y.year != null ? String(y.year) : (y.name ?? undefined), ...y }));
                }

                setAcademicYears(years);

                if (years.length) {
                    // prefer an explicitly marked current year; support common flag names (including 'active')
                    const current = years.find(y => y.current === true || y.is_current === true || y.active === true || y.current_year === true || y.isCurrent === true || y.default === true);
                    const pick = current ?? years[years.length - 1]; // fallback to last
                        // prefer selecting by numeric id when available (more robust). Keep a readable label from `year`.
                        const pickId = pick && (pick.id != null ? String(pick.id) : (pick.year != null ? String(pick.year) : null));
                        const pickLabel = pick && (pick.year != null ? pick.year : (pick.name ?? (pick.id != null ? String(pick.id) : null)));
                        if (pickId != null) {
                            setSelectedYear(String(pickId));
                            // immediately fetch stats for the chosen year (send id when numeric)
                            return fetchStats(String(pickId));
                        }
                        if (pickLabel != null) {
                            setSelectedYear(String(pickLabel));
                            return fetchStats(String(pickLabel));
                        }
                }
                // no academic years returned — fetch global stats
                return fetchStats();
            })
            .catch(() => {
                setAcademicYears([]);
                return fetchStats();
            });
    };

    const labels = ["Students", "Departments", "Courses", "Faculties"];
    const mappingKeys = ["students", "departments", "courses", "faculties"];
    const displayNames = { students: 'Students', departments: 'Departments', courses: 'Courses', faculties: 'Faculties' };
    const data = {
        labels,
        datasets: [
            {
                label: "Total",
                data: [counts.students, counts.departments, counts.courses, counts.faculties],
                backgroundColor: ["#1a73e8", "#00c38a", "#ff6b00", "#8e44ef"],
            },
        ],
    };
    // palette used by the chart — also used inline below to ensure immediate visual mapping
    const palette = ["#2ecc71", "#3498db", "#9b59b6", "#e74c3c"];

    // compute courses-per-department for the pie chart
    const coursesPerDepartment = (() => {
        const map = new Map();
        const namesMap = new Map();
        // initialize with departments (use name or fallback id)
        (lists.departments_list || []).forEach(d => map.set(d.id, { name: d.name || `Dept ${d.id}`, count: 0 }));
        (lists.courses_list || []).forEach(c => {
            // record course names per department for label text
            const did = c.department && c.department.id ? c.department.id : 0;
            if (!namesMap.has(did)) namesMap.set(did, []);
            // prefer course.code for compact labels; fallback to name then id
            namesMap.get(did).push(c.code || c.name || `Course ${c.id}`);

            if (c.department && c.department.id && map.has(c.department.id)) {
                map.get(c.department.id).count += 1;
            } else {
                // unknown department — group under id 0
                if (!map.has(0)) map.set(0, { name: 'Unassigned', count: 0 });
                map.get(0).count += 1;
            }
        });
        // attach a sampleName to each department entry (exact course name when one, otherwise first + N more)
        return Array.from(map.entries()).map(([id, v]) => {
            const names = namesMap.get(id) || [];
            let sample = '';
            if (names.length === 1) sample = names[0];
            else if (names.length > 1) sample = `${names[0]} +${names.length - 1} more`;
            else sample = v.name; // fallback to dept name when no course names available
            return ({ id, name: v.name, count: v.count, sampleName: sample });
        });
    })();

    // compute students-per-course for the horizontal bar chart (robust to different shapes)
    const studentsPerCourse = (() => {
        const map = new Map();
        const courses = (lists.courses_list || []);
        // seed with courses (use id as key)
        courses.forEach(c => map.set(String(c.id), { id: String(c.id), code: c.code || c.name || `Course ${c.id}`, count: 0, raw: c }));

        const students = (lists.students_list || []);

        // helper to increment by course id (string)
        const inc = (cid) => {
            if (cid == null) return;
            const key = String(cid);
            if (map.has(key)) map.get(key).count += 1;
            else {
                // unknown course id — add a placeholder so it appears
                map.set(key, { id: key, code: String(cid), count: 1, raw: null });
            }
        };

        // 1) try to count by inspecting students' course relations
        students.forEach(s => {
            try {
                if (Array.isArray(s.courses)) {
                    s.courses.forEach(cs => {
                        const cid = cs && cs.id ? cs.id : (typeof cs === 'number' || typeof cs === 'string' ? cs : (cs && cs.course_id ? cs.course_id : null));
                        inc(cid);
                    });
                } else if (s.course || s.course_id || s.courseId) {
                    // students_list now contains a 'course' string (per backend). It may be a course id, code, or name.
                    const cs = s.course || s.course_id || s.courseId;
                    // if cs is an object with id, use it
                    if (cs && cs.id) {
                        inc(cs.id);
                    } else if (typeof cs === 'number' || (typeof cs === 'string' && cs.match(/^\d+$/))) {
                        // numeric string or number -> treat as id
                        inc(cs);
                    } else if (typeof cs === 'string') {
                        // try to match by course.code or course.name
                        const match = courses.find(c => String(c.code) === String(cs) || String(c.name) === String(cs));
                        if (match) inc(match.id);
                        else {
                            // as a last resort, increment a placeholder key (will appear in chart)
                            inc(cs);
                        }
                    }
                }
            } catch (e) {
                // ignore malformed student records
            }
        });

        // 2) if counts are all zero, try to use course-level counts (common property names)
        const totalCount = Array.from(map.values()).reduce((s, v) => s + v.count, 0);
        if (totalCount === 0) {
            courses.forEach(c => {
                const key = String(c.id);
                const maybe = c.students_count ?? c.enrolled_count ?? c.enrollments_count ?? c.enrollments?.length ?? c.students?.length ?? 0;
                const n = typeof maybe === 'number' ? maybe : (Number(maybe) || 0);
                if (map.has(key)) map.get(key).count = n;
                else map.set(key, { id: key, code: c.code || c.name || `Course ${c.id}`, count: n, raw: c });
            });
        }

        // 3) final fallback: ensure at least zero counts for courses
        courses.forEach(c => {
            const key = String(c.id);
            if (!map.has(key)) map.set(key, { id: key, code: c.code || c.name || `Course ${c.id}`, count: 0, raw: c });
        });

        // convert and sort
        return Array.from(map.values()).map(v => ({ id: v.id, code: v.code, count: v.count })).sort((a,b) => b.count - a.count);
    })();

    const studentsPerCourseLabels = studentsPerCourse.map(c => c.code);
    const studentsPerCourseData = {
        labels: studentsPerCourseLabels,
        datasets: [{ 
            label: 'Students', 
            data: studentsPerCourse.map(c => c.count), 
            backgroundColor: '#1a73e8',
            barThickness: 20,
            borderRadius: 4
        }]
    };

    const studentsPerCourseOptions = {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: true } },
        scales: {
            x: { beginAtZero: true, ticks: { stepSize: 1 }, suggestedMax: Math.max(1, ...(studentsPerCourse.map(c => c.count))) }
        }
    };

    const pieLabels = coursesPerDepartment.map(d => d.name);
    const pieData = {
        labels: pieLabels,
        datasets: [{ 
            data: coursesPerDepartment.map(d => d.count), 
            backgroundColor: ['#1a73e8', '#00c38a', '#ff6b00', '#8e44ef']
        }]
    };

    const pieOptions = {
        responsive: true,
        maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: true }, sliceLabelPlugin: { color: '#222', font: '600 12px system-ui, Arial', labelTexts: coursesPerDepartment.map(d => d.sampleName) } },
        onClick: (evt, elements) => {
            if (!elements || !elements.length) return;
            const idx = elements[0].index;
            const dept = coursesPerDepartment[idx];
            if (dept) {
                setDepartmentFilter(dept.id);
                setSelectedEntity('courses');
                setShowListModal(true);
            }
        }
    };

    // small plugin to draw labels inside each pie slice (center) using course codes
    const sliceLabelPlugin = {
        id: 'sliceLabelPlugin',
        afterDatasetsDraw: (chart, args, pluginOptions) => {
            const { ctx } = chart;
            const dataset = chart.data.datasets[0];
            if (!dataset) return;

            const meta = chart.getDatasetMeta(0);
            ctx.save();

            // helper: convert color string to RGB array
            const parseColor = (c) => {
                if (!c) return null;
                // hex
                if (typeof c === 'string' && c[0] === '#') {
                    const hex = c.replace('#', '');
                    const bigint = parseInt(hex.length === 3 ? hex.split('').map(ch => ch+ch).join('') : hex, 16);
                    return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
                }
                // rgb(a)
                const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(c);
                if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
                return null;
            };

            const luminance = (rgb) => {
                if (!rgb) return 0;
                // standard relative luminance
                const srgb = rgb.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
                return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
            };

            meta.data.forEach((element, index) => {
                const value = dataset.data[index];
                const labelTexts = pluginOptions && pluginOptions.labelTexts ? pluginOptions.labelTexts : [];
                const labelText = labelTexts[index] || `${value} Courses`;

                // center angle
                const startAngle = element.startAngle;
                const endAngle = element.endAngle;
                const angle = (startAngle + endAngle) / 2;

                // position roughly in the middle of the slice (between inner and outer radius)
                const innerR = element.innerRadius || 0;
                const outerR = element.outerRadius || 0;
                const r = innerR + (outerR - innerR) * 0.55; // slightly past middle
                const x = element.x + Math.cos(angle) * r;
                const y = element.y + Math.sin(angle) * r;

                // determine background color for contrast
                const bgColor = (Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[index] : dataset.backgroundColor) || pluginOptions && pluginOptions.bgColor;
                const rgb = parseColor(bgColor);
                const L = luminance(rgb);
                // if luminance is high, use dark text; otherwise white
                const textColor = pluginOptions && pluginOptions.color ? pluginOptions.color : (L > 0.6 ? '#222' : '#fff');

                ctx.fillStyle = textColor;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.font = (pluginOptions && pluginOptions.font) || '600 12px system-ui, Arial';
                try {
                    ctx.fillText(labelText, x, y);
                } catch (e) {
                    // ignore
                }
            });

            ctx.restore();
        }
    };

    const maxCount = Math.max(counts.students, counts.departments, counts.courses, counts.faculties, 1);
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            title: {
                display: false
            },
            tooltip: {
                backgroundColor: '#fff',
                titleColor: '#1e293b',
                bodyColor: '#1e293b',
                bodyFont: {
                    family: 'Inter',
                    size: 13
                },
                padding: 12,
                borderColor: 'rgba(0,0,0,0.05)',
                borderWidth: 1,
                callbacks: {
                    label: (context) => `${context.dataset.label || ""}: ${context.parsed?.y ?? context.parsed}`,
                },
                displayColors: false,
            },
        },
        // change cursor to pointer when hovering over a bar
        onHover: (event, chartElements) => {
            try {
                const target = event?.native?.target || event?.target;
                if (target) target.style.cursor = chartElements && chartElements.length ? 'pointer' : 'default';
            } catch (e) {
                // ignore in non-browser or unexpected events
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    // show integer ticks when counts are small
                    stepSize: 1,
                },
                suggestedMax: Math.max(1, Math.ceil(maxCount * 1.25)),
            },
        },
    };

    const handleBarClick = (event, elements) => {
        if (!elements || !elements.length) return;
        const idx = elements[0].index;
        // mapping order matches data array and labels
        const mapping = ["students", "departments", "courses", "faculties"];
        const entity = mapping[idx];
        setSelectedEntity(entity);
        setShowListModal(true);
    };

    const renderListItems = () => {
        if (!selectedEntity) return null;

        if (selectedEntity === "students") {
            return lists.students_list.map((s) => <li key={s.id}>{s.name} — {s.email}</li>);
        }

        if (selectedEntity === "departments") {
            return lists.departments_list.map((d) => <li key={d.id}>{d.name} ({d.code})</li>);
        }

        if (selectedEntity === "courses") {
            // if departmentFilter is set, show only courses for that department
            const rows = (lists.courses_list || []).filter(c => {
                if (!departmentFilter) return true;
                return c.department && (c.department.id === departmentFilter || c.department === departmentFilter);
            });
            return rows.map((c) => (
                <li key={c.id}>{c.name} ({c.code}) {c.department ? `— ${c.department.name}` : ""}</li>
            ));
        }

        if (selectedEntity === "faculties") {
            return lists.faculties_list.map((f) => (
                <li key={f.id}>{f.name} — {f.position} {f.email ? `— ${f.email}` : ""}</li>
            ));
        }

        return null;
    };

    return (
        <div className="page dashboard">
            <div className="page-header">
                <h2>Dashboard</h2>
                <p className="subtitle">Overview of students and faculty</p>
            </div>

            <div className="stats">
                {/* simple count cards remain - use inline styles (palette) to avoid any caching issues */}
                <div className="card card--students">
                    <div className="card-content">
                        <div className="card-title">Total Students</div>
                        <div className="count">{counts.students}</div>
                        <div className="card-subtitle">Active enrollments</div>
                    </div>
                    <div className="card-icon">👨‍🎓</div>
                </div>
                <div className="card card--faculty">
                    <div className="card-content">
                        <div className="card-title">Total Faculty</div>
                        <div className="count">{counts.faculties}</div>
                        <div className="card-subtitle">Active members</div>
                    </div>
                    <div className="card-icon">👨‍🏫</div>
                </div>
                <div className="card card--courses">
                    <div className="card-content">
                        <div className="card-title">Total Courses</div>
                        <div className="count">{counts.courses}</div>
                        <div className="card-subtitle">Available programs</div>
                    </div>
                    <div className="card-icon">📚</div>
                </div>
                <div className="card card--departments">
                    <div className="card-content">
                        <div className="card-title">Total Departments</div>
                        <div className="count">{counts.departments}</div>
                        <div className="card-subtitle">Active departments</div>
                    </div>
                    <div className="card-icon">🏛️</div>
                </div>
            </div>

            

            <div className="chart-container">
                <div className="chart-header">
                    <div className="chart-grid">
                        <div className="chart-section">
                            <h3>Students per Course</h3>
                            <div className="chart-main">
                                <Bar ref={chartRef} data={data} options={options} onClick={(evt, elements) => handleBarClick(evt, elements)} />
                            </div>
                        </div>
                        <div className="chart-detail">
                            <div className="chart-section">
                                <h3>Students per Course</h3>
                                <div className="bar-chart">
                                    <HorizontalBar data={studentsPerCourseData} options={studentsPerCourseOptions} />
                                </div>
                            </div>
                            
                            <div className="chart-section">
                                <h3>Faculty per Department</h3>
                                <div className="pie-chart">
                                    <Pie data={pieData} options={pieOptions} plugins={[sliceLabelPlugin]} />
                                </div>
                            </div>
                        </div>

                        <div className="year-selector">
                            <label className="year-label">
                                <select
                                    value={selectedYear ?? ''}
                                    onChange={(e) => {
                                        const v = e.target.value;
                                        setSelectedYear(v);
                                        // fetch immediately for the new year
                                        fetchStats(v);
                                    }}
                                    className="year-select"
                                    aria-label="Select academic year"
                                    disabled={loading || academicYears.length === 0}
                                >
                                    {academicYears.length === 0 ? (
                                        <option value="">Loading academic years…</option>
                                    ) : (
                                        academicYears.map(y => (
                                            (y && typeof y === 'object') ? (
                                                <option key={String(y.id ?? y.year ?? y.name)} value={String(y.id ?? y.year ?? '')}>{y.year ?? y.name ?? (y.start ? `${y.start} - ${y.end}` : String(y.id ?? ''))}</option>
                                            ) : (
                                                <option key={String(y)} value={String(y)}>{String(y)}</option>
                                            )
                                        ))
                                    )}
                                </select>
                            </label>
                            {loading && <div className="status-loading">Loading…</div>}
                            {error && <div className="status-error">Error: {error}</div>}
                        </div>
                    </div>
                </div>

                {/* Totals row: clickable summary chips for quick interaction */}
            <div className="chart-header">
                <div className="chart-title">
                    <h3>Students per Course</h3>
                </div>
                <div className="chart-metrics">
                    <div className="metric metric--students">
                        <div className="metric-icon">👨‍🎓</div>
                        <div className="metric-label">Computer Science</div>
                        <div className="metric-value">2</div>
                    </div>
                    <div className="metric metric--engineering">
                        <div className="metric-icon">⚙️</div>
                        <div className="metric-label">Engineering</div>
                        <div className="metric-value">2</div>
                    </div>
                    <div className="metric metric--arts">
                        <div className="metric-icon">🎨</div>
                        <div className="metric-label">Arts and Science</div>
                        <div className="metric-value">2</div>
                    </div>
                    <div className="metric metric--business">
                        <div className="metric-icon">💼</div>
                        <div className="metric-label">Business Administration</div>
                        <div className="metric-value">2</div>
                    </div>
                </div>
                </div>
            </div>

            {/* Modal listing all items of selected entity (no table) */}
            {showListModal && selectedEntity && (
                <div className="modal-overlay" onClick={() => { setDepartmentFilter(null); setShowListModal(false); }}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h4 style={{ margin: 0, textTransform: 'capitalize' }}>
                                {displayNames[selectedEntity] || selectedEntity} — {counts[selectedEntity] ?? 0}
                            </h4>
                            <button className="close" onClick={() => { setDepartmentFilter(null); setShowListModal(false); }}>×</button>
                        </div>
                        <div className="modal-body">
                            <ul className="list-plain">
                                {renderListItems()}
                                {(() => {
                                    const arrKey = {
                                        students: 'students_list',
                                        departments: 'departments_list',
                                        courses: 'courses_list',
                                        faculties: 'faculties_list',
                                    }[selectedEntity];
                                    if (lists[arrKey]?.length === 0) return <li style={{ color: '#666' }}>No items.</li>;
                                    return null;
                                })()}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Recent activity feed (moved below charts) */}
            <div className="recent-activities">
                <h3>Recent Activity</h3>
                {activities.length === 0 ? (
                    <div className="no-activity">No recent activity.</div>
                ) : (
                    <ul className="activity-list">
                        {activities.map((a, i) => (
                            <li key={`${a.model}-${a.subject?.id}-${i}`} className="activity-item">
                                <div className="activity-icon">
                                    {a.action === 'created' ? '+' : (a.action === 'updated' ? '✎' : (a.action === 'archived' ? '📦' : '?'))}
                                </div>
                                <div className="activity-content">
                                    <div className="activity-title">
                                        <strong>{a.subject?.name ?? '—'}</strong> 
                                        <span className="activity-model">({a.model})</span>
                                    </div>
                                    <div className="activity-meta">
                                        {a.action.charAt(0).toUpperCase() + a.action.slice(1)} — {new Date(a.timestamp).toLocaleString()}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

export default Dashboard;