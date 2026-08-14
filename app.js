const API=localStorage.getItem("STUDY_API_URL")||"http://localhost:3000";
const file=document.querySelector("#file"),go=document.querySelector("#go"),msg=document.querySelector("#msg");
file.onchange=()=>{go.disabled=!file.files.length;if(file.files.length)document.querySelector("#pick").textContent=file.files[0].name};
go.onclick=async()=>{
const f=file.files[0],fd=new FormData();fd.append("pdf",f);go.disabled=true;msg.textContent="⏳ جاري التحليل...";
try{const r=await fetch(API+"/api/analyze",{method:"POST",body:fd});const d=await r.json();if(!r.ok)throw Error(d.error||"فشل التحليل");render(d);msg.textContent="✅ تم";}catch(e){msg.textContent="❌ "+e.message}finally{go.disabled=false}};
function render(d){
document.querySelector("#results").hidden=false;document.querySelector("#name").textContent="📄 "+d.filename;
const sections=[
["summary","📌 الملخص",`<h2>📌 الملخص</h2>${paras(d.summary)}`],
["explanation","📚 الشرح",`<h2>📚 الشرح</h2>${paras(d.explanation)}`],
["ideas","⭐ أهم الأفكار",`<h2>⭐ أهم الأفكار</h2><ul>${(d.key_ideas||[]).map(x=>"<li>"+esc(x)+"</li>").join("")}</ul>`],
["questions","❓ الأسئلة",`<h2>❓ أسئلة المراجعة</h2>${(d.questions||[]).map((q,i)=>`<div class=item><b>${i+1}. ${esc(q.question)}</b><p>الإجابة: ${esc(q.answer)}</p></div>`).join("")}`],
["exam","📝 الامتحان",`<h2>📝 امتحان تجريبي</h2>${(d.exam||[]).map((q,i)=>`<div class=item><b>${i+1}. ${esc(q.question)}</b>${q.options.map((o,j)=>`<button class=opt data-j=${j} data-a=${q.answer} onclick=ans(this)>${esc(o)}</button>`).join("")}</div>`).join("")}`],
["flash","🧠 فلاش كارد",`<h2>🧠 فلاش كارد</h2>${(d.flashcards||[]).map((x,i)=>`<div class=item><b>${i+1}. ${esc(x.front)}</b><p>${esc(x.back)}</p></div>`).join("")}`],
["plan","🗓️ خطة المذاكرة",`<h2>🗓️ خطة المذاكرة</h2>${paras(d.study_plan)}`]
];
document.querySelector("#tabs").innerHTML=sections.map((s,i)=>`<button class="${i===0?"active":""}" onclick="tab('${s[0]}',this)">${s[1]}</button>`).join("");
document.querySelector("#content").innerHTML=sections.map((s,i)=>`<div id="${s[0]}" class="card" style="display:${i===0?"block":"none"}">${s[2]}</div>`).join("");
}
function tab(id,b){document.querySelectorAll("#tabs button").forEach(x=>x.classList.remove("active"));b.classList.add("active");document.querySelectorAll("#content .card").forEach(x=>x.style.display="none");document.getElementById(id).style.display="block"}
function ans(b){let p=b.parentElement,c=+b.dataset.a,j=+b.dataset.j;p.querySelectorAll(".opt").forEach(x=>x.disabled=true);p.querySelectorAll(".opt")[c].classList.add("good");if(j!==c)b.classList.add("bad")}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}
function paras(s){return String(s??"").split(/\n+/).filter(Boolean).map(x=>"<p>"+esc(x)+"</p>").join("")}