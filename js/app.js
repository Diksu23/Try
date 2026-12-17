/* Rekap Pesanan | WedsSay: logika aplikasi */
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ST={belum:"Belum membayar",proses:"Proses",selesai:"✓ Checklist (selesai)",tolak:"Tolak"},ORD=Object.keys(ST);
const LS="rekap-pesanan-v1";
let S={orders:[],url:"",key:""},tab="all",sel=new Set(),view=[],ok=null;
try{Object.assign(S,JSON.parse(localStorage.getItem(LS)||"{}"))}catch{}
if(!S.url&&typeof CONFIG!=="undefined")S.url=CONFIG.formEndpoint||"";

const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch{}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rp=n=>n?new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n):"-";
const price=o=>+o.harga||(()=>{try{const t=THEMES.find(x=>x.nama===o.tema),d=DURASI.find(x=>x.label===o.durasi);return t&&d?t.harga+d.tambah:0}catch{return 0}})();
const waNum=p=>{p=String(p).replace(/\D/g,"");return p.startsWith("0")?"62"+p.slice(1):p.startsWith("8")?"62"+p:p};
const fd=(s,o)=>{const d=new Date(s);return isNaN(d)?"-":d.toLocaleDateString("id-ID",o||{day:"numeric",month:"short",year:"numeric"})};
const left=s=>{if(!s)return NaN;const a=new Date(s+"T00:00:00"),n=new Date();n.setHours(0,0,0,0);return Math.round((a-n)/864e5)};
const ft=x=>{const d=new Date(x);return isNaN(d)?"":d.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"})};
const norm=o=>({...o,tanggal:String(o.tanggal||"").slice(0,10),status:ST[o.status]?o.status:"belum"});
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),3200)};

/* ---------- Sinkronisasi Google Apps Script ---------- */
async function api(b){
  const r=await fetch(S.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({...b,key:S.key})});
  const j=await r.json();if(!j.ok)throw new Error(j.error||"Gagal");return j;
}
async function load(quiet){
  if(!S.url){render();return}
  try{
    const r=await fetch(`${S.url}?action=list&key=${encodeURIComponent(S.key)}`),j=await r.json();
    if(!j.ok)throw new Error(j.error||"Gagal");
    S.orders=j.orders.map(norm);save();ok=true;if(!quiet)toast("Data dimuat")
  }catch(e){ok=false;toast("Gagal memuat: "+e.message)}
  render();
}
async function setStatus(ids,st){
  const prev=new Map(S.orders.filter(o=>ids.includes(o.id)).map(o=>[o.id,o.status]));
  S.orders.forEach(o=>{if(prev.has(o.id))o.status=st});save();render();
  if(!S.url)return;
  try{await api({action:"status",ids,status:st})}
  catch(e){S.orders.forEach(o=>{if(prev.has(o.id))o.status=prev.get(o.id)});save();render();toast("Gagal menyimpan ke server: "+e.message)}
}
async function del(ids){
  if(!confirm(`Hapus ${ids.length} pesanan? Tindakan ini tidak bisa dibatalkan.`))return;
  try{
    if(S.url)await api({action:"delete",ids});
    S.orders=S.orders.filter(o=>!ids.includes(o.id));ids.forEach(i=>sel.delete(i));save();render();
  }catch(e){toast("Gagal menghapus: "+e.message)}
}
async function addWa(txt){
  const g=k=>((txt.match(new RegExp(k+"\\s*:\\s*(.+)","i"))||[])[1]||"").trim();
  const o={nama:g("Nama pemesan"),wa:g("Nomor WhatsApp"),tema:g("Tema"),durasi:g("Masa aktif"),catatan:g("Catatan").replace(/^-$/,""),harga:+g("Total harga").replace(/\D/g,"")||0};
  const BL=["januari","februari","maret","april","mei","juni","juli","agustus","september","oktober","november","desember"];
  const m=g("Tanggal acara").match(/(\d{1,2})\s+(\p{L}+)\s+(\d{4})/u),mi=m?BL.indexOf(m[2].toLowerCase()):-1;
  o.tanggal=mi>=0?`${m[3]}-${String(mi+1).padStart(2,"0")}-${m[1].padStart(2,"0")}`:"";
  if(!o.nama)throw new Error("Format pesan tidak dikenali");
  if(S.url){const j=await api({action:"add",...o});S.orders.push(norm(j.order))}
  else S.orders.push(norm({id:"L"+Date.now().toString(36),ts:new Date().toISOString(),...o,status:"belum"}));
  save();render();toast("Pesanan ditambahkan");
}

/* ---------- Tampilan ---------- */
function render(){
  const A=S.orders,sum=l=>l.reduce((a,o)=>a+price(o),0);
  $$(".card").forEach(c=>{const k=c.dataset.tab,l=k==="all"?A:A.filter(o=>o.status===k);$(".n",c).textContent=l.length;$(".rp",c).textContent=rp(sum(l))||"-";c.setAttribute("aria-pressed",k===tab)});

  const tm=$("#tm"),cur=tm.value,temas=[...new Set(A.map(o=>o.tema).filter(Boolean))].sort();
  tm.innerHTML='<option value="">Semua tema</option>'+temas.map(t=>`<option${t===cur?" selected":""}>${esc(t)}</option>`).join("");

  const q=$("#q").value.toLowerCase(),so=$("#so").value;
  const ev=o=>{const d=left(o.tanggal);return isNaN(d)?1e9:d>=0?d:1e5-d};
  const ts=o=>new Date(o.ts)||0;
  const cmp={new:(a,b)=>ts(b)-ts(a),old:(a,b)=>ts(a)-ts(b),acara:(a,b)=>ev(a)-ev(b),
    status:(a,b)=>ORD.indexOf(a.status)-ORD.indexOf(b.status)||ts(b)-ts(a),
    nama:(a,b)=>a.nama.localeCompare(b.nama,"id"),harga:(a,b)=>price(b)-price(a)}[so];
  view=A.filter(o=>(tab==="all"||o.status===tab)&&(!cur||o.tema===cur)&&(!q||[o.nama,o.wa,o.tema,o.catatan].join(" ").toLowerCase().includes(q))).sort(cmp);

  const ids=new Set(A.map(o=>o.id));sel.forEach(i=>{if(!ids.has(i))sel.delete(i)});
  $("#tb").innerHTML=view.map(o=>{
    const d=left(o.tanggal),hot=d<=7&&(o.status==="belum"||o.status==="proses");
    const chip=isNaN(d)?"":` <span class="chip${hot?" hot":""}">${d<0?"Sudah lewat":d===0?"Hari ini":"H-"+d}</span>`;
    return `<div class="it b-${o.status}" data-id="${esc(o.id)}">
      <input type="checkbox" class="ck" ${sel.has(o.id)?"checked":""} aria-label="Pilih ${esc(o.nama)}">
      <div class="m"><b>${esc(o.nama)}</b> · <a href="https://wa.me/${waNum(o.wa)}" target="_blank" rel="noopener">${esc(o.wa)}</a>
        <div class="t"><span>🎨 ${esc(o.tema)} (${esc(o.durasi)})</span><span>📅 Acara: ${o.tanggal?fd(o.tanggal+"T00:00:00"):"-"}${chip}</span><span>🕒 Masuk: ${fd(o.ts,{day:"numeric",month:"short"})}, ${ft(o.ts)}</span></div>
        ${o.catatan?`<div class="note">📝 ${esc(o.catatan)}</div>`:""}</div>
      <div class="r"><b>${rp(price(o))}</b>
        <select class="st s-${o.status}" aria-label="Status pesanan ${esc(o.nama)}">${ORD.map(k=>`<option value="${k}"${o.status===k?" selected":""}>${ST[k]}</option>`).join("")}</select>
        <button class="del" data-del>Hapus</button></div></div>`}).join("");

  const em=$("#empty");em.hidden=view.length>0;
  em.textContent=A.length?"Tidak ada pesanan yang cocok dengan filter.":"Belum ada pesanan. Hubungkan Google Apps Script di Pengaturan, atau tempel pesan WhatsApp.";
  $("#all").checked=view.length>0&&view.every(o=>sel.has(o.id));
  $("#bulk").hidden=!sel.size;$("#bn").textContent=sel.size+" dipilih";
  const sy=$("#sync");sy.className="sync"+(ok===true?" ok":ok===false?" err":"");
  sy.textContent=!S.url?"Mode lokal":ok===true?"Tersinkron":ok===false?"Gagal sinkron":"Menyambung…";
}

/* ---------- Interaksi ---------- */
$$(".card").forEach(c=>c.onclick=()=>{tab=c.dataset.tab;render()});
["#q","#tm","#so"].forEach(s=>$(s).addEventListener("input",render));
$("#tb").addEventListener("click",e=>{
  if(e.target.closest("[data-del]"))del([e.target.closest(".it").dataset.id]);
});
$("#tb").addEventListener("change",e=>{
  const id=e.target.closest(".it").dataset.id;
  if(e.target.classList.contains("st"))setStatus([id],e.target.value);
  else if(e.target.classList.contains("ck")){e.target.checked?sel.add(id):sel.delete(id);render()}
});
$("#all").onchange=e=>{view.forEach(o=>e.target.checked?sel.add(o.id):sel.delete(o.id));render()};
$("#bulk").addEventListener("click",e=>{
  const b=e.target.closest("[data-bulk]");if(!b)return;const ids=[...sel];
  if(b.dataset.bulk==="del")del(ids);else{setStatus(ids,b.dataset.bulk);sel.clear()}
});
$("#reload").onclick=()=>S.url?load():toast("Mode lokal: tidak ada server untuk dimuat");
$("#set").onclick=()=>{$("#u").value=S.url;$("#k").value=S.key;$("#dSet").showModal()};
$("#fSet").addEventListener("submit",e=>{
  if(e.submitter&&e.submitter.value==="ok"){S.url=$("#u").value.trim();S.key=$("#k").value;ok=null;save();render();load()}
});
$("#wa").onclick=()=>{$("#wt").value="";$("#dWa").showModal()};
$("#saveWa").onclick=async e=>{
  const t=$("#wt").value;
  try{await addWa(t)}catch(err){e.preventDefault();toast(err.message)}
};
$("#csv").onclick=()=>{
  const q=v=>`"${String(v??"").replace(/"/g,'""')}"`;
  const rows=[["Masuk","Nama","WhatsApp","Tema","Masa aktif","Tanggal acara","Harga","Catatan","Status"],
    ...view.map(o=>[o.ts,o.nama,`="${o.wa}"`,o.tema,o.durasi,o.tanggal,price(o),o.catatan,ST[o.status]])];
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv"}));
  a.download="rekap-pesanan.csv";a.click();URL.revokeObjectURL(a.href);
};

$("#help").onclick=()=>$("#dHelp").showModal();
render();
if(S.url)load(true);
setInterval(()=>{if(S.url&&!document.hidden)load(true)},60000);
