import { useState, useRef } from "react";

const GOOGLE_AVIS = "https://share.google/6moiimPtgJmh1keGo";
const WERO_NUM = "07 52 62 37 78";
const RIB_NOM = "Aurore Vernassaud";
const RIB_IBAN = "FR76 2823 3000 0116 6802 0460 082";
const RIB_BIC = "REVOFRP2";
const RIB_BANQUE = "Revolut Bank UAB";
const ARTISTE = "Aurore Visceral";

const MESSAGES = {
  confirmation: (client, date, heure) =>
    `Yo ${client} 🖤 Ton RDV tattoo avec ${ARTISTE} est confirmé pour le ${date} à ${heure} !\n\nPour bloquer ta date, j'ai besoin d'un acompte dans les 48h. Tu peux payer via :\n\n💸 Wero : ${WERO_NUM}\n\nOu par virement bancaire :\n🏦 Bénéficiaire : ${RIB_NOM}\nIBAN : ${RIB_IBAN}\nBIC : ${RIB_BIC}\n\nPassé ce délai sans paiement, le créneau sera libéré. Des questions ? Hésite pas à m'écrire 🤙`,
  annulation: (client, date) =>
    `Bonjour ${client}, suite à l'absence de paiement de l'acompte dans les délais impartis, ton RDV du ${date} a été annulé.\n\nTu souhaites replanifier ? N'hésite pas à me contacter. 🖤 — ${ARTISTE}`,
  rappel7j: (client, date, heure) =>
    `Hey ${client} ! 🖤 Rappel : ton RDV tattoo avec ${ARTISTE} c'est dans une semaine, le ${date} à ${heure} !\n\nQuelques conseils IMPORTANTS avant ta séance :\n✅ Hydrate bien ta peau dès maintenant (crème matin + soir)\n✅ Évite le soleil & les coups de soleil sur la zone\n✅ Mange bien le jour J\n✅ Pas d'alcool 24h avant\n✅ Viens avec des vêtements confortables\n\nDes questions ? Je suis là 😊`,
  rappel1j: (client, date, heure) =>
    `Hey ${client} ! 🖤 C'est demain ! RDV le ${date} à ${heure} avec ${ARTISTE}.\n\nN'oublie pas :\n• Mange bien avant de venir\n• Hydrate-toi bien\n• Vêtements confortables\n\nÀ demain ! 🤙`,
  suivi7j: (client) =>
    `Hey ${client} ! 🖤 C'est ${ARTISTE}, j'espère que ton tattoo cicatrise bien !\n\nN'oublie pas de bien le soigner : crème cicatrisante, pas de soleil, pas de grattage 🙏\n\nSi tu es satisfait(e) de ta séance, ça m'aiderait énormément de laisser un petit avis Google (ça prend 1 min !) :\n👉 ${GOOGLE_AVIS}\n\nMerci du fond du cœur et à bientôt pour la suite ! 🖤`,
};

const STATUS = {
  pending: { label: "En attente d'acompte", color: "#f59e0b" },
  paid:    { label: "Acompte reçu ✓",       color: "#10b981" },
  confirmed:{ label: "Confirmé ✓",          color: "#6366f1" },
  cancelled:{ label: "Annulé",              color: "#ef4444" },
};

const INITIAL_FORM = {
  client: "", date: "", heure: "", type: "", details: "", status: "pending", photos: [],
};

function parseLocalDate(d, t) {
  if (!d || !t) return null;
  const [y,m,dd] = d.split("-").map(Number);
  const [h,min] = t.split(":").map(Number);
  return new Date(y, m-1, dd, h, min);
}
function addDays(date, n) { const d=new Date(date); d.setDate(d.getDate()+n); return d; }

function Field({ label, children, style }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6, ...style }}>
      <label style={{ fontSize:11, color:"#666", letterSpacing:"0.1em", textTransform:"uppercase" }}>{label}</label>
      {children}
    </div>
  );
}

export default function App() {
  const [rdvs, setRdvs]               = useState([]);
  const [form, setForm]               = useState(INITIAL_FORM);
  const [view, setView]               = useState("agenda");
  const [selectedRdv, setSelectedRdv] = useState(null);
  const [copiedMsg, setCopiedMsg]     = useState(null);
  const [deleteId, setDeleteId]       = useState(null);
  const [calStatus, setCalStatus]     = useState(null);
  const [lightbox, setLightbox]       = useState(null);
  const [dragOver, setDragOver]       = useState(false);
  const [editingRdv, setEditingRdv]   = useState(null);
  const fileRef     = useRef();
  const editFileRef = useRef();

  /* ── photos ── */
  const readFiles = (files, cb) => {
    if (!files?.length) return cb([]);
    const arr = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (!arr.length) return cb([]);
    const results = []; let done = 0;
    arr.forEach(f => {
      const r = new FileReader();
      r.onload = e => { results.push({ src:e.target.result, name:f.name }); if(++done===arr.length) cb(results); };
      r.readAsDataURL(f);
    });
  };
  const addPhotos     = files => readFiles(files, imgs => setForm(f => ({...f, photos:[...f.photos,...imgs]})));
  const addEditPhotos = files => readFiles(files, imgs => setEditingRdv(r => ({...r, photos:[...(r.photos||[]),...imgs]})));

  /* ── calendar ── */
  const createReminders = rdv => {
    setCalStatus("loading");
    const d = parseLocalDate(rdv.date, rdv.heure);
    if (!d) { setCalStatus("error"); return; }
    const events = [
      { title:`📩 Message J-7 → ${rdv.client}`,  start:addDays(d,-7).toISOString(), end:new Date(addDays(d,-7).getTime()+1800000).toISOString(), desc:`Rappel J-7 pour ${rdv.client}, RDV le ${rdv.date} à ${rdv.heure}` },
      { title:`📩 Message J-1 → ${rdv.client}`,  start:addDays(d,-1).toISOString(), end:new Date(addDays(d,-1).getTime()+1800000).toISOString(), desc:`Rappel veille pour ${rdv.client}` },
      { title:`🖤 RDV — ${rdv.client}${rdv.type?" · "+rdv.type:""}`, start:d.toISOString(), end:new Date(d.getTime()+10800000).toISOString(), desc:rdv.details||"" },
      { title:`📩 Suivi J+7 → ${rdv.client}`,    start:addDays(d,7).toISOString(),  end:new Date(addDays(d,7).getTime()+1800000).toISOString(),  desc:`Suivi J+7 + avis Google pour ${rdv.client}` },
    ];
    window.parent?.postMessage({ type:"CREATE_CALENDAR_EVENTS", events }, "*");
    setCalStatus("ok");
    setTimeout(() => setCalStatus(null), 4000);
  };

  /* ── CRUD ── */
  const handleAdd = () => {
    if (!form.client || !form.date || !form.heure) return;
    const rdv = { ...form, id:Date.now() };
    setRdvs(p => [...p, rdv]);
    createReminders(rdv);
    setForm(INITIAL_FORM);
    setView("agenda");
  };
  const saveEdit = () => {
    setRdvs(p => p.map(r => r.id===editingRdv.id ? editingRdv : r));
    if (selectedRdv?.id===editingRdv.id) setSelectedRdv(editingRdv);
    setEditingRdv(null); setView("agenda");
  };
  const deleteRdv = id => {
    setRdvs(p => p.filter(r => r.id!==id));
    if (selectedRdv?.id===id) { setSelectedRdv(null); setView("agenda"); }
    setDeleteId(null);
  };
  const advanceStatus = rdv => {
    const next = rdv.status==="pending"?"paid": rdv.status==="paid"?"confirmed":null;
    if (next) setRdvs(p => p.map(r => r.id===rdv.id ? {...r,status:next} : r));
  };
  const copyMsg = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedMsg(key);
    setTimeout(() => setCopiedMsg(null), 2000);
  };

  /* ─────────── RENDER ─────────── */
  return (
    <div style={S.root}>
      <div style={S.bgGlow}/>

      {/* HEADER */}
      <header style={S.header}>
        <div style={S.hi}>
          <div style={S.logo}>
            <span style={{fontSize:26,color:"#f59e0b",lineHeight:1}}>✦</span>
            <div>
              <div style={S.logoT}>{ARTISTE.toUpperCase()}</div>
              <div style={S.logoS}>Studio Manager</div>
            </div>
          </div>
          <nav style={{display:"flex",gap:8}}>
            {[{id:"agenda",label:"Agenda"},{id:"nouveau",label:"+ Nouveau RDV"}].map(n=>(
              <button key={n.id}
                style={{...S.navBtn,...(view===n.id&&!selectedRdv&&!editingRdv?S.navActive:{})}}
                onClick={()=>{setView(n.id);setSelectedRdv(null);setEditingRdv(null);}}>
                {n.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main style={S.main}>

        {/* ── AGENDA ── */}
        {view==="agenda" && !selectedRdv && !editingRdv && (
          <div>
            <div style={S.pageTitle}>Mes Rendez-vous <span style={S.badge}>{rdvs.length}</span></div>
            {rdvs.length===0 ? (
              <div style={S.empty}>
                <div style={{fontSize:48}}>🖤</div>
                <div style={{color:"#555",fontSize:15}}>Aucun RDV pour l'instant</div>
                <button style={S.btnGold} onClick={()=>setView("nouveau")}>Créer mon premier RDV</button>
              </div>
            ) : (
              <div style={S.grid}>
                {rdvs.map(rdv=>(
                  <div key={rdv.id} style={S.card}>
                    {rdv.photos?.length>0 && (
                      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                        {rdv.photos.slice(0,3).map((p,i)=>(
                          <img key={i} src={p.src} alt="" style={S.stripThumb} onClick={()=>setLightbox(p.src)}/>
                        ))}
                        {rdv.photos.length>3 && <div style={S.morePh}>+{rdv.photos.length-3}</div>}
                      </div>
                    )}
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,flexWrap:"wrap"}}>
                      <div style={{fontSize:17,fontWeight:700}}>{rdv.client}</div>
                      <div style={{...S.pill,background:STATUS[rdv.status]?.color+"22",color:STATUS[rdv.status]?.color,border:`1px solid ${STATUS[rdv.status]?.color}44`}}>
                        {STATUS[rdv.status]?.label}
                      </div>
                    </div>
                    <div style={{display:"flex",gap:14,color:"#666",fontSize:12}}>
                      <span>📅 {rdv.date}</span><span>⏰ {rdv.heure}</span>
                    </div>
                    {rdv.type && <div style={S.typeTag}>{rdv.type}</div>}
                    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:4}}>
                      <button style={S.btnSm} onClick={()=>{setSelectedRdv(rdv);setView("messages");}}>Messages 📩</button>
                      <button style={S.btnSm} onClick={()=>setEditingRdv({...rdv})}>Modifier ✏️</button>
                      <button style={S.btnSm} onClick={()=>advanceStatus(rdv)}>
                        {rdv.status==="pending"?"✓ Acompte reçu":rdv.status==="paid"?"✓ Confirmer":"—"}
                      </button>
                      <button style={{...S.btnSm,color:"#ef4444",borderColor:"#ef444430"}} onClick={()=>setDeleteId(rdv.id)}>Annuler</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── MODIFIER ── */}
        {editingRdv && (
          <div style={S.formWrap}>
            <div style={S.pageTitle}>Modifier le RDV</div>
            <RdvForm rdv={editingRdv} setRdv={setEditingRdv} fileRef={editFileRef}
              onPhotos={addEditPhotos} dragOver={dragOver} setDragOver={setDragOver}
              onLightbox={setLightbox}/>
            <div style={{display:"flex",gap:12,justifyContent:"flex-end",marginTop:20}}>
              <button style={S.btnGhost} onClick={()=>setEditingRdv(null)}>Annuler</button>
              <button style={S.btnGold} onClick={saveEdit}>Enregistrer ✦</button>
            </div>
          </div>
        )}

        {/* ── NOUVEAU RDV ── */}
        {view==="nouveau" && !editingRdv && (
          <div style={S.formWrap}>
            <div style={S.pageTitle}>Nouveau Rendez-vous</div>
            <RdvForm rdv={form} setRdv={setForm} fileRef={fileRef}
              onPhotos={addPhotos} dragOver={dragOver} setDragOver={setDragOver}
              onLightbox={setLightbox} isNew/>
            {calStatus==="loading" && <div style={{...S.calMsg,marginTop:16}}>⏳ Création des rappels calendrier...</div>}
            {calStatus==="ok"      && <div style={{...S.calMsg,color:"#10b981",borderColor:"#10b98130",marginTop:16}}>✓ 4 rappels ajoutés à ton calendrier Apple !</div>}
            {calStatus==="error"   && <div style={{...S.calMsg,color:"#ef4444",marginTop:16}}>⚠️ Vérifie la date et l'heure.</div>}
            <div style={{display:"flex",gap:12,justifyContent:"flex-end",marginTop:20}}>
              <button style={S.btnGhost} onClick={()=>setView("agenda")}>Annuler</button>
              <button style={S.btnGold} onClick={handleAdd}>Créer le RDV ✦</button>
            </div>
          </div>
        )}

        {/* ── MESSAGES ── */}
        {view==="messages" && selectedRdv && (
          <div>
            <button style={S.back} onClick={()=>{setView("agenda");setSelectedRdv(null);}}>← Retour</button>
            <div style={S.pageTitle}>
              Messages — <span style={{color:"#f59e0b"}}>{selectedRdv.client}</span>
            </div>
            <div style={S.infoBar}>
              📅 {selectedRdv.date} à {selectedRdv.heure}
              {selectedRdv.type && <> · <span style={{color:"#f59e0b"}}>{selectedRdv.type}</span></>}
            </div>

            {selectedRdv.photos?.length>0 && (
              <div style={{marginBottom:24}}>
                <div style={S.sublabel}>Références / Dessins</div>
                <div style={S.thumbRow}>
                  {selectedRdv.photos.map((p,i)=>(
                    <img key={i} src={p.src} alt="" style={{...S.thumb,cursor:"pointer"}} onClick={()=>setLightbox(p.src)}/>
                  ))}
                </div>
              </div>
            )}

            {/* Info paiement rapide */}
            <div style={S.payBox}>
              <div style={S.sublabel}>Infos paiement à portée de main</div>
              <div style={{display:"flex",gap:16,flexWrap:"wrap",marginTop:8}}>
                <div style={S.payItem}><span style={S.payLabel}>Wero</span><span style={S.payVal}>{WERO_NUM}</span></div>
                <div style={S.payItem}><span style={S.payLabel}>IBAN</span><span style={S.payVal}>{RIB_IBAN}</span></div>
                <div style={S.payItem}><span style={S.payLabel}>BIC</span><span style={S.payVal}>{RIB_BIC}</span></div>
              </div>
            </div>

            {[
              { key:"confirmation", icon:"💰", title:"1. Confirmation + Paiement acompte", sub:"À envoyer dès la prise de RDV",           text:MESSAGES.confirmation(selectedRdv.client, selectedRdv.date, selectedRdv.heure) },
              { key:"annulation",   icon:"❌", title:"2. Annulation (si pas payé sous 48h)", sub:"Si l'acompte n'est pas reçu à temps",   text:MESSAGES.annulation(selectedRdv.client, selectedRdv.date), warn:true },
              { key:"rappel7j",     icon:"📅", title:"3. Rappel J-7 + conseils soins",       sub:"Rappel calendrier : 7 jours avant",     text:MESSAGES.rappel7j(selectedRdv.client, selectedRdv.date, selectedRdv.heure) },
              { key:"rappel1j",     icon:"⏰", title:"4. Rappel J-1",                         sub:"Rappel calendrier : la veille du RDV",  text:MESSAGES.rappel1j(selectedRdv.client, selectedRdv.date, selectedRdv.heure) },
              { key:"suivi7j",      icon:"⭐", title:"5. Suivi J+7 + avis Google",            sub:"Rappel calendrier : 7 jours après",     text:MESSAGES.suivi7j(selectedRdv.client) },
            ].map(({key,icon,title,sub,text,warn})=>(
              <div key={key} style={{...S.msgCard,...(warn?{borderColor:"#ef444420",background:"#120d0d"}:{})}}>
                <div style={{display:"flex",alignItems:"flex-start",gap:12,marginBottom:12}}>
                  <span style={{fontSize:22}}>{icon}</span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:14}}>{title}</div>
                    <div style={{fontSize:12,color:"#555"}}>{sub}</div>
                  </div>
                  <span style={S.tagPill}>SMS / DM</span>
                </div>
                <div style={S.msgBody}>{text}</div>
                <button style={{...S.copyBtn,...(copiedMsg===key?S.copyDone:{})}}
                  onClick={()=>copyMsg(text,key)}>
                  {copiedMsg===key?"✓ Copié !":"Copier le message"}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* LIGHTBOX */}
      {lightbox && (
        <div style={S.lbOverlay} onClick={()=>setLightbox(null)}>
          <img src={lightbox} alt="" style={S.lbImg} onClick={e=>e.stopPropagation()}/>
          <button style={S.lbClose} onClick={()=>setLightbox(null)}>✕</button>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteId && (
        <div style={S.overlay}>
          <div style={S.modal}>
            <div style={{fontSize:18,fontWeight:700,marginBottom:8}}>Annuler ce RDV ?</div>
            <div style={{color:"#555",fontSize:13,marginBottom:24}}>Cette action est irréversible.</div>
            <div style={{display:"flex",gap:12,justifyContent:"center"}}>
              <button style={S.btnGhost} onClick={()=>setDeleteId(null)}>Non, garder</button>
              <button style={{...S.btnGold,background:"#ef4444"}} onClick={()=>deleteRdv(deleteId)}>Oui, annuler</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Formulaire réutilisable ── */
function RdvForm({ rdv, setRdv, fileRef, onPhotos, dragOver, setDragOver, onLightbox }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {[
        {key:"client", label:"Nom du client *",  ph:"Ex : Sophie M."},
        {key:"type",   label:"Type de tattoo",    ph:"Ex : Dotwork fleur, lettering..."},
      ].map(({key,label,ph})=>(
        <Field key={key} label={label}>
          <input style={S.input} placeholder={ph} value={rdv[key]||""}
            onChange={e=>setRdv({...rdv,[key]:e.target.value})}/>
        </Field>
      ))}
      <div style={{display:"flex",gap:16}}>
        <Field label="Date *" style={{flex:1}}>
          <input type="date" style={S.input} value={rdv.date||""}
            onChange={e=>setRdv({...rdv,date:e.target.value})}/>
        </Field>
        <Field label="Heure *" style={{flex:1}}>
          <input type="time" style={S.input} value={rdv.heure||""}
            onChange={e=>setRdv({...rdv,heure:e.target.value})}/>
        </Field>
      </div>
      <Field label="Détails / Notes">
        <textarea style={{...S.input,minHeight:80,resize:"vertical"}}
          placeholder="Taille, emplacement, couleurs, références..."
          value={rdv.details||""} onChange={e=>setRdv({...rdv,details:e.target.value})}/>
      </Field>
      <Field label="Photos / Dessins de référence">
        <div style={{...S.dropzone,...(dragOver?S.dzActive:{})}}
          onDragOver={e=>{e.preventDefault();setDragOver(true);}}
          onDragLeave={()=>setDragOver(false)}
          onDrop={e=>{e.preventDefault();setDragOver(false);onPhotos(e.dataTransfer.files);}}
          onClick={()=>fileRef.current?.click()}>
          <span style={{fontSize:26}}>📎</span>
          <span style={{color:"#666",fontSize:13}}>Glisse tes images ici ou clique pour choisir</span>
          <input ref={fileRef} type="file" accept="image/*" multiple style={{display:"none"}}
            onChange={e=>onPhotos(e.target.files)}/>
        </div>
        {rdv.photos?.length>0 && (
          <div style={S.thumbRow}>
            {rdv.photos.map((p,i)=>(
              <div key={i} style={{position:"relative"}}>
                <img src={p.src} alt="" style={S.thumb} onClick={()=>onLightbox(p.src)}/>
                <button style={S.delBtn}
                  onClick={e=>{e.stopPropagation();setRdv({...rdv,photos:rdv.photos.filter((_,j)=>j!==i)});}}>×</button>
              </div>
            ))}
          </div>
        )}
      </Field>
    </div>
  );
}

const S = {
  root:      { minHeight:"100vh", background:"#080808", color:"#ede9e0", fontFamily:"'Georgia','Times New Roman',serif", position:"relative", overflowX:"hidden" },
  bgGlow:    { position:"fixed", inset:0, background:"radial-gradient(ellipse at 10% 10%, #1c110015 0%, transparent 50%)", pointerEvents:"none" },
  header:    { position:"sticky", top:0, zIndex:100, background:"rgba(8,8,8,0.94)", backdropFilter:"blur(14px)", borderBottom:"1px solid #181818" },
  hi:        { maxWidth:920, margin:"0 auto", padding:"14px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:12 },
  logo:      { display:"flex", alignItems:"center", gap:12 },
  logoT:     { fontSize:14, fontWeight:700, letterSpacing:"0.18em" },
  logoS:     { fontSize:10, color:"#555", letterSpacing:"0.1em", textTransform:"uppercase" },
  navBtn:    { background:"transparent", border:"1px solid #252525", color:"#777", padding:"8px 18px", borderRadius:6, cursor:"pointer", fontSize:13, fontFamily:"inherit" },
  navActive: { background:"#f59e0b", borderColor:"#f59e0b", color:"#080808", fontWeight:700 },
  main:      { maxWidth:920, margin:"0 auto", padding:"32px 20px", position:"relative", zIndex:1 },
  pageTitle: { fontSize:20, fontWeight:700, marginBottom:24, display:"flex", alignItems:"center", gap:12, borderBottom:"1px solid #181818", paddingBottom:16 },
  badge:     { background:"#f59e0b", color:"#080808", fontSize:11, fontWeight:700, padding:"2px 9px", borderRadius:20 },
  empty:     { textAlign:"center", padding:"80px 20px", display:"flex", flexDirection:"column", alignItems:"center", gap:16 },
  grid:      { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))", gap:16 },
  card:      { background:"#0f0f0f", border:"1px solid #1c1c1c", borderRadius:14, padding:18, display:"flex", flexDirection:"column", gap:11 },
  stripThumb:{ width:56, height:56, objectFit:"cover", borderRadius:6, cursor:"pointer", border:"1px solid #2a2a2a" },
  morePh:    { width:56, height:56, background:"#1a1a1a", borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center", color:"#777", fontSize:12, border:"1px solid #2a2a2a" },
  pill:      { fontSize:10, padding:"3px 10px", borderRadius:20, fontWeight:600, letterSpacing:".05em", whiteSpace:"nowrap" },
  typeTag:   { fontSize:11, color:"#f59e0b", background:"#f59e0b0e", padding:"3px 10px", borderRadius:4, display:"inline-block", alignSelf:"flex-start" },
  btnSm:     { background:"transparent", border:"1px solid #252525", color:"#aaa", padding:"6px 11px", borderRadius:6, cursor:"pointer", fontSize:11, fontFamily:"inherit" },
  btnGold:   { background:"#f59e0b", border:"none", color:"#080808", padding:"10px 22px", borderRadius:8, cursor:"pointer", fontSize:14, fontWeight:700, fontFamily:"inherit", letterSpacing:".04em" },
  btnGhost:  { background:"transparent", border:"1px solid #252525", color:"#777", padding:"10px 22px", borderRadius:8, cursor:"pointer", fontSize:14, fontFamily:"inherit" },
  formWrap:  { maxWidth:560, margin:"0 auto" },
  input:     { background:"#0f0f0f", border:"1px solid #222", borderRadius:8, color:"#ede9e0", padding:"11px 14px", fontSize:14, fontFamily:"inherit", outline:"none", width:"100%", boxSizing:"border-box" },
  dropzone:  { border:"1px dashed #2e2e2e", borderRadius:10, padding:"20px 16px", display:"flex", flexDirection:"column", alignItems:"center", gap:8, cursor:"pointer", background:"#0a0a0a" },
  dzActive:  { borderColor:"#f59e0b", background:"#f59e0b08" },
  thumbRow:  { display:"flex", gap:8, flexWrap:"wrap", marginTop:10 },
  thumb:     { width:72, height:72, objectFit:"cover", borderRadius:8, border:"1px solid #222", cursor:"pointer" },
  delBtn:    { position:"absolute", top:-6, right:-6, background:"#ef4444", border:"none", color:"#fff", width:18, height:18, borderRadius:"50%", cursor:"pointer", fontSize:13, lineHeight:"18px", textAlign:"center", padding:0 },
  calMsg:    { fontSize:13, color:"#666", padding:"10px 14px", background:"#0f0f0f", borderRadius:8, border:"1px solid #1e1e1e" },
  back:      { background:"transparent", border:"none", color:"#555", cursor:"pointer", fontSize:14, fontFamily:"inherit", marginBottom:20, padding:0 },
  infoBar:   { color:"#666", fontSize:13, marginBottom:16, padding:"10px 14px", background:"#0f0f0f", borderRadius:8, border:"1px solid #1a1a1a" },
  sublabel:  { fontSize:11, color:"#555", letterSpacing:".1em", textTransform:"uppercase" },
  payBox:    { background:"#0f0f0f", border:"1px solid #1a1a1a", borderRadius:10, padding:"14px 16px", marginBottom:20 },
  payItem:   { display:"flex", flexDirection:"column", gap:2 },
  payLabel:  { fontSize:10, color:"#555", letterSpacing:".08em", textTransform:"uppercase" },
  payVal:    { fontSize:13, color:"#f59e0b", fontFamily:"monospace" },
  msgCard:   { background:"#0f0f0f", border:"1px solid #1a1a1a", borderRadius:12, padding:18, marginBottom:14 },
  tagPill:   { fontSize:10, background:"#f59e0b10", color:"#f59e0b", border:"1px solid #f59e0b30", padding:"3px 8px", borderRadius:4, flexShrink:0, letterSpacing:".05em" },
  msgBody:   { background:"#080808", border:"1px solid #161616", borderRadius:8, padding:"12px 14px", fontSize:13, color:"#bbb", lineHeight:1.75, whiteSpace:"pre-wrap", marginBottom:10 },
  copyBtn:   { background:"transparent", border:"1px solid #252525", color:"#777", padding:"7px 16px", borderRadius:6, cursor:"pointer", fontSize:12, fontFamily:"inherit" },
  copyDone:  { background:"#10b98115", borderColor:"#10b981", color:"#10b981" },
  overlay:   { position:"fixed", inset:0, background:"rgba(0,0,0,0.78)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, padding:20 },
  modal:     { background:"#0f0f0f", border:"1px solid #252525", borderRadius:14, padding:30, maxWidth:360, width:"100%", textAlign:"center" },
  lbOverlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.93)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:300, cursor:"zoom-out" },
  lbImg:     { maxWidth:"90vw", maxHeight:"85vh", objectFit:"contain", borderRadius:10 },
  lbClose:   { position:"fixed", top:20, right:24, background:"transparent", border:"1px solid #444", color:"#fff", width:36, height:36, borderRadius:"50%", cursor:"pointer", fontSize:16 },
};
