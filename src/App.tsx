"use client";

import { useEffect, useMemo, useState } from "react";

type Category = "health" | "german" | "career" | "social";
type Entry = { id: string; title: string; date: string; category: Category; points: number; kind: "plan" | "fixed"; done: boolean; note?: string };
type Reward = { id: string; title: string; icon: string; costs: Partial<Record<Category | "general", number>>; capType: "none" | "week" | "month"; cap: number; purchases: string[] };
type Reflection = { score: number; best: string; tomorrow: string };
type Data = { entries: Entry[]; rewards: Reward[]; reflections: Record<string, Reflection>; ratios: { general: number; savings: number; reward: number; free: number }; language: "de" | "en"; startDate: string };

const cats: Category[] = ["health", "german", "career", "social"];
const catMeta = {
  health: { de: "Gesundheit", en: "Health", icon: "♡", color: "#4f9a79" },
  german: { de: "Deutsch", en: "German", icon: "A", color: "#b3813f" },
  career: { de: "Karriere", en: "Career", icon: "↗", color: "#6477bb" },
  social: { de: "Alltag & Sozial", en: "Daily & Social", icon: "○", color: "#a56882" },
};
const uid = () => Math.random().toString(36).slice(2, 10);
const iso = (d = new Date()) => d.toISOString().slice(0, 10);
const addDays = (date: string, n: number) => { const d = new Date(date + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };

const initialData = (): Data => {
  const today = iso();
  return {
    startDate: addDays(today, -20), language: "de",
    ratios: { general: 30, savings: 40, reward: 20, free: 40 },
    entries: [
      { id: uid(), title: "Krafttraining", date: today, category: "health", points: 10, kind: "plan", done: false },
      { id: uid(), title: "3 Bewerbungen senden", date: today, category: "career", points: 9, kind: "plan", done: false },
      { id: uid(), title: "Deutsch Podcast", date: today, category: "german", points: 3, kind: "plan", done: true },
      { id: uid(), title: "Banktermin", date: today, category: "social", points: 0, kind: "fixed", done: false },
      { id: uid(), title: "Reha-Übungen", date: addDays(today, 1), category: "health", points: 5, kind: "plan", done: false },
      { id: uid(), title: "Lebenslauf aktualisiert", date: addDays(today, -1), category: "career", points: 12, kind: "plan", done: true },
      { id: uid(), title: "Spaziergang", date: addDays(today, -1), category: "health", points: 4, kind: "plan", done: true },
      { id: uid(), title: "30 Min. Lesen", date: addDays(today, -2), category: "german", points: 5, kind: "plan", done: true },
    ],
    rewards: [
      { id: uid(), title: "Filmabend", icon: "▻", costs: { health: 12, general: 5 }, capType: "week", cap: 2, purchases: [] },
      { id: uid(), title: "CK3-Woche", icon: "♜", costs: { career: 220, german: 120, health: 80 }, capType: "month", cap: 1, purchases: [] },
    ],
    reflections: {},
  };
};

const text = {
  de: { today:"Heute", calendar:"Kalender", add:"Neu", wallet:"Wallet", rewards:"Belohnungen", stats:"Statistik", settings:"Einstellungen", greeting:"Dein Tag, klar im Blick.", points:"Punkte heute", available:"Allgemeines Guthaben", fixed:"Feste Termine", plans:"Tagesplan", quick:"Schnelleingabe", categories:"Kategorien", complete:"Erledigen", move:"Verschieben", tomorrow:"Morgen", delete:"Löschen", newEntry:"Neuer Eintrag", plan:"Punkteplan", event:"Fester Termin", save:"Speichern", reflection:"Tagesreflexion", best:"Was war heute am besten?", important:"Die eine wichtige Sache morgen", lifetime:"Lifetime-Erfolg", earned:"Gesamt verdient", balance:"Guthaben", allocation:"Verteilung", createReward:"Eigene Belohnung", buy:"Einlösen", cap:"Limit", report:"ChatGPT-Bericht", copy:"Bericht kopieren", backup:"Backup herunterladen", restore:"Backup wiederherstellen", sync:"Sync-Text", export:"Text erzeugen", import:"Text einlesen", active:"Aktive Tage", completion:"Planerfüllung", average:"Ø pro Kalendertag", activeAverage:"Ø pro aktivem Tag", noItems:"Noch nichts geplant.", careerRule:"Karriere- und CV-Ziele werden niemals automatisch reduziert.", insufficient:"Nicht genug Guthaben oder Limit erreicht.", purchased:"Belohnung eingelöst.", saved:"Gespeichert.", notes:"Notizen" },
  en: { today:"Today", calendar:"Calendar", add:"Add", wallet:"Wallet", rewards:"Rewards", stats:"Statistics", settings:"Settings", greeting:"Your day, clearly in view.", points:"Points today", available:"General balance", fixed:"Fixed events", plans:"Daily plan", quick:"Quick entry", categories:"Categories", complete:"Complete", move:"Move", tomorrow:"Tomorrow", delete:"Delete", newEntry:"New entry", plan:"Point plan", event:"Fixed event", save:"Save", reflection:"Daily reflection", best:"What was best today?", important:"The one important thing tomorrow", lifetime:"Lifetime achievement", earned:"Total earned", balance:"Balance", allocation:"Allocation", createReward:"Create reward", buy:"Redeem", cap:"Cap", report:"ChatGPT report", copy:"Copy report", backup:"Download backup", restore:"Restore backup", sync:"Sync Text", export:"Create text", import:"Import text", active:"Active days", completion:"Plan completion", average:"Average per calendar day", activeAverage:"Average per active day", noItems:"Nothing planned yet.", careerRule:"Career and CV targets are never reduced automatically.", insufficient:"Insufficient balance or cap reached.", purchased:"Reward redeemed.", saved:"Saved.", notes:"Notes" },
};

function periodStart(type: "none" | "week" | "month") { const d = new Date(); if (type === "week") d.setDate(d.getDate() - ((d.getDay()+6)%7)); else if(type === "month") d.setDate(1); return iso(d); }

export default function Home() {
  const [data, setData] = useState<Data>(initialData);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("today");
  const [selectedDate, setSelectedDate] = useState(iso());
  const [modal, setModal] = useState<"entry" | "reward" | "sync" | null>(null);
  const [categoryView, setCategoryView] = useState<Category | null>(null);
  const [toast, setToast] = useState("");
  const [month, setMonth] = useState(() => iso().slice(0,7));
  const t = text[data.language];

  useEffect(() => { try { const saved = localStorage.getItem("kutyol-v2"); if(saved) setData(JSON.parse(saved)); } catch {} setReady(true); navigator.serviceWorker?.register("/sw.js").catch(()=>{}); }, []);
  useEffect(() => { if(ready) localStorage.setItem("kutyol-v2", JSON.stringify(data)); }, [data, ready]);
  const flash = (s:string) => { setToast(s); setTimeout(()=>setToast(""), 2200); };

  const earned = useMemo(() => Object.fromEntries(cats.map(c => [c, data.entries.filter(e=>e.done&&e.kind==="plan"&&e.points>0&&e.category===c).reduce((a,e)=>a+e.points,0)])) as Record<Category,number>, [data.entries]);
  const spent = (cat: Category | "general") => data.rewards.reduce((sum,r)=>sum+r.purchases.length*(r.costs[cat]||0),0);
  const categoryBalance = (c:Category) => Math.max(0, earned[c] * (100-data.ratios.general)/100 - spent(c));
  const generalEarned = cats.reduce((s,c)=>s+earned[c],0)*data.ratios.general/100;
  const generalBalance = Math.max(0, generalEarned-spent("general"));
  const lifetime = cats.reduce((s,c)=>s+earned[c],0);
  const todayPoints = data.entries.filter(e=>e.date===selectedDate&&e.done&&e.kind==="plan").reduce((s,e)=>s+e.points,0);
  const dayEntries = data.entries.filter(e=>e.date===selectedDate);

  function updateEntry(id:string, patch:Partial<Entry>) { setData(d=>({...d, entries:d.entries.map(e=>e.id===id?{...e,...patch}:e)})); }
  function nav(v:string) { setView(v); setCategoryView(null); if(v==="add") setModal("entry"); }
  function report(cat?:Category) {
    const relevant = cat ? data.entries.filter(e=>e.category===cat) : data.entries;
    const done = relevant.filter(e=>e.done&&e.kind==="plan"); const pending = relevant.filter(e=>!e.done&&e.kind==="plan");
    const activeDays = new Set(done.map(e=>e.date)).size; const total = done.reduce((s,e)=>s+e.points,0);
    const label = cat ? catMeta[cat][data.language] : (data.language==="de"?"Gesamtperformance":"Overall performance");
    return `KUTYOL — ${label}\nZeitraum / Period: Lifetime\nPunkte / Points: ${total}\nAktive Tage / Active days: ${activeDays}\nØ aktiver Tag / Active-day average: ${(total/Math.max(1,activeDays)).toFixed(1)}\nPlanerfüllung / Completion: ${Math.round(done.length/Math.max(1,done.length+pending.length)*100)}%\nErledigt / Completed: ${done.slice(-12).map(e=>e.title+` (+${e.points})`).join(", ")||"—"}\nOffen / Pending: ${pending.slice(0,12).map(e=>e.title).join(", ")||"—"}\nReflexion heute / Today's reflection: ${JSON.stringify(data.reflections[iso()]||{})}\n\nBitte analysiere meine Balance, Entwicklung und nächsten realistischen Schritte. Karriere- und CV-Ziele dürfen nicht automatisch reduziert werden. / Please analyze my balance, progress and realistic next steps. Never automatically reduce career or CV targets.`;
  }
  async function copyReport(cat?:Category) { await navigator.clipboard.writeText(report(cat)); flash(data.language==="de"?"Bericht kopiert":"Report copied"); }

  if(!ready) return <div className="loading">KUTYOL</div>;
  return <main className="app-shell">
    <header className="topbar"><button className="brand" onClick={()=>nav("today")}><span>K</span>KUTYOL</button><div className="top-actions"><button className="lang" onClick={()=>setData(d=>({...d,language:d.language==="de"?"en":"de"}))}>{data.language.toUpperCase()}</button><div className="avatar">C</div></div></header>
    <section className="content">
      {categoryView ? <CategoryPage cat={categoryView} /> : view==="today" ? <Today/> : view==="calendar" ? <Calendar/> : view==="wallet" ? <Wallet/> : view==="rewards" ? <Rewards/> : view==="stats" ? <Stats/> : <Settings/>}
    </section>
    <nav className="bottom-nav">{[["today","⌂",t.today],["calendar","□",t.calendar],["add","+",t.add],["wallet","◇",t.wallet],["rewards","☆",t.rewards],["stats","▥",t.stats],["settings","⚙",t.settings]].map(([v,i,l])=><button key={v} className={(view===v?"active ":"")+(v==="add"?"add-button":"")} onClick={()=>nav(v)}><span>{i}</span><small>{l}</small></button>)}</nav>
    {modal==="entry"&&<EntryModal/>}{modal==="reward"&&<RewardModal/>}{modal==="sync"&&<SyncModal/>}
    {toast&&<div className="toast">{toast}</div>}
  </main>;

  function Today(){ return <>
    <div className="eyebrow">{new Intl.DateTimeFormat(data.language==="de"?"de-DE":"en-GB",{weekday:"long",day:"numeric",month:"long"}).format(new Date(selectedDate+"T12:00"))}</div>
    <div className="headline-row"><div><h1>{t.today}, Cenk.</h1><p>{t.greeting}</p></div><button className="date-chip" onClick={()=>nav("calendar")}>{selectedDate.slice(8)}<small>{new Intl.DateTimeFormat(data.language,{month:"short"}).format(new Date(selectedDate))}</small></button></div>
    <div className="hero-grid"><article className="hero-card green"><span>{t.points}</span><strong>{todayPoints}</strong><small>+ {dayEntries.filter(e=>!e.done&&e.kind==="plan").reduce((s,e)=>s+e.points,0)} {data.language==="de"?"möglich":"possible"}</small></article><article className="hero-card cream"><span>{t.available}</span><strong>{generalBalance.toFixed(1)}</strong><small>KUT</small></article></div>
    <Section title={t.fixed} count={dayEntries.filter(e=>e.kind==="fixed").length}>{dayEntries.filter(e=>e.kind==="fixed").map(e=><EntryRow key={e.id} e={e}/>)}</Section>
    <Section title={t.plans} count={dayEntries.filter(e=>e.kind==="plan").length}>{dayEntries.filter(e=>e.kind==="plan").length?dayEntries.filter(e=>e.kind==="plan").map(e=><EntryRow key={e.id} e={e}/>):<Empty/>}</Section>
    <Section title={t.quick}><div className="quick-grid">{[["Krafttraining",10,"health"],["Bewerbung",3,"career"],["Podcast",3,"german"],["Bier",-2,"health"]].map(([title,points,category])=><button key={String(title)} onClick={()=>{setData(d=>({...d,entries:[...d.entries,{id:uid(),title:String(title),date:iso(),category:category as Category,points:Number(points),kind:"plan",done:true}]}));flash(`+ ${title}`)}}><b>{String(title).slice(0,1)}</b><span>{title}</span><em>{Number(points)>0?"+":""}{points}</em></button>)}</div></Section>
    <Section title={t.categories}><div className="category-grid">{cats.map(c=><button className="category-card" key={c} onClick={()=>setCategoryView(c)} style={{"--accent":catMeta[c].color} as React.CSSProperties}><i>{catMeta[c].icon}</i><span>{catMeta[c][data.language]}</span><strong>{categoryBalance(c).toFixed(1)}</strong><small>{t.balance}</small></button>)}</div></Section>
    <ReflectionCard/>
  </> }

  function EntryRow({e}:{e:Entry}) { return <div className={`entry-row ${e.done?"done":""}`}><button className="check" onClick={()=>e.kind==="plan"&&updateEntry(e.id,{done:!e.done})}>{e.kind==="fixed"?"•":e.done?"✓":""}</button><div><b>{e.title}</b><small>{catMeta[e.category][data.language]} {e.kind==="fixed"?"· 0":`· ${e.points>0?"+":""}${e.points} KUT`}</small></div><div className="row-actions">{e.kind==="plan"&&!e.done&&<><button title={t.tomorrow} onClick={()=>updateEntry(e.id,{date:addDays(e.date,1)})}>→</button><button title={t.move} onClick={()=>{const d=prompt("YYYY-MM-DD",e.date);if(d)updateEntry(e.id,{date:d})}}>□</button></>}<button title={t.delete} onClick={()=>setData(d=>({...d,entries:d.entries.filter(x=>x.id!==e.id)}))}>×</button></div></div> }
  function Section({title,count,children}:{title:string,count?:number,children:React.ReactNode}) { return <section className="section"><div className="section-title"><h2>{title}</h2>{count!==undefined&&<span>{count}</span>}</div>{children}</section> }
  function Empty(){return <div className="empty">{t.noItems}</div>}

  function Calendar(){ const [y,m]=month.split("-").map(Number); const first=new Date(y,m-1,1); const start=(first.getDay()+6)%7; const days=new Date(y,m,0).getDate(); const cells=[...Array(start).fill(null),...Array.from({length:days},(_,i)=>i+1)]; return <>
    <div className="page-heading"><div><span className="eyebrow">KUTYOL</span><h1>{t.calendar}</h1></div><button className="primary" onClick={()=>setModal("entry")}>+ {t.newEntry}</button></div>
    <div className="calendar card"><div className="calendar-head"><button onClick={()=>{const d=new Date(y,m-2,1);setMonth(iso(d).slice(0,7))}}>‹</button><h2>{new Intl.DateTimeFormat(data.language,{month:"long",year:"numeric"}).format(first)}</h2><button onClick={()=>{const d=new Date(y,m,1);setMonth(iso(d).slice(0,7))}}>›</button></div><div className="weekdays">{(data.language==="de"?["Mo","Di","Mi","Do","Fr","Sa","So"]:["Mo","Tu","We","Th","Fr","Sa","Su"]).map(x=><span key={x}>{x}</span>)}</div><div className="month-grid">{cells.map((day,i)=>{if(!day)return <span key={i}/>;const d=`${month}-${String(day).padStart(2,"0")}`;const es=data.entries.filter(e=>e.date===d);const pts=es.filter(e=>e.done).reduce((s,e)=>s+e.points,0);return <button key={d} className={(d===selectedDate?"selected ":"")+(d===iso()?"today":"")} onClick={()=>{setSelectedDate(d);setView("today")}}><b>{day}</b>{pts!==0&&<em>{pts>0?"+":""}{pts}</em>}<i>{es.filter(e=>e.kind==="fixed").length>0&&"•"}{es.filter(e=>e.kind==="plan").length>0&&"•"}</i></button>})}</div></div>
  </> }

  function Wallet(){return <><div className="page-heading"><div><span className="eyebrow">KUTYOL ECONOMY</span><h1>{t.wallet}</h1></div></div><div className="wallet-hero"><span>{t.lifetime}</span><strong>{lifetime.toFixed(0)}</strong><small>KUT · {t.earned}</small></div><div className="balance-list card"><div><span>◇ {t.available}</span><strong>{generalBalance.toFixed(1)}</strong></div>{cats.map(c=><button key={c} onClick={()=>setCategoryView(c)}><span style={{color:catMeta[c].color}}>{catMeta[c].icon} {catMeta[c][data.language]}</span><strong>{categoryBalance(c).toFixed(1)}</strong></button>)}</div><Section title={t.allocation}><div className="allocation card"><Ratio label={data.language==="de"?"Anteil Allgemein":"General share"} k="general"/><div className="allocation-note">{data.language==="de"?"Vom allgemeinen Anteil:":"From the general share:"}</div><Ratio label={data.language==="de"?"Sparen":"Savings"} k="savings"/><Ratio label={data.language==="de"?"Belohnungspflicht":"Reward fund"} k="reward"/><Ratio label={data.language==="de"?"Frei":"Free"} k="free"/></div></Section><div className="rule-note">↗ {t.careerRule}</div></>}
  function Ratio({label,k}:{label:string,k:keyof Data["ratios"]}){return <label className="ratio"><span>{label}<b>{data.ratios[k]}%</b></span><input type="range" min="0" max="100" value={data.ratios[k]} onChange={e=>setData(d=>({...d,ratios:{...d.ratios,[k]:Number(e.target.value)}}))}/></label>}

  function Rewards(){return <><div className="page-heading"><div><span className="eyebrow">EARN YOUR FREEDOM</span><h1>{t.rewards}</h1></div><button className="primary" onClick={()=>setModal("reward")}>+ {t.createReward}</button></div><div className="reward-grid">{data.rewards.map(r=>{const used=r.capType==="none"?0:r.purchases.filter(d=>d>=periodStart(r.capType)).length;const affordable=Object.entries(r.costs).every(([c,n])=>(c==="general"?generalBalance:categoryBalance(c as Category))>=Number(n))&&(r.capType==="none"||used<r.cap);return <article className="reward-card card" key={r.id}><div className="reward-icon">{r.icon}</div><div><h3>{r.title}</h3><div className="costs">{Object.entries(r.costs).filter(([,v])=>v).map(([c,n])=><span key={c}>{c==="general"?(data.language==="de"?"Allgemein":"General"):catMeta[c as Category][data.language]} <b>{n}</b></span>)}</div>{r.capType!=="none"&&<small>{t.cap}: {used}/{r.cap} · {r.capType}</small>}</div><button disabled={!affordable} onClick={()=>{if(!affordable)return flash(t.insufficient);setData(d=>({...d,rewards:d.rewards.map(x=>x.id===r.id?{...x,purchases:[...x.purchases,iso()]}:x)}));flash(t.purchased)}}>{t.buy}</button><button className="trash" onClick={()=>setData(d=>({...d,rewards:d.rewards.filter(x=>x.id!==r.id)}))}>×</button></article>})}</div></>}

  function Stats(){const done=data.entries.filter(e=>e.done&&e.kind==="plan");const activeDays=new Set(done.map(e=>e.date)).size;const elapsed=Math.max(1,Math.floor((Date.now()-new Date(data.startDate).getTime())/86400000)+1);const pending=data.entries.filter(e=>!e.done&&e.kind==="plan").length;const completion=Math.round(done.length/Math.max(1,done.length+pending)*100);const ranges=[{l:t.today,from:iso()},{l:data.language==="de"?"Diese Woche":"This week",from:periodStart("week")},{l:data.language==="de"?"Dieser Monat":"This month",from:periodStart("month")},{l:"Lifetime",from:"0000"}];return <><div className="page-heading"><div><span className="eyebrow">YOUR RHYTHM</span><h1>{t.stats}</h1></div><button className="secondary" onClick={()=>copyReport()}>⌘ {t.copy}</button></div><div className="stat-grid">{ranges.map(r=><article className="stat-card card" key={r.l}><span>{r.l}</span><strong>{done.filter(e=>e.date>=r.from).reduce((s,e)=>s+e.points,0)}</strong><small>KUT</small></article>)}</div><div className="metrics card">{[[t.active,activeDays],[t.completion,completion+"%"],[t.average,(lifetime/elapsed).toFixed(1)],[t.activeAverage,(lifetime/Math.max(1,activeDays)).toFixed(1)]].map(([l,v])=><div key={String(l)}><span>{l}</span><strong>{v}</strong></div>)}</div><Section title={t.categories}><div className="bar-chart">{cats.map(c=><div key={c}><span>{catMeta[c][data.language]}</span><i><b style={{width:`${Math.min(100,earned[c]/Math.max(1,Math.max(...cats.map(x=>earned[x])))*100)}%`,background:catMeta[c].color}}/></i><strong>{earned[c]}</strong></div>)}</div></Section></>}

  function CategoryPage({cat}:{cat:Category}){const es=data.entries.filter(e=>e.category===cat);const done=es.filter(e=>e.done&&e.kind==="plan");return <><button className="back" onClick={()=>setCategoryView(null)}>‹ {t.today}</button><div className="category-hero" style={{"--accent":catMeta[cat].color} as React.CSSProperties}><i>{catMeta[cat].icon}</i><div><span>{t.balance}</span><h1>{catMeta[cat][data.language]}</h1></div><strong>{categoryBalance(cat).toFixed(1)}<small>KUT</small></strong></div><div className="stat-grid thirds"><article className="stat-card card"><span>{t.today}</span><strong>{done.filter(e=>e.date===iso()).reduce((s,e)=>s+e.points,0)}</strong></article><article className="stat-card card"><span>{data.language==="de"?"Woche":"Week"}</span><strong>{done.filter(e=>e.date>=periodStart("week")).reduce((s,e)=>s+e.points,0)}</strong></article><article className="stat-card card"><span>Lifetime</span><strong>{earned[cat]}</strong></article></div><Section title={data.language==="de"?"Letzte Einträge":"Recent entries"}>{es.slice(-8).reverse().map(e=><EntryRow key={e.id} e={e}/>)}</Section><div className="report-card card"><div><span>⌘ CHATGPT</span><h2>{t.report}</h2><p>{data.language==="de"?"Strukturierter Bericht mit Leistung, offenen Plänen und Reflexion.":"Structured report with performance, pending plans and reflection."}</p></div><button className="primary" onClick={()=>copyReport(cat)}>{t.copy}</button></div></>}

  function ReflectionCard(){const r=data.reflections[selectedDate]||{score:7,best:"",tomorrow:""};const set=(p:Partial<Reflection>)=>setData(d=>({...d,reflections:{...d.reflections,[selectedDate]:{...r,...p}}}));return <Section title={t.reflection}><div className="reflection card"><div className="score"><span>{data.language==="de"?"Wie war dein Tag?":"How was your day?"}</span><div>{[1,2,3,4,5,6,7,8,9,10].map(n=><button className={r.score===n?"active":""} onClick={()=>set({score:n})} key={n}>{n}</button>)}</div></div><label>{t.best}<input value={r.best} onChange={e=>set({best:e.target.value})} placeholder="…"/></label><label>{t.important}<input value={r.tomorrow} onChange={e=>set({tomorrow:e.target.value})} placeholder="…"/></label></div></Section>}

  function Settings(){function backup(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.download=`kutyol-backup-${iso()}.json`;a.click();URL.revokeObjectURL(a.href)}function restore(file:File){const reader=new FileReader();reader.onload=()=>{try{setData(JSON.parse(String(reader.result)));flash(t.saved)}catch{flash("Invalid backup")}};reader.readAsText(file)}return <><div className="page-heading"><div><span className="eyebrow">KUTYOL</span><h1>{t.settings}</h1></div></div><div className="settings-list card"><button onClick={()=>setData(d=>({...d,language:d.language==="de"?"en":"de"}))}><span>文 {data.language==="de"?"Sprache":"Language"}<small>Deutsch / English</small></span><b>{data.language.toUpperCase()} ›</b></button><button onClick={backup}><span>↓ {t.backup}<small>JSON · {iso()}</small></span><b>›</b></button><label><span>↑ {t.restore}<small>JSON</small></span><b>›</b><input type="file" accept="application/json" onChange={e=>e.target.files?.[0]&&restore(e.target.files[0])}/></label><button onClick={()=>setModal("sync")}><span>↔ {t.sync}<small>Phone ↔ PC</small></span><b>›</b></button></div><div className="rule-note">↗ {t.careerRule}</div><p className="version">KUTYOL 2.0 · Offline-first PWA<br/>Built for real life. Not for productivity addiction.</p></>}

  function EntryModal(){const [title,setTitle]=useState("");const [kind,setKind]=useState<Entry["kind"]>("plan");const [cat,setCat]=useState<Category>("health");const [points,setPoints]=useState(5);const [date,setDate]=useState(selectedDate);return <Modal title={t.newEntry}><div className="segmented"><button className={kind==="plan"?"active":""} onClick={()=>setKind("plan")}>{t.plan}</button><button className={kind==="fixed"?"active":""} onClick={()=>setKind("fixed")}>{t.event}</button></div><Field label={data.language==="de"?"Titel":"Title"}><input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="Krafttraining…"/></Field><Field label={data.language==="de"?"Datum":"Date"}><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field><Field label={data.language==="de"?"Kategorie":"Category"}><select value={cat} onChange={e=>setCat(e.target.value as Category)}>{cats.map(c=><option value={c} key={c}>{catMeta[c][data.language]}</option>)}</select></Field>{kind==="plan"&&<Field label="KUT"><input type="number" value={points} onChange={e=>setPoints(Number(e.target.value))}/></Field>}<button className="primary full" onClick={()=>{if(!title.trim())return;setData(d=>({...d,entries:[...d.entries,{id:uid(),title,date,category:cat,points:kind==="fixed"?0:points,kind,done:false}]}));setModal(null);flash(t.saved)}}>{t.save}</button></Modal>}
  function RewardModal(){const [title,setTitle]=useState("");const [costs,setCosts]=useState<Record<string,number>>({});const [capType,setCapType]=useState<Reward["capType"]>("none");const [cap,setCap]=useState(1);return <Modal title={t.createReward}><Field label={data.language==="de"?"Name":"Name"}><input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="CK3-Woche…"/></Field><div className="cost-editor">{[...cats,"general" as const].map(c=><Field key={c} label={c==="general"?(data.language==="de"?"Allgemein":"General"):catMeta[c][data.language]}><input type="number" min="0" value={costs[c]||0} onChange={e=>setCosts({...costs,[c]:Number(e.target.value)})}/></Field>)}</div><Field label={t.cap}><select value={capType} onChange={e=>setCapType(e.target.value as Reward["capType"])}><option value="none">—</option><option value="week">{data.language==="de"?"Wöchentlich":"Weekly"}</option><option value="month">{data.language==="de"?"Monatlich":"Monthly"}</option></select></Field>{capType!=="none"&&<Field label={data.language==="de"?"Anzahl":"Amount"}><input type="number" value={cap} min="1" onChange={e=>setCap(Number(e.target.value))}/></Field>}<button className="primary full" onClick={()=>{if(!title.trim())return;setData(d=>({...d,rewards:[...d.rewards,{id:uid(),title,icon:"☆",costs,capType,cap,purchases:[]}]}));setModal(null)}}>{t.save}</button></Modal>}
  function SyncModal(){const [value,setValue]=useState("");return <Modal title={t.sync}><p className="modal-copy">{data.language==="de"?"Erzeuge auf einem Gerät den Text, kopiere ihn auf das andere und lies ihn dort ein.":"Create the text on one device, copy it to the other, then import it there."}</p><textarea rows={9} value={value} onChange={e=>setValue(e.target.value)} placeholder="KUTYOL-SYNC…"/><div className="two-buttons"><button className="secondary" onClick={()=>setValue(btoa(unescape(encodeURIComponent(JSON.stringify(data)))))}>{t.export}</button><button className="primary" onClick={()=>{try{setData(JSON.parse(decodeURIComponent(escape(atob(value)))));setModal(null);flash(t.saved)}catch{flash("Invalid Sync Text")}}}>{t.import}</button></div></Modal>}
  function Modal({title,children}:{title:string,children:React.ReactNode}){return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setModal(null)}><div className="modal"><div className="modal-head"><h2>{title}</h2><button onClick={()=>setModal(null)}>×</button></div>{children}</div></div>}
  function Field({label,children}:{label:string,children:React.ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
}
