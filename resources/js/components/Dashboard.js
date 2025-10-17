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
    // calendar state
    // pie chart / calendar replacement state
    const [selectedDate, setSelectedDate] = useState(null);
    const [departmentFilter, setDepartmentFilter] = useState(null); // department id for modal filtering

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

    const fetchStats = () => {
        setLoading(true);
        setError(null);
        fetch("/api/dashboard-stats")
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
            })
            .catch((err) => {
                console.error(err);
                setError(err.message || String(err));
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchStats();
        // optional: auto-refresh every 30s while the page is open
        const id = setInterval(fetchStats, 30000);
        return () => clearInterval(id);
    }, []);

    const labels = ["Students", "Departments", "Courses", "Faculties"];
    const mappingKeys = ["students", "departments", "courses", "faculties"];
    const displayNames = { students: 'Students', departments: 'Departments', courses: 'Courses', faculties: 'Faculties' };
    const data = {
        labels,
        datasets: [
            {
                label: "Total",
                data: [counts.students, counts.departments, counts.courses, counts.faculties],
                backgroundColor: ["#2ecc71", "#3498db", "#9b59b6", "#e74c3c"],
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
        datasets: [{ label: 'Students', data: studentsPerCourse.map(c => c.count), backgroundColor: studentsPerCourse.map((_,i) => ['#60a5fa','#34d399','#f472b6','#f59e0b','#a78bfa','#fb7185'][i % 6]) }]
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
        datasets: [{ data: coursesPerDepartment.map(d => d.count), backgroundColor: pieLabels.map((_,i) => ['#60a5fa','#34d399','#f472b6','#f59e0b','#a78bfa','#fb7185'][i % 6]) }]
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
                display: true,
                text: "Database Totals (click a bar to view items)",
            },
            tooltip: {
                callbacks: {
                    label: (context) => `${context.dataset.label || ""}: ${context.parsed?.y ?? context.parsed}`,
                },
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
            <h2>Dashboard</h2>

            <div className="stats">
                {/* simple count cards remain - use inline styles (palette) to avoid any caching issues */}
                <div className="card card--students" style={{ background: `linear-gradient(90deg, ${palette[0]}0A, rgba(255,255,255,0))` }}>
                    <div style={{ color: '#27ae60' }}>🎓</div>
                    <div>Students</div>
                    <div className="count" style={{ color: palette[0] }}>{counts.students}</div>
                </div>
                <div className="card card--departments" style={{ background: `linear-gradient(90deg, ${palette[1]}0A, rgba(255,255,255,0))` }}>
                    <div style={{ color: '#2b86d6' }}>🏛️</div>
                    <div>Departments</div>
                    <div className="count" style={{ color: palette[1] }}>{counts.departments}</div>
                </div>
                <div className="card card--courses" style={{ background: `linear-gradient(90deg, ${palette[2]}0A, rgba(255,255,255,0))` }}>
                    <div style={{ color: '#8e44ad' }}>📚</div>
                    <div>Courses</div>
                    <div className="count" style={{ color: palette[2] }}>{counts.courses}</div>
                </div>
                <div className="card card--faculties" style={{ background: `linear-gradient(90deg, ${palette[3]}0A, rgba(255,255,255,0))` }}>
                    <div style={{ color: '#e03e2f' }}>👨‍🏫</div>
                    <div>Faculties</div>
                    <div className="count" style={{ color: palette[3] }}>{counts.faculties}</div>
                </div>
            </div>

            <div className="chart-container" style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <div style={{ width: 520, height: 260 }}>
                            <Bar ref={chartRef} data={data} options={options} onClick={(evt, elements) => handleBarClick(evt, elements)} />
                        </div>
                        <div style={{ width: 980, height: 420, border: '1px solid rgba(0,0,0,0.06)', borderRadius: 8, padding: 12, background: '#fff', display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'center', marginLeft: 18 }}>
                            <div style={{ width: 420, height: 420 }}>
                                <Pie data={pieData} options={pieOptions} plugins={[sliceLabelPlugin]} />
                            </div>

                            <div style={{ width: 520, height: 380 }}>
                                <HorizontalBar data={studentsPerCourseData} options={studentsPerCourseOptions} />
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <button onClick={fetchStats} style={{ padding: '6px 10px', borderRadius: 6, cursor: 'pointer' }}>Refresh</button>
                            {loading && <div style={{ color: '#666' }}>Loading…</div>}
                            {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}
                        </div>
                    </div>
                </div>

                {/* Totals row: clickable summary chips for quick interaction */}
                <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
                    {mappingKeys.map((key, idx) => (
                        <button
                            key={key}
                            onClick={() => { setSelectedEntity(key); setShowListModal(true); }}
                            style={{
                                border: '1px solid rgba(0,0,0,0.08)',
                                background: '#fff',
                                padding: '8px 12px',
                                borderRadius: 8,
                                cursor: 'pointer'
                            }}
                            aria-label={`Show ${displayNames[key]} list`}
                        >
                            <div style={{ fontSize: 12, color: '#666' }}>{displayNames[key]}</div>
                            <div style={{ fontWeight: 700, fontSize: 16 }}>{counts[key] ?? 0}</div>
                        </button>
                    ))}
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
        </div>
    );
}

export default Dashboard;
