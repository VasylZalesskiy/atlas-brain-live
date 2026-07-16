import React, { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { enabled, supabase } from "./supabase";

const demo = [{
  id:"demo", slug:"olena-zakupivli", name:"Олена", city:"Тернопіль",
  headline:"Менеджерка із закупівель",
  can_help:"Знаходжу постачальників, порівнюю ціни, проводжу переговори.",
  can_share:"Контакти перевірених постачальників.",
  needs:"Шукаю партнерів для аграрних проєктів.", contact:"@olena_atlas"
}];

const slugify = s => (s || "atlas").toLowerCase()
 .normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"");

function Header(){
 return <header><Link className="logo" to="/">ATLAS</Link><nav>
  <Link to="/">Atlas Brain</Link><Link className="pill" to="/create">Створити паспорт</Link>
 </nav></header>
}

function Brain(){
 const [query,setQuery]=useState(""); const [city,setCity]=useState("");
 const [loading,setLoading]=useState(false); const [result,setResult]=useState(null); const [error,setError]=useState("");
 async function solve(){
  if(query.trim().length<3) return;
  setLoading(true); setError(""); setResult(null);
  try{
   const r=await fetch("/api/brain",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,city})});
   const data=await r.json(); if(!r.ok) throw new Error(data.error||"Помилка");
   setResult(data);
  }catch(e){setError(e.message)} finally{setLoading(false)}
 }
 return <main>
  <section className="hero">
   <span className="eyebrow">ATLAS BRAIN · РЕАЛЬНИЙ ПОШУК РІШЕНЬ</span>
   <h1>Опишіть ситуацію.<br/>Atlas побудує шлях до результату.</h1>
   <p>Система аналізує потребу, знаходить можливості людей і показує, яких ланок бракує.</p>
   <div className="brainbox">
    <textarea value={query} onChange={e=>setQuery(e.target.value)}
      placeholder="Наприклад: хочу встановити сонячну станцію 250 кВт у Тернополі та шукаю команду й інвестора"/>
    <div className="brainrow">
     <input value={city} onChange={e=>setCity(e.target.value)} placeholder="Місто або область"/>
     <button onClick={solve} disabled={loading}>{loading?"Atlas аналізує...":"Знайти рішення"}</button>
    </div>
   </div>
   {!enabled&&<div className="warning">Для реальної роботи додайте ключі Supabase і OpenAI у Vercel.</div>}
  </section>
  {error&&<section className="result"><div className="error">{error}</div></section>}
  {result&&<section className="result">
   <span className="eyebrow">РІШЕННЯ ATLAS</span><h2>{result.solution_title}</h2>
   <p className="understanding">{result.understanding}</p>
   {result.safety_note&&<div className="safety">{result.safety_note}</div>}
   <div className="steps">{(result.steps||[]).map((s,i)=><article key={i}>
    <b>{i+1}</b><div><h3>{s.title}</h3><p>{s.description}</p></div>
   </article>)}</div>
   {(result.profiles||[]).length>0&&<><h3 className="subtitle">Люди, які можуть допомогти</h3>
    <div className="cards">{result.profiles.map(p=><Link to={`/p/${p.slug}`} className="person" key={p.slug}>
     <div className="avatar">{p.name?.[0]}</div><div><strong>{p.name}</strong><span>{p.headline} · {p.city}</span></div>
    </Link>)}</div></>}
   {(result.missing_links||[]).length>0&&<div className="missing"><h3>Відсутні ланки</h3>
    <ul>{result.missing_links.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
   <div className="next"><span>НАСТУПНА ДІЯ</span><strong>{result.next_action}</strong></div>
  </section>}
 </main>
}

function Create(){
 const nav=useNavigate(); const [saving,setSaving]=useState(false); const [error,setError]=useState("");
 const [f,setF]=useState({name:"",city:"",headline:"",can_help:"",can_share:"",needs:"",contact:""});
 const change=e=>setF({...f,[e.target.name]:e.target.value});
 async function submit(e){
  e.preventDefault(); setSaving(true); setError("");
  const slug=`${slugify(f.name)}-${Math.random().toString(36).slice(2,7)}`;
  try{
   if(!enabled) throw new Error("Спочатку підключіть Supabase у Vercel.");
   const {error}=await supabase.from("profiles").insert({...f,slug});
   if(error) throw error; nav(`/p/${slug}`);
  }catch(e){setError(e.message)}finally{setSaving(false)}
 }
 return <main className="narrow"><div className="pagehead"><span className="eyebrow">ПАСПОРТ МОЖЛИВОСТЕЙ</span>
  <h1>Розкажіть, чим ви можете бути корисні.</h1><p>Ваш паспорт отримає власне посилання і QR-код.</p></div>
  <form onSubmit={submit}>
   <label>Ім’я<input required name="name" value={f.name} onChange={change}/></label>
   <label>Місто<input name="city" value={f.city} onChange={change}/></label>
   <label>Головна можливість<input required name="headline" value={f.headline} onChange={change} placeholder="Наприклад: організовую закупівлі"/></label>
   <label>Я можу<textarea required name="can_help" value={f.can_help} onChange={change}/></label>
   <label>Можу поділитися / оренда / подарунок<textarea name="can_share" value={f.can_share} onChange={change}/></label>
   <label>Мені потрібно<textarea name="needs" value={f.needs} onChange={change}/></label>
   <label>Контакт<input required name="contact" value={f.contact} onChange={change}/></label>
   {error&&<div className="error">{error}</div>}<button disabled={saving}>{saving?"Зберігаємо...":"Створити паспорт"}</button>
  </form></main>
}

function Profile(){
 const {slug}=useParams(); const [p,setP]=useState(null); const [error,setError]=useState("");
 useEffect(()=>{(async()=>{
  if(!enabled){setP(demo.find(x=>x.slug===slug));return}
  const {data,error}=await supabase.from("profiles").select("*").eq("slug",slug).single();
  if(error)setError(error.message);else setP(data);
 })()},[slug]);
 async function share(){
  const data={title:`${p.name} — Atlas`,text:p.headline,url:location.href};
  if(navigator.share) await navigator.share(data); else {await navigator.clipboard.writeText(location.href);alert("Посилання скопійовано")}
 }
 if(error)return <main className="narrow"><div className="error">{error}</div></main>;
 if(!p)return <main className="narrow"><p>Паспорт завантажується або не знайдений…</p></main>;
 return <main className="profile"><section className="passport">
  <div className="profiletop"><div className="bigavatar">{p.name[0]}</div><div><span className="eyebrow">ПАСПОРТ МОЖЛИВОСТЕЙ</span>
   <h1>{p.name}</h1><p>{p.headline} · {p.city}</p></div></div>
  <div className="profilegrid"><div><b>Я МОЖУ</b><p>{p.can_help}</p></div><div><b>МОЖУ ПОДІЛИТИСЯ</b><p>{p.can_share||"Не вказано"}</p></div>
   <div><b>МЕНІ ПОТРІБНО</b><p>{p.needs||"Не вказано"}</p></div><div><b>КОНТАКТ</b><p>{p.contact}</p></div></div>
  <div className="share"><div><span className="eyebrow">ПОШИРЮЙТЕ ATLAS ЧЕРЕЗ ЛЮДЕЙ</span><h2>Поділіться паспортом</h2>
   <p>Надішліть посилання або покажіть QR-код.</p><button onClick={share}>Поділитися</button></div>
   <div className="qr"><QRCodeSVG value={location.href} size={180} includeMargin/><small>Скануйте телефоном</small></div></div>
 </section></main>
}

export default function App(){return <><Header/><Routes><Route path="/" element={<Brain/>}/><Route path="/create" element={<Create/>}/><Route path="/p/:slug" element={<Profile/>}/></Routes><footer>ATLAS · Поєднуємо можливості людей із потребами інших людей</footer></>}
