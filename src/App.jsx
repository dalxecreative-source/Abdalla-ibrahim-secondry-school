import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  School, GraduationCap, Users, Wallet, CalendarCheck, BookOpen,
  LayoutDashboard, LogOut, Menu, X, ShieldCheck, Activity, ChevronDown,
  ClipboardList
} from "lucide-react";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key) : null;

const roleNames = {
  admin: "Maamulaha", teacher: "Macallin", student: "Arday",
  finance: "Xafiiska Maaliyadda", student_affairs: "Xafiiska Arrimaha Ardayda"
};

const menus = {
  admin: [["overview","Guudmar",LayoutDashboard],["students","Ardayda",GraduationCap],["teachers","Macallimiinta",Users],["attendance","Attendance",CalendarCheck],["finance","Maaliyadda",Wallet],["exams","Imtixaannada",BookOpen],["reports","Warbixinnada",Activity]],
  teacher: [["overview","Guudmar",LayoutDashboard],["classes","Fasalladayda",GraduationCap],["marks","Dhibcaha imtixaanka",BookOpen]],
  student: [["overview","Guudmar",LayoutDashboard],["results","Natiijooyinkayga",BookOpen],["fees","Lacagahayga",Wallet],["attendance","Attendance-kayga",CalendarCheck]],
  finance: [["overview","Guudmar",LayoutDashboard],["payments","Lacag-bixinta",Wallet],["free","Ardayda Free-ka ah",Users],["reports","Warbixinnada",Activity]],
  student_affairs: [["overview","Guudmar",LayoutDashboard],["attendance","Attendance",CalendarCheck],["students","Ardayda",GraduationCap],["reports","Warbixinnada",Activity]]
};

function Brand() {
  return <div className="brand"><div className="brand-mark"><School size={22}/></div><div><b>ABDALLA IBRAHIM</b><span>SECONDARY SCHOOL</span></div></div>;
}

function Login({ onLogin }) {
  const [id,setId] = useState("");
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!db) { setError("Supabase lama xiriirin. Ku dar Project URL iyo Publishable Key gudaha Environment Variables."); return; }
    if (!id.trim() || !password) { setError("Geli ID-ga iyo password-ka."); return; }
    setBusy(true);
    const email = id.trim().toLowerCase() + "@abdalla.school";
    const { data, error: authError } = await db.auth.signInWithPassword({ email, password });
    if (authError) { setError("ID ama password waa khalad. La xiriir maamulka dugsiga."); setBusy(false); return; }
    const { data: profile, error: profileError } = await db.from("profiles")
      .select("id,login_id,full_name,role,active").eq("id",data.user.id).single();
    if (profileError || !profile || !profile.active) {
      await db.auth.signOut();
      setError("Akoonka lama helin ama waa la xiray.");
      setBusy(false);
      return;
    }
    onLogin({user:data.user,profile});
    setBusy(false);
  }

  return <main className="login-page">
    <section className="login-card">
      <div className="login-top"><Brand/><div className="seal"><GraduationCap size={29}/></div></div>
      <div className="welcome"><small>SCHOOL MANAGEMENT SYSTEM</small><h1>Ku soo dhowow</h1><p>Geli akoonkaaga si aad u isticmaasho adeegyada dugsiga.</p></div>
      <form onSubmit={submit}>
        <label htmlFor="login-id">User ID</label>
        <input id="login-id" autoComplete="username" placeholder="Geli ID-ga laguu sameeyay" value={id} onChange={e=>setId(e.target.value)}/>
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" placeholder="Geli password-kaaga" value={password} onChange={e=>setPassword(e.target.value)}/>
        {error && <div className="error">{error}</div>}
        <button className="primary" disabled={busy}>{busy?"Waa la hubinayaa...":"Soo gal"} <span>→</span></button>
      </form>
      <footer><ShieldCheck size={15}/> Gelitaan ammaan ah oo loogu talagalay isticmaalayaasha dugsiga</footer>
    </section>
    <div className="copyright">© {new Date().getFullYear()} Abdalla Ibrahim Secondary School</div>
  </main>;
}

function Stat({icon:Icon,label,value,note}) {
  return <div className="stat"><div className="stat-icon"><Icon size={20}/></div><div><span>{label}</span><b>{value}</b><small>{note}</small></div></div>;
}

function StudentsManager({ role }) {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [activeYear, setActiveYear] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);

  const emptyForm = {
    student_no: "",
    full_name: "",
    guardian_name: "",
    guardian_phone: "",
    class_id: ""
  };

  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setLoading(true);
    setError("");

    const [studentRes, classRes, yearRes, enrollmentRes] = await Promise.all([
      db.from("students")
        .select("id,student_no,full_name,guardian_name,guardian_phone,active,created_at")
        .order("full_name"),
      db.from("classes").select("id,name").order("name"),
      db.from("academic_years").select("id,year_name")
        .eq("status", "active").maybeSingle(),
      db.from("enrollments")
        .select("id,student_id,class_id,academic_year_id,status")
    ]);

    if (studentRes.error || classRes.error || yearRes.error || enrollmentRes.error) {
      setError(
        studentRes.error?.message ||
        classRes.error?.message ||
        yearRes.error?.message ||
        enrollmentRes.error?.message
      );
      setLoading(false);
      return;
    }

    const classList = classRes.data || [];
    const year = yearRes.data || null;
    const enrollments = enrollmentRes.data || [];
    const classMap = Object.fromEntries(classList.map(c => [c.id, c.name]));
    const currentEnrollments = {};

    if (year) {
      enrollments.filter(e => e.academic_year_id === year.id).forEach(e => {
        currentEnrollments[e.student_id] = e;
      });
    }

    setClasses(classList);
    setActiveYear(year);
    setStudents((studentRes.data || []).map(s => ({
      ...s,
      enrollment: currentEnrollments[s.id] || null,
      class_name: classMap[currentEnrollments[s.id]?.class_id] || "—"
    })));
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  function startEdit(student) {
    setEditing(student);
    setForm({
      student_no: student.student_no || "",
      full_name: student.full_name || "",
      guardian_name: student.guardian_name || "",
      guardian_phone: student.guardian_phone || "",
      class_id: student.enrollment?.class_id || ""
    });
    setMessage("");
    setError("");
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  }

  async function saveStudent(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!activeYear) {
      setError("Sannad-dugsiyeed active ah lama helin.");
      return;
    }
    if (!form.student_no.trim() || !form.full_name.trim() || !form.class_id) {
      setError("Geli Student ID, magaca ardayga iyo fasalka.");
      return;
    }

    setSaving(true);
    const studentData = {
      student_no: form.student_no.trim(),
      full_name: form.full_name.trim(),
      guardian_name: form.guardian_name.trim() || null,
      guardian_phone: form.guardian_phone.trim() || null
    };

    if (editing) {
      const { error: updateError } = await db.from("students")
        .update(studentData).eq("id", editing.id);

      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }

      if (editing.enrollment) {
        if (editing.enrollment.class_id !== form.class_id) {
          if (role !== "admin") {
            setError("Maamulka oo keliya ayaa beddeli kara fasalka ardayga.");
            setSaving(false);
            return;
          }
          const { error: classError } = await db.from("enrollments")
            .update({ class_id: form.class_id }).eq("id", editing.enrollment.id);
          if (classError) {
            setError(classError.message);
            setSaving(false);
            return;
          }
        }
      } else {
        const { error: enrollmentError } = await db.from("enrollments").insert({
          student_id: editing.id,
          academic_year_id: activeYear.id,
          class_id: form.class_id,
          status: "active"
        });
        if (enrollmentError) {
          setError(enrollmentError.message);
          setSaving(false);
          return;
        }
      }
      setMessage("Xogta ardayga waa la cusboonaysiiyay.");
    } else {
      const { data: newStudent, error: insertError } = await db.from("students")
        .insert(studentData).select("id").single();

      if (insertError) {
        setError(insertError.message);
        setSaving(false);
        return;
      }

      const { error: enrollmentError } = await db.from("enrollments").insert({
        student_id: newStudent.id,
        academic_year_id: activeYear.id,
        class_id: form.class_id,
        status: "active"
      });

      if (enrollmentError) {
        await db.from("students").delete().eq("id", newStudent.id);
        setError("Ardayga lama xiri karin fasalka: " + enrollmentError.message);
        setSaving(false);
        return;
      }
      setMessage("Ardayga si guul leh ayaa loo diiwaangeliyay.");
    }

    setEditing(null);
    setForm(emptyForm);
    await loadData();
    setSaving(false);
  }

  async function toggleActive(student) {
    const action = student.active ? "joojiyo" : "dib u hawlgeliyo";
    if (!window.confirm(`Ma hubtaa inaad rabto inaad ${action} ardaygan?`)) return;

    setError("");
    setMessage("");
    const { error: updateError } = await db.from("students")
      .update({ active: !student.active }).eq("id", student.id);

    if (updateError) setError(updateError.message);
    else {
      setMessage(student.active ? "Ardayga waa la joojiyay." : "Ardayga dib ayaa loo hawlgeliyay.");
      await loadData();
    }
  }

  const filtered = students.filter(s => {
    const q = search.toLowerCase();
    return (s.full_name || "").toLowerCase().includes(q) ||
      (s.student_no || "").toLowerCase().includes(q) ||
      (s.class_name || "").toLowerCase().includes(q);
  });

  const fieldStyle = {
    width: "100%", padding: "11px", border: "1px solid #d9e0e8",
    borderRadius: "8px", marginTop: "6px", boxSizing: "border-box",
    background: "white", color: "#172033"
  };

  return <div style={{ display: "grid", gap: "18px" }}>
    <section className="panel">
      <h3>{editing ? "Wax ka beddel ardayga" : "Diiwaangeli arday cusub"}</h3>
      <p>Sannad-dugsiyeedka: <b>{activeYear?.year_name || "Lama helin"}</b></p>
      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
      {message && <div style={{ padding: 12, borderRadius: 8, background: "#e8f7ed", color: "#176b37", marginBottom: 12 }}>{message}</div>}

      <form onSubmit={saveStudent}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14 }}>
          <label>Student ID *
            <input style={fieldStyle} value={form.student_no}
              onChange={e => setForm({ ...form, student_no: e.target.value })}
              placeholder="Tusaale: AB001" required />
          </label>
          <label>Magaca ardayga *
            <input style={fieldStyle} value={form.full_name}
              onChange={e => setForm({ ...form, full_name: e.target.value })}
              placeholder="Magaca oo buuxa" required />
          </label>
          <label>Magaca waalidka
            <input style={fieldStyle} value={form.guardian_name}
              onChange={e => setForm({ ...form, guardian_name: e.target.value })}
              placeholder="Magaca waalidka" />
          </label>
          <label>Telefoonka waalidka
            <input style={fieldStyle} value={form.guardian_phone}
              onChange={e => setForm({ ...form, guardian_phone: e.target.value })}
              placeholder="61xxxxxxx" />
          </label>
          <label>Fasalka *
            <select style={fieldStyle} value={form.class_id}
              onChange={e => setForm({ ...form, class_id: e.target.value })}
              required disabled={!!editing?.enrollment && role !== "admin"}>
              <option value="">Dooro fasalka</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <button className="primary" disabled={saving || !activeYear}>
            {saving ? "Waa la kaydinayaa..." : editing ? "Kaydi isbeddelka" : "Diiwaangeli ardayga"}
          </button>
          {editing && <button type="button" onClick={resetForm}>Jooji</button>}
        </div>
      </form>
    </section>

    <section className="panel">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div><h3>Diiwaanka ardayda</h3><p>Wadarta ardayda: <b>{students.length}</b></p></div>
        <input style={{ ...fieldStyle, maxWidth: 300, marginTop: 0 }}
          placeholder="Raadi magac, ID ama fasal..."
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? <p>Ardayda waa la soo gelinayaa...</p> : (
        <div style={{ overflowX: "auto", marginTop: 14 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
            <thead><tr>
              {["Student ID", "Magaca", "Fasalka", "Waalidka", "Xaaladda", "Hawlgal"].map(x =>
                <th key={x} style={{ textAlign: "left", padding: 11, borderBottom: "1px solid #ddd" }}>{x}</th>
              )}
            </tr></thead>
            <tbody>
              {filtered.map(s => <tr key={s.id}>
                <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{s.student_no}</td>
                <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{s.full_name}</td>
                <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{s.class_name}</td>
                <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{s.guardian_name || "—"}</td>
                <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>
                  <span style={{ color: s.active ? "green" : "red" }}>{s.active ? "Firfircoon" : "La joojiyay"}</span>
                </td>
                <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" onClick={() => startEdit(s)}>Wax ka beddel</button>
                    <button type="button" onClick={() => toggleActive(s)}>{s.active ? "Jooji" : "Dib u hawlgeli"}</button>
                  </div>
                </td>
              </tr>)}
              {filtered.length === 0 && <tr><td colSpan="6" style={{ padding: 18, textAlign: "center" }}>Arday lama helin.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  </div>;
}

function Dashboard({session,logout}) {
  const {profile} = session;
  const role = profile.role;
  const [active,setActive] = useState("overview");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [stats,setStats] = useState({students:"—",teachers:"—",present:"—"});
  const nav = menus[role] || menus.student;
  const selected = nav.find(x=>x[0]===active) || nav[0];
  const title = active==="overview" ? "Guudmarka" : selected[1];

  useEffect(()=>{
    let alive=true;
    async function load(){
      if(!db || !["admin","student_affairs"].includes(role)) return;
      const [s,t,a] = await Promise.all([
        db.from("students").select("id",{count:"exact",head:true}).eq("active",true),
        db.from("profiles").select("id",{count:"exact",head:true}).eq("role","teacher").eq("active",true),
        db.from("attendance").select("id",{count:"exact",head:true}).eq("attendance_date",new Date().toISOString().slice(0,10)).eq("status","present")
      ]);
      if(alive) setStats({students:s.count??"—",teachers:t.count??"—",present:a.count??"—"});
    }
    load();
    return ()=>{alive=false};
  },[role]);

  return <div className="shell">
    {mobileOpen && <button className="scrim" aria-label="Close menu" onClick={()=>setMobileOpen(false)}/>}
    <aside className={mobileOpen?"sidebar open":"sidebar"}>
      <div className="side-head"><Brand/><button className="icon close" onClick={()=>setMobileOpen(false)}><X/></button></div>
      <div className="school-chip"><i/> School Portal <ChevronDown size={14}/></div>
      <small className="nav-caption">MENU-GA</small>
      <nav>{nav.map(([id,label,Icon])=><button key={id} className={active===id?"nav-link active":"nav-link"} onClick={()=>{setActive(id);setMobileOpen(false)}}><Icon size={18}/>{label}</button>)}</nav>
      <div className="side-bottom"><ShieldCheck size={20}/><b>Caawimaad ma u baahan tahay?</b><span>La xiriir maamulka dugsiga.</span><small>ABIS • School System v1.0</small></div>
    </aside>
    <section className="main">
      <header>
        <div className="head-left"><button className="icon menu" onClick={()=>setMobileOpen(true)}><Menu/></button><span>School Portal <i>/</i> {title}</span></div>
        <div className="head-user"><div className="avatar">{(profile.full_name||"U").slice(0,1).toUpperCase()}</div><div><b>{profile.full_name}</b><small>{roleNames[role]||role}</small></div><button className="icon" onClick={logout} title="Ka bax"><LogOut size={18}/></button></div>
      </header>
      <main className="content">
        <div className="page-title"><div><small>ABDALLA IBRAHIM SECONDARY SCHOOL</small><h1>{active==="overview"?"Assalaamu Calaykum, "+profile.full_name:title}</h1><p>{active==="overview"?"La soco hawlaha iyo xogta dugsiga.":"Qaybta "+title+" ee nidaamka dugsiga."}</p></div><div className="date"><CalendarCheck size={16}/>{new Intl.DateTimeFormat("en",{dateStyle:"medium"}).format(new Date())}</div></div>
        {active==="overview" ? <>
          <div className="banner"><div><small>KU SOO DHAWOW SCHOOL PORTAL</small><h2>{roleNames[role]} Dashboard</h2><p>Waxaad hadda ku jirtaa akoonkaaga dugsiga. Adeegso menu-ga si aad u maamusho shaqadaada.</p></div><School size={76}/></div>
          {["admin","student_affairs"].includes(role) && <div className="stats">
            <Stat icon={GraduationCap} label="Ardayda firfircoon" value={stats.students} note="Diiwaanka ardayda"/>
            <Stat icon={Users} label="Macallimiinta" value={stats.teachers} note="Akoonnada macallimiinta"/>
            <Stat icon={CalendarCheck} label="Jooga maanta" value={stats.present} note="Attendance maanta"/>
            <Stat icon={BookOpen} label="Fasallada" value="4" note="F1 ilaa F4"/>
          </div>}
          {role==="student" && <div className="stats">
            <Stat icon={BookOpen} label="Natiijooyinka" value="—" note="Imtixaannada la sii daayay"/>
            <Stat icon={Wallet} label="Lacagta lagugu leeyahay" value="—" note="Xisaabtaada"/>
            <Stat icon={CalendarCheck} label="Maalmaha maqnaanshaha" value="—" note="Attendance-kaaga"/>
          </div>}
          {role==="finance" && <div className="stats">
            <Stat icon={Wallet} label="Lacagaha la ururiyey" value="—" note="Warbixinta lacag-bixinta"/>
            <Stat icon={Users} label="Ardayda Free-ka ah" value="—" note="Diiwaanka Free-ka"/>
          </div>}
          <div className="lower">
            <section className="panel"><h3>Qaybaha nidaamka</h3><p>Dooro qaybta aad rabto inaad isticmaasho.</p><div className="quick">
              {nav.filter(x=>x[0]!=="overview").map(([id,label,Icon])=><button key={id} onClick={()=>setActive(id)}><Icon size={18}/>{label}<b>→</b></button>)}
            </div></section>
            <section className="panel"><h3>Macluumaadka dugsiga</h3><p>Qaab-dhismeedka waxbarashada</p><div className="info"><span>Fasallada</span><b>F1, F2, F3, F4</b></div><div className="info"><span>Maaddooyinka</span><b>11 maaddo</b></div><div className="info"><span>Sanad-dugsiyeedka</span><b>2026 / 2027</b></div></section>
          </div>
        </> : active==="students" && ["admin","student_affairs"].includes(role) ? (
          <StudentsManager role={role}/>
        ) : (
          <section className="panel placeholder"><div className="placeholder-icon"><ClipboardList size={30}/></div><small>QAYBTA NIDAAMKA</small><h2>{title}</h2><p>Qaybtan waxaa lagu xiri doonaa foomamka iyo hawlaha database-ka. Aasaaska Supabase ayaa ku jira mashruucan.</p><div className="tags">{["F1","F2","F3","F4","Islamic","Carabi","Somali","English"].map(x=><span key={x}>{x}</span>)}</div></section>
        )}
        <footer className="page-footer">© {new Date().getFullYear()} Abdalla Ibrahim Secondary School • School Management System</footer>
      </main>
    </section>
  </div>;
}

export default function App(){
  const [session,setSession]=useState(null);
  const [checking,setChecking]=useState(true);
  useEffect(()=>{
    if(!db){setChecking(false);return}
    db.auth.getSession().then(async({data})=>{
      if(data.session){
        const {data:p}=await db.from("profiles").select("id,login_id,full_name,role,active").eq("id",data.session.user.id).single();
        if(p?.active)setSession({user:data.session.user,profile:p});
      }
      setChecking(false);
    });
    const {data:{subscription}}=db.auth.onAuthStateChange(async(_event,s)=>{
      if(!s){setSession(null);return}
      const {data:p}=await db.from("profiles").select("id,login_id,full_name,role,active").eq("id",s.user.id).single();
      if(p?.active)setSession({user:s.user,profile:p});
    });
    return ()=>subscription.unsubscribe();
  },[]);
  async function logout(){if(db)await db.auth.signOut();setSession(null)}
  if(checking)return <div className="loading"><div/>School Portal ayaa furmaya...</div>;
  return session?<Dashboard session={session} logout={logout}/>:<Login onLogin={setSession}/>;
}
