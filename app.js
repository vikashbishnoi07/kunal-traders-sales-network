const KEY='kt_sales_network_v1';
let db=JSON.parse(localStorage.getItem(KEY)||'null')||{shops:[],visits:[],followups:[],salespeople:[]};
const save=()=>{localStorage.setItem(KEY,JSON.stringify(db));renderAll()};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=()=>new Date().toISOString().slice(0,10);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
const shop=id=>db.shops.find(x=>x.id===id);
const person=id=>db.salespeople.find(x=>x.id===id);
function money(n){return '₹'+Number(n||0).toLocaleString('en-IN')}
document.querySelectorAll('.nav-btn').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));document.getElementById(b.dataset.page).classList.add('active');renderAll()});
document.getElementById('exportBtn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download='kunal-traders-backup.json';a.click()};
document.getElementById('importFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{db=JSON.parse(r.result);save();alert('Imported successfully')}catch{alert('Invalid backup file')}};r.readAsText(f)};
document.getElementById('shopSearch').oninput=renderShops;
document.getElementById('shopStatus').onchange=renderShops;

function renderAll(){renderDashboard();renderShops();renderVisits();renderFollowups();renderSalespeople()}
function renderDashboard(){
 document.getElementById('todayLabel').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const tv=db.visits.filter(v=>v.date===today()).length, due=db.followups.filter(f=>f.date<=today()&&f.status!=='Done').length, hot=db.shops.filter(s=>s.status==='Hot').length;
 document.getElementById('stats').innerHTML=[['Visits today',tv],['Total shops',db.shops.length],['Hot leads',hot],['Follow-ups due',due]].map(x=>`<div class="card"><div class="label">${x[0]}</div><div class="value">${x[1]}</div></div>`).join('');
 const visits=db.visits.filter(v=>v.date===today()).slice(-8).reverse();
 document.getElementById('todayVisits').innerHTML=visits.length?`<div class="mini-list">${visits.map(v=>`<div class="mini-row"><span>${esc(shop(v.shopId)?.name||'Unknown')}</span><strong>${esc(v.outcome)}</strong></div>`).join('')}</div>`:'<div class="empty">No visits recorded today.</div>';
 const fs=db.followups.filter(f=>f.date<=today()&&f.status!=='Done').slice(0,8);
 document.getElementById('dueFollowups').innerHTML=fs.length?`<div class="mini-list">${fs.map(f=>`<div class="mini-row"><span>${esc(shop(f.shopId)?.name||'Unknown')}<br><small>${esc(f.date)}</small></span><button class="action" onclick="completeFollowup('${f.id}')">Done</button></div>`).join('')}</div>`:'<div class="empty">No follow-ups due.</div>';
}
function renderShops(){
 const q=(document.getElementById('shopSearch').value||'').toLowerCase(), st=document.getElementById('shopStatus').value;
 const rows=db.shops.filter(s=>(!q||[s.name,s.owner,s.phone,s.area].join(' ').toLowerCase().includes(q))&&(!st||s.status===st));
 document.getElementById('shopsTable').innerHTML=rows.map(s=>`<tr><td><strong>${esc(s.name)}</strong><br><small>${esc(s.category||'')}</small></td><td>${esc(s.owner)}</td><td>${esc(s.area)}</td><td>${esc(s.phone)}</td><td><span class="badge ${s.status?.toLowerCase()}">${esc(s.status)}</span></td><td>${esc(s.lastVisit||'-')}</td><td>${esc(s.nextFollowup||'-')}</td><td><button class="action" onclick="openVisitModal('${s.id}')">Visit</button> <button class="action" onclick="editShop('${s.id}')">Edit</button></td></tr>`).join('')||`<tr><td colspan="8" class="empty">No shops found.</td></tr>`;
}
function renderVisits(){
 const t=db.visits.filter(v=>v.date===today()).length, total=db.visits.length;
 document.getElementById('visitStats').innerHTML=[['Today',t],['All visits',total],['This month',db.visits.filter(v=>v.date.slice(0,7)===today().slice(0,7)).length],['Target',20]].map(x=>`<div class="card"><div class="label">${x[0]}</div><div class="value">${x[1]}</div></div>`).join('');
 document.getElementById('visitsTable').innerHTML=db.visits.slice().reverse().map(v=>`<tr><td>${esc(v.date)}</td><td>${esc(shop(v.shopId)?.name||'Unknown')}</td><td>${esc(person(v.salespersonId)?.name||'Admin')}</td><td>${esc(v.outcome)}</td><td>${esc(v.notes)}</td></tr>`).join('')||`<tr><td colspan="5" class="empty">No visits recorded.</td></tr>`;
}
function renderFollowups(){
 document.getElementById('followupsTable').innerHTML=db.followups.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(f=>`<tr><td>${esc(f.date)}</td><td>${esc(shop(f.shopId)?.name||'Unknown')}</td><td>${esc(f.type)}</td><td><span class="badge ${f.status==='Done'?'done':''}">${esc(f.status)}</span></td><td>${esc(f.notes)}</td><td>${f.status!=='Done'?`<button class="action" onclick="completeFollowup('${f.id}')">Done</button>`:''}</td></tr>`).join('')||`<tr><td colspan="6" class="empty">No follow-ups.</td></tr>`;
}
function renderSalespeople(){
 document.getElementById('salespersonCards').innerHTML=db.salespeople.map(p=>{const count=db.visits.filter(v=>v.salespersonId===p.id&&v.date===today()).length;return `<div class="card"><h3>${esc(p.name)}</h3><p>${esc(p.area||'No territory')}</p><div class="label">Today's visits: ${count}/${p.target||20}</div><div class="progress"><i style="width:${Math.min(100,count/(p.target||20)*100)}%"></i></div></div>`}).join('')||'<div class="panel">No salespeople yet. Add your first salesperson.</div>';
}
function openModal(html){document.getElementById('modalContent').innerHTML=html;document.getElementById('modal').classList.remove('hidden')}
function closeModal(){document.getElementById('modal').classList.add('hidden')}
function openShopModal(id=''){
 const s=id?shop(id):{};
 openModal(`<h2>${id?'Edit':'Add'} Shop</h2><form id="shopForm"><div class="form-grid">
 <div class="form-group"><label>Shop name*</label><input name="name" required value="${esc(s.name)}"></div>
 <div class="form-group"><label>Owner</label><input name="owner" value="${esc(s.owner)}"></div>
 <div class="form-group"><label>Mobile / WhatsApp</label><input name="phone" value="${esc(s.phone)}"></div>
 <div class="form-group"><label>Area / Market</label><input name="area" value="${esc(s.area)}"></div>
 <div class="form-group"><label>Category</label><input name="category" placeholder="Stationery, gift, footwear..." value="${esc(s.category)}"></div>
 <div class="form-group"><label>Status</label><select name="status">${['Hot','Interested','Later','Not relevant'].map(x=>`<option ${s.status===x?'selected':''}>${x}</option>`).join('')}</select></div>
 <div class="form-group full"><label>Notes</label><textarea name="notes">${esc(s.notes)}</textarea></div></div>
 <div class="form-actions"><button type="button" class="secondary" onclick="closeModal()">Cancel</button><button class="primary">Save Shop</button></div></form>`);
 document.getElementById('shopForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(id)Object.assign(s,d);else db.shops.push({id:uid(),...d,lastVisit:'',nextFollowup:''});save();closeModal()}
}
function editShop(id){openShopModal(id)}
function openVisitModal(shopId=''){
 const shops=db.shops.map(s=>`<option value="${s.id}" ${s.id===shopId?'selected':''}>${esc(s.name)} — ${esc(s.area)}</option>`).join('');
 const people=db.salespeople.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
 openModal(`<h2>Record Visit</h2><form id="visitForm"><div class="form-grid">
 <div class="form-group full"><label>Shop*</label><select name="shopId" required>${shops||'<option>No shops available</option>'}</select></div>
 <div class="form-group"><label>Salesperson</label><select name="salespersonId"><option value="">Admin / Owner</option>${people}</select></div>
 <div class="form-group"><label>Outcome</label><select name="outcome"><option>Interested</option><option>Order received</option><option>Quotation requested</option><option>Follow-up needed</option><option>Not interested</option></select></div>
 <div class="form-group full"><label>Notes</label><textarea name="notes" placeholder="Products, rates, objections, next action..."></textarea></div>
 </div><div class="form-actions"><button type="button" class="secondary" onclick="closeModal()">Cancel</button><button class="primary">Save Visit</button></div></form>`);
 document.getElementById('visitForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));db.visits.push({id:uid(),date:today(),...d});const s=shop(d.shopId);if(s)s.lastVisit=today();save();closeModal()}
}
function openFollowupModal(){
 const shops=db.shops.map(s=>`<option value="${s.id}">${esc(s.name)} — ${esc(s.area)}</option>`).join('');
 openModal(`<h2>Add Follow-up</h2><form id="followForm"><div class="form-grid"><div class="form-group full"><label>Shop*</label><select name="shopId" required>${shops}</select></div><div class="form-group"><label>Date*</label><input type="date" name="date" required value="${today()}"></div><div class="form-group"><label>Type</label><select name="type"><option>Call</option><option>Visit</option><option>WhatsApp</option><option>Payment</option></select></div><div class="form-group full"><label>Notes</label><textarea name="notes"></textarea></div></div><div class="form-actions"><button type="button" class="secondary" onclick="closeModal()">Cancel</button><button class="primary">Save</button></div></form>`);
 document.getElementById('followForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.id=uid();d.status='Pending';db.followups.push(d);const s=shop(d.shopId);if(s)s.nextFollowup=d.date;save();closeModal()}
}
function completeFollowup(id){const f=db.followups.find(x=>x.id===id);if(f)f.status='Done';save()}
function openSalespersonModal(){
 openModal(`<h2>Add Salesperson</h2><form id="spForm"><div class="form-grid"><div class="form-group"><label>Name*</label><input name="name" required></div><div class="form-group"><label>Phone</label><input name="phone"></div><div class="form-group"><label>Territory</label><input name="area" placeholder="Jodhpur East"></div><div class="form-group"><label>Daily target</label><input type="number" name="target" value="20"></div></div><div class="form-actions"><button type="button" class="secondary" onclick="closeModal()">Cancel</button><button class="primary">Save</button></div></form>`);
 document.getElementById('spForm').onsubmit=e=>{e.preventDefault();db.salespeople.push({id:uid(),...Object.fromEntries(new FormData(e.target))});save();closeModal()}
}
renderAll();
