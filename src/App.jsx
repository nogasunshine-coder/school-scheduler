import React, { useMemo, useState, useEffect } from "react";

const DAYS = ["א", "ב", "ג", "ד", "ה"]; // Sun-Thu
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];
const emptyAvail = () => Object.fromEntries(DAYS.map(d => [d, new Set()]));
const uid = () => Math.random().toString(36).slice(2, 10);
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const load = (k, def) => {
  try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? def; } catch { return def; }
};

const seedTeachers = [
  { id: uid(), name: "שירה", subjects: ["עברית"], weeklyMin: 13, weeklyMax: 15, availability: (()=>{const a=emptyAvail();return a;})() },
  { id: uid(), name: "אוהד", subjects: ["מתמטיקה","אנגלית"], availability: (()=>{const a=emptyAvail(); a["א"] = new Set([1,2,3,4,5,6,7]); a["ב"] = new Set([1,2,3,4,5,6]); a["ה"] = new Set([2,3,4,5,6,7,8]); return a;})() },
  { id: uid(), name: "נועה", subjects: ["רגשי"], availability: (()=>{const a=emptyAvail(); a["א"] = new Set([1,2,3,4,5,6,7]); a["ג"] = new Set([1,2,3,4,5,6,7]); return a;})() },
  { id: uid(), name: "מיכל", subjects: ["עברית"], availability: emptyAvail() },
  { id: uid(), name: "טלי", subjects: ["אנגלית"], weeklyMin: 2, weeklyMax: 2, availability: emptyAvail() },
  { id: uid(), name: "רבקה", subjects: ["אנגלית"], weeklyMin: 4, weeklyMax: 4, availability: emptyAvail() },
  { id: uid(), name: "לוגסי", subjects: ["מתמטיקה"], weeklyMin: 2, weeklyMax: 2, availability: emptyAvail() },
  { id: uid(), name: "אידו", subjects: ["מתמטיקה"], availability: emptyAvail() }
];

const seedStudents = [
  { id: uid(), name: "מיתר נחום", klass: "ז2", subjects: ["רגשי"], meetingType: "פרטני", duration: 1 },
  { id: uid(), name: "ינון דוד", klass: "ז1", subjects: ["רגשי"], meetingType: "פרטני", duration: 1 }
];

const seedFixed = [
  { id: uid(), day: "א", period: 1, subject: "רגשי", type: "פרטני", duration: 1, teacherName: "נועה", studentIds: [], studentNames: ["מיתר נחום (ז2)"] },
  { id: uid(), day: "א", period: 3, subject: "רגשי", type: "פרטני", duration: 1, teacherName: "נועה", studentIds: [], studentNames: ["ינון דוד (ז1)"] }
];

const Pill = ({ children, className }) => (
  <span className={"inline-flex items-center rounded-full px-2 py-0.5 text-xs border " + (className || "")}>{children}</span>
);

const Section = ({ title, children, right }) => (
  <div className="bg-white shadow rounded-2xl p-4 mb-6">
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {right}
    </div>
    {children}
  </div>
);

const Button = ({ children, onClick, variant = "default", className }) => {
  const base = "px-3 py-2 rounded-xl text-sm font-medium border transition hover:opacity-90 ";
  const styles = {
    default: "bg-slate-900 text-white border-slate-900",
    outline: "bg-white text-slate-900 border-slate-900",
    ghost: "bg-transparent border-transparent text-slate-700 hover:bg-slate-100",
    danger: "bg-red-600 text-white border-red-600"
  };
  return <button onClick={onClick} className={base + styles[variant] + (className ? " " + className : "")}>{children}</button>;
};

export default function App() {
  const [teachers, setTeachers] = useState(() => load("teachers", seedTeachers));
  const [students, setStudents] = useState(() => load("students", seedStudents));
  const [schedule, setSchedule] = useState(() => load("schedule", []));
  const [fixed, setFixed] = useState(() => load("fixed", seedFixed));
  const [tab, setTab] = useState("schedule");
  const [filters, setFilters] = useState({ teacherId: "", studentId: "", day: "", period: "" });

  useEffect(() => { save("teachers", teachers); }, [teachers]);
  useEffect(() => { save("students", students); }, [students]);
  useEffect(() => { save("schedule", schedule); }, [schedule]);
  useEffect(() => { save("fixed", fixed); }, [fixed]);

  const teacherById = useMemo(() => Object.fromEntries(teachers.map(t => [t.id, t])), [teachers]);
  const teacherByName = useMemo(() => Object.fromEntries(teachers.map(t => [t.name, t])), [teachers]);

  function hasTeacherAvailability(teacherId, day, period) {
    const t = teacherById[teacherId];
    if (!t) return true;
    const set = t.availability?.[day];
    if (!set) return false;
    return set.has(Number(period));
  }

  function collisionsForItem(item, list = schedule) {
    const msgs = [];
    const sameSlot = list.filter(x => x.day === item.day && x.period === item.period && x.id !== item.id);
    if (item.teacherId && sameSlot.some(x => x.teacherId === item.teacherId)) msgs.push("התנגשות מורה: אותה שעה/יום");
    const sids = item.studentIds || [];
    if (sids.length && sameSlot.some(x => x.studentIds?.some(s => sids.includes(s)))) msgs.push("התנגשות תלמיד: אותה שעה/יום");
    if (item.teacherId && !hasTeacherAvailability(item.teacherId, item.day, item.period)) msgs.push("אין זמינות למורה בשעה זו");
    return msgs;
  }

  function addOrUpdate(item) {
    const base = item.id ? schedule.map(x => (x.id === item.id ? item : x)) : [...schedule, { ...item, id: uid() }];
    const msgs = collisionsForItem(item, base);
    setSchedule(base);
    if (msgs.length) alert("אזהרה:\n" + msgs.join("\n"));
  }

  function removeItem(id) { setSchedule(s => s.filter(x => x.id !== id)); }

  const teacherLoads = useMemo(() => {
    const map = new Map();
    for (const it of schedule) {
      if (!it.teacherId) continue;
      map.set(it.teacherId, (map.get(it.teacherId) || 0) + (Number(it.duration) || 1));
    }
    return map;
  }, [schedule]);

  const [tForm, setTForm] = useState({ name: "", subjects: "" });
  function addTeacher() {
    if (!tForm.name.trim()) return;
    setTeachers(ts => [...ts, { id: uid(), name: tForm.name.trim(), subjects: tForm.subjects.split(",").map(s => s.trim()).filter(Boolean), availability: emptyAvail() }]);
    setTForm({ name: "", subjects: "" });
  }

  const [sForm, setSForm] = useState({ name: "", klass: "", subjects: "", meetingType: "פרטני", duration: 1 });
  function addStudent() {
    if (!sForm.name.trim()) return;
    setStudents(st => [...st, { id: uid(), name: sForm.name.trim(), klass: sForm.klass, subjects: sForm.subjects.split(",").map(s => s.trim()).filter(Boolean), meetingType: sForm.meetingType, duration: Number(sForm.duration) || 1 }]);
    setSForm({ name: "", klass: "", subjects: "", meetingType: "פרטני", duration: 1 });
  }

  const [edit, setEdit] = useState(null);
  function openNew(day, period) { setEdit({ id: "", day, period, subject: "", type: "פרטני", duration: 1, teacherId: "", studentIds: [] }); }
  function openEdit(item) { setEdit({ ...item }); }

  function toggleTeacherAvail(tid, day, p) {
    setTeachers(ts => ts.map(t => {
      if (t.id !== tid) return t;
      const cloned = { ...t, availability: { ...t.availability, [day]: new Set([...t.availability[day]]) } };
      const set = cloned.availability[day];
      if (set.has(p)) set.delete(p); else set.add(p);
      return cloned;
    }));
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify({ teachers, students, schedule, fixed }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `scheduler-${new Date().toISOString().slice(0,10)}.json`; a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(e) {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.teachers) setTeachers(data.teachers);
        if (data.students) setStudents(data.students);
        if (data.schedule) setSchedule(data.schedule);
        if (data.fixed) setFixed(data.fixed);
      } catch (err) { alert("קובץ לא תקין"); }
    }; reader.readAsText(file);
  }

  const scheduleView = useMemo(() => schedule.filter(it => (
    (!filters.teacherId || it.teacherId === filters.teacherId) &&
    (!filters.studentId || it.studentIds?.includes(filters.studentId)) &&
    (!filters.day || it.day === filters.day) &&
    (!filters.period || String(it.period) === String(filters.period))
  )), [schedule, filters]);

  return (
    <div className="min-h-screen" style={{ background: "#f1f5f9", color: "#0f172a" }}>
      <div className="max-w-7xl" style={{ margin: "0 auto", padding: "1rem" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800 }}>מערכת שעות – ניהול מענים</h1>
          <div style={{ display: "flex", gap: ".5rem" }}>
            <Button onClick={exportJSON}>ייצוא JSON</Button>
            <label style={{ cursor: "pointer" }}>
              <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>ייבוא</span>
              <Button variant="outline">ייבוא</Button>
              <input type="file" accept="application/json" style={{ display: "none" }} onChange={importJSON} />
            </label>
            <Button variant="ghost" onClick={() => window.print()}>הדפס</Button>
          </div>
        </header>

        <nav style={{ display: "flex", gap: ".5rem", marginBottom: "1rem" }}>
          {[
            { k: "schedule", t: "מערכת" },
            { k: "teachers", t: "מורים" },
            { k: "students", t: "תלמידים" },
            { k: "fixed", t: "מפגשים קבועים" }
          ].map(x => (
            <Button key={x.k} variant={x.k === tab ? "default" : "outline"} onClick={() => setTab(x.k)}>{x.t}</Button>
          ))}
        </nav>

        {tab === "teachers" && (
          <>
            <Section title="הוספת מורה">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: "0.75rem", alignItems: "end" }}>
                <div style={{ gridColumn: "span 2 / span 2" }}>
                  <label className="block" style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>שם מורה</label>
                  <input value={tForm.name} onChange={e => setTForm({ ...tForm, name: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} />
                </div>
                <div style={{ gridColumn: "span 2 / span 2" }}>
                  <label className="block" style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>מקצועות (פסיקים)</label>
                  <input value={tForm.subjects} onChange={e => setTForm({ ...tForm, subjects: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} />
                </div>
                <Button onClick={addTeacher}>הוסף</Button>
              </div>
            </Section>

            <Section title="רשימת מורים">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: "1rem" }}>
                {teachers.map(t => (
                  <div key={t.id} style={{ border: "1px solid #e2e8f0", borderRadius: 16, padding: "0.75rem", background: "#fff" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{t.name}</div>
                        <div style={{ fontSize: ".875rem", color: "#475569" }}>מקצועות: {t.subjects?.join(", ")}</div>
                        <div style={{ fontSize: ".875rem", marginTop: 4 }}>
                          ש&quot;ש: <Pill>{(new Map(teacherLoads)).get(t.id) || 0}</Pill>
                          {t.weeklyMin ? <Pill className="ml-2">מינ׳ {t.weeklyMin}</Pill> : null}
                          {t.weeklyMax ? <Pill className="ml-1">מקס׳ {t.weeklyMax}</Pill> : null}
                        </div>
                      </div>
                      <Button variant="danger" onClick={() => setTeachers(ts => ts.filter(x => x.id !== t.id))}>מחק</Button>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <div style={{ fontSize: ".875rem", fontWeight: 600, marginBottom: 4 }}>זמינות</div>
                      <AvailGrid teacher={t} onToggle={toggleTeacherAvail} />
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          </>
        )}

        {tab === "students" && (
          <>
            <Section title="הוספת תלמיד">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0,1fr))", gap: "0.75rem", alignItems: "end" }}>
                <div style={{ gridColumn: "span 2 / span 2" }}>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>שם</label>
                  <input value={sForm.name} onChange={e => setSForm({ ...sForm, name: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} />
                </div>
                <div>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>כיתה</label>
                  <input value={sForm.klass} onChange={e => setSForm({ ...sForm, klass: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} />
                </div>
                <div style={{ gridColumn: "span 2 / span 2" }}>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>מקצועות (פסיקים)</label>
                  <input value={sForm.subjects} onChange={e => setSForm({ ...sForm, subjects: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} />
                </div>
                <div>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>סוג</label>
                  <select value={sForm.meetingType} onChange={e => setSForm({ ...sForm, meetingType: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }}>
                    <option>פרטני</option>
                    <option>זוג</option>
                    <option>קבוצה</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>משך</label>
                  <select value={sForm.duration} onChange={e => setSForm({ ...sForm, duration: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }}>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>
                <Button onClick={addStudent}>הוסף</Button>
              </div>
            </Section>

            <Section title="רשימת תלמידים">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: "1rem" }}>
                {students.map(s => (
                  <div key={s.id} style={{ border: "1px solid #e2e8f0", borderRadius: 16, padding: "0.75rem", background: "#fff" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{s.name} <span style={{ color: "#64748b" }}>({s.klass})</span></div>
                        <div style={{ fontSize: ".875rem", color: "#475569" }}>מקצועות: {s.subjects?.join(", ")}</div>
                        <div style={{ fontSize: ".875rem", color: "#475569" }}>סוג: {s.meetingType} · משך: {s.duration}</div>
                      </div>
                      <Button variant="danger" onClick={() => setStudents(st => st.filter(x => x.id !== s.id))}>מחק</Button>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          </>
        )}

        {tab === "fixed" && (
          <Section title="מפגשים קבועים (מידע/עזר – לא ננעל)">
            <p style={{ fontSize: ".875rem", color: "#475569", marginBottom: 12 }}>רשימה זו נועדה להזכיר מפגשים שסיכמנו מראש (למשל נועה). ניתן לשכפל אותם למערכת בלחיצה.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: "0.75rem" }}>
              {fixed.map(f => (
                <div key={f.id} style={{ border: "1px solid #e2e8f0", borderRadius: 16, padding: "0.75rem", background: "#fff" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{f.teacherName} · {f.subject} · יום {f.day} שעה {f.period}</div>
                      <div style={{ fontSize: ".875rem" }}>{f.type} · משך {f.duration} · תלמידים: {f.studentNames?.join(", ")}</div>
                    </div>
                    <Button variant="outline" onClick={() => {
                      const t = teacherByName[f.teacherName];
                      const item = { id: "", day: f.day, period: f.period, subject: f.subject, type: f.type, duration: f.duration, teacherId: t?.id || "", studentIds: [] };
                      addOrUpdate(item);
                    }}>הוסף למערכת</Button>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {tab === "schedule" && (
          <>
            <Section title="מסננים">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: "0.75rem" }}>
                <div>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>מורה</label>
                  <select style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} value={filters.teacherId} onChange={e => setFilters({ ...filters, teacherId: e.target.value })}>
                    <option value="">הכל</option>
                    {teachers.map(t => (<option key={t.id} value={t.id}>{t.name}</option>))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>תלמיד</label>
                  <select style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} value={filters.studentId} onChange={e => setFilters({ ...filters, studentId: e.target.value })}>
                    <option value="">הכל</option>
                    {students.map(s => (<option key={s.id} value={s.id}>{s.name}</option>))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>יום</label>
                  <select style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} value={filters.day} onChange={e => setFilters({ ...filters, day: e.target.value })}>
                    <option value="">הכל</option>
                    {DAYS.map(d => (<option key={d}>{d}</option>))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: ".875rem", marginBottom: ".25rem" }}>שעה</label>
                  <select style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} value={filters.period} onChange={e => setFilters({ ...filters, period: e.target.value })}>
                    <option value="">הכל</option>
                    {PERIODS.map(p => (<option key={p} value={p}>{p}</option>))}
                  </select>
                </div>
                <div style={{ display: "flex", alignItems: "end" }}>
                  <Button variant="outline" onClick={() => setFilters({ teacherId: "", studentId: "", day: "", period: "" })}>נקה</Button>
                </div>
              </div>
            </Section>

            <Section title="מערכת (לחץ על משבצת כדי להוסיף)">
              <ScheduleGrid
                allItems={schedule}
                onNew={(d, p) => openNew(d, p)}
                onEdit={(it) => setEdit(it)}
                teacherById={teacherById}
              />
            </Section>
          </>
        )}

        {edit && (
          <EditDialog
            item={edit}
            teachers={teachers}
            students={students}
            onClose={() => setEdit(null)}
            onSave={(it) => { addOrUpdate(it); setEdit(null); }}
            onDelete={edit.id ? () => { removeItem(edit.id); setEdit(null); } : null}
            check={collisionsForItem}
            hasAvail={hasTeacherAvailability}
          />
        )}
      </div>
    </div>
  );
}

function AvailGrid({ teacher, onToggle }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="min-w-full" style={{ fontSize: 14 }}>
        <thead>
          <tr>
            <th className="p-2" style={{ textAlign: "left" }}>יום</th>
            {PERIODS.map(p => <th key={p} className="p-2" style={{ textAlign: "center" }}>{p}</th>)}
          </tr>
        </thead>
        <tbody>
          {DAYS.map(d => (
            <tr key={d}>
              <td className="p-2" style={{ fontWeight: 600 }}>{d}</td>
              {PERIODS.map(p => {
                const on = teacher.availability?.[d]?.has(p);
                return (
                  <td key={p} className="p-1">
                    <button
                      onClick={() => onToggle(teacher.id, d, p)}
                      style={{ background: on ? "#10b981" : "#e2e8f0", color: on ? "#fff" : "#334155", width: 32, height: 32, borderRadius: 8, display: "grid", placeItems: "center", margin: "0 auto" }}
                    >
                      {on ? "✓" : ""}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScheduleGrid({ allItems, onNew, onEdit, teacherById }) {
  const map = new Map();
  for (const it of allItems) map.set(`${it.day}-${it.period}`, it);

  return (
    <div style={{ overflowX: "auto" }}>
      <table className="min-w-full" style={{ fontSize: 14 }}>
        <thead>
          <tr>
            <th className="p-2" style={{ textAlign: "left" }}>יום/שעה</th>
            {PERIODS.map(p => <th key={p} className="p-2" style={{ textAlign: "center" }}>{p}</th>)}
          </tr>
        </thead>
        <tbody>
          {DAYS.map(d => (
            <tr key={d}>
              <td className="p-2" style={{ fontWeight: 600 }}>{d}</td>
              {PERIODS.map(p => {
                const key = `${d}-${p}`;
                const it = map.get(key);
                const text = it ? (
                  <div>
                    <div style={{ fontWeight: 600 }}>{it.subject || ""} · {teacherById[it.teacherId]?.name || ""}</div>
                    <div style={{ fontSize: 12, color: "#475569" }}>{it.type} · {it.duration} ש׳ · {it.studentIds?.length ? `${it.studentIds.length} תלמידים` : ""}</div>
                  </div>
                ) : <span style={{ color: "#94a3b8" }}>—</span>;
                return (
                  <td key={p} className="p-2" style={{ verticalAlign: "top" }}>
                    <div
                      style={{ background: it ? "#fef3c7" : "#f1f5f9", borderRadius: 12, padding: 8, minHeight: 72, cursor: "pointer", outline: "2px solid transparent" }}
                      onClick={() => (it ? onEdit(it) : onNew(d, p))}
                    >
                      {text}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EditDialog({ item, teachers, students, onSave, onClose, onDelete, check, hasAvail }) {
  const [it, setIt] = useState(item);
  useEffect(() => setIt(item), [item]);
  const msgs = check(it);

  function toggleStudent(id) {
    setIt(cur => ({ ...cur, studentIds: cur.studentIds?.includes(id) ? cur.studentIds.filter(x => x !== id) : [...(cur.studentIds || []), id] }));
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", display: "grid", placeItems: "center", zIndex: 50 }}>
      <div style={{ background: "#fff", maxWidth: 720, width: "100%", borderRadius: 16, padding: 16, boxShadow: "0 10px 30px rgba(0,0,0,.2)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700 }}>שיבוץ – יום {it.day} שעה {it.period}</h3>
          <Button variant="ghost" onClick={onClose}>סגור</Button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: "0.75rem" }}>
          <div>
            <label style={{ fontSize: ".875rem", marginBottom: ".25rem", display: "block" }}>מורה</label>
            <select value={it.teacherId} onChange={e => setIt({ ...it, teacherId: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }}>
              <option value="">בחר/י</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {it.teacherId && !hasAvail(it.teacherId, it.day, it.period) && (
              <div style={{ fontSize: 12, color: "#dc2626", marginTop: 4 }}>אין זמינות למורה בשעה זו</div>
            )}
          </div>
          <div>
            <label style={{ fontSize: ".875rem", marginBottom: ".25rem", display: "block" }}>מקצוע</label>
            <input value={it.subject || ""} onChange={e => setIt({ ...it, subject: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }} />
          </div>
          <div>
            <label style={{ fontSize: ".875rem", marginBottom: ".25rem", display: "block" }}>סוג</label>
            <select value={it.type} onChange={e => setIt({ ...it, type: e.target.value })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5рем .75rem" }}>
              <option>פרטני</option>
              <option>זוג</option>
              <option>קבוצה</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: ".875rem", marginBottom: ".25rem", display: "block" }}>משך</label>
            <select value={it.duration} onChange={e => setIt({ ...it, duration: Number(e.target.value) })} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 12, padding: ".5rem .75rem" }}>
              <option value={1}>1</option>
              <option value={2}>2</option>
            </select>
          </div>
          <div style={{ gridColumn: "span 2 / span 2" }}>
            <label style={{ fontSize: ".875rem", marginBottom: ".25rem", display: "block" }}>תלמידים</label>
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 12, padding: 8, maxHeight: 160, overflow: "auto" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 8 }}>
                {students.map(s => (
                  <label key={s.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input type="checkbox" checked={it.studentIds?.includes(s.id) || false} onChange={() => toggleStudent(s.id)} />
                    <span>{s.name} <span style={{ color: "#64748b", fontSize: 12 }}>({s.klass})</span></span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {msgs.length > 0 && (
          <div style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", borderRadius: 12, padding: 8, fontSize: 14, marginTop: 12 }}>
            <div style={{ fontWeight: 600 }}>אזהרות</div>
            <ul style={{ paddingInlineStart: 20 }}>
              {msgs.map((m, i) => (<li key={i}>{m}</li>))}
            </ul>
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
          <div style={{ fontSize: 12, color: "#64748b" }}>id: {it.id || "(חדש)"} </div>
          <div style={{ display: "flex", gap: 8 }}>
            {onDelete && <Button variant="danger" onClick={onDelete}>מחק</Button>}
            <Button variant="outline" onClick={onClose}>ביטול</Button>
            <Button onClick={() => onSave(it)}>שמור</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
