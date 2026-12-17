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
        </> : <section className="panel placeholder"><div className="placeholder-icon"><ClipboardList size={30}/></div><small>QAYBTA NIDAAMKA</small><h2>{title}</h2><p>Qaybtan waxaa lagu xiri doonaa foomamka iyo hawlaha database-ka. Aasaaska Supabase ayaa ku jira mashruucan.</p><div className="tags">{["F1","F2","F3","F4","Islamic","Carabi","Somali","English"].map(x=><span key={x}>{x}</span>)}</div></section>}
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
