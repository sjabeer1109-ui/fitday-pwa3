const KEY="rafiqi_v3";const today=()=>new Date().toISOString().slice(0,10);
const blank=()=>({days:{},meals:[],gear:[],activities:[],chat:[],place:"home",planOffset:0,habitChecks:{}});
let db=load(),foodImage=null,gearImage=null,timer=null,totalSecs=90,remaining=90;
function load(){
 try{
  const current=localStorage.getItem(KEY);
  if(current) return {...blank(),...JSON.parse(current)};
  // One-time migration from the previous v2 app so existing logs are not lost.
  const previous=localStorage.getItem("rafiqi_v2");
  if(previous){
   const old=JSON.parse(previous);
   const migrated={...blank(),days:old.days||{},activities:old.activities||[],chat:old.chat||[],
    gear:(old.equipment||[]).map((name,i)=>({id:Date.now()+i,name:String(name),note:"تم نقله من قائمة الأجهزة القديمة",image:"",date:today()})),
    meals:(old.meals||[]).map((m,i)=>({id:Date.now()+i,name:m.name||"وجبة سابقة",note:m.note||"",image:"",date:m.date||today()})),
    planOffset:old.planOffset||0};
   return migrated;
  }
  return blank();
 }catch{return blank()}
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));render()}catch(e){toast("مساحة التخزين ممتلئة. صدّر نسخة أو احذف صوراً قديمة.")}}
function dkey(n=0){let d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function day(k=today()){if(!db.days[k])db.days[k]={water:0,steps:"",sleep:"",note:""};return db.days[k]}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(s){let t=document.querySelector("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300)}
function show(id){document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("active",x.id===id));document.querySelectorAll(".navitem").forEach(x=>x.classList.toggle("active",x.dataset.tab===id));if(id==="home")drawCharts();window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll(".navitem").forEach(b=>b.onclick=()=>show(b.dataset.tab));
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>show(b.dataset.go));
document.querySelector("#todayLabel").textContent=new Date().toLocaleDateString("ar-JO",{weekday:"long",day:"numeric",month:"long"});
const motivations=["خطوة صغيرة تكفي اليوم.","اهتم بنفسك بالطريقة التي تناسب يومك.","الاستمرارية تعني العودة بلطف، لا الكمال.","خذ الأمور خطوة بخطوة. أنت تبني روتينك بطريقتك."];
document.querySelector("#motivation").textContent=motivations[new Date().getDay()%motivations.length];

function render(){
 const x=day(), checks=db.habitChecks[today()]||[false,false,false];
 document.querySelector("#homeSteps").textContent=x.steps||"—";
 document.querySelector("#homeWater").textContent=x.water;
 document.querySelector("#homeSleep").textContent=x.sleep?x.sleep+" س":"—";
 document.querySelector("#waterCount").textContent=x.water;
 document.querySelector("#homeHabits").textContent=checks.filter(Boolean).length+"/3";
 document.querySelector("#stepsInput").value=x.steps;
 document.querySelector("#sleepInput").value=x.sleep;
 document.querySelector("#dayNote").value=x.note;
 document.querySelector("#weekSummary").textContent=`${db.meals.filter(v=>v.date>=dkey(-6)).length} وجبات مسجلة · ${db.activities.filter(v=>v.date>=dkey(-6)).length} أنشطة · ${db.gear.length} أجهزة محفوظة.`;
 document.querySelector("#mealCount").textContent=db.meals.length+" وجبة";
 document.querySelector("#gearCount").textContent=db.gear.length+" جهاز";
 document.querySelector("#habitChecks").innerHTML=["شربت الماء خلال اليوم","أخذت استراحة أو تحركت","خصصت وقتاً للراحة"].map((s,i)=>`<label class="checkrow"><input type="checkbox" data-habit="${i}" ${checks[i]?"checked":""}>${s}</label>`).join("");
 renderGallery();renderPlan();renderChat();drawCharts();
}
function addWater(n){day().water=Math.max(0,Math.min(40,day().water+n));save()}
document.querySelector("#quickWater").onclick=()=>addWater(1);
document.querySelector("#waterPlus").onclick=()=>addWater(1);
document.querySelector("#waterMinus").onclick=()=>addWater(-1);
document.querySelector("#saveHabits").onclick=()=>{let x=day();x.steps=document.querySelector("#stepsInput").value;x.sleep=document.querySelector("#sleepInput").value;x.note=document.querySelector("#dayNote").value;save();toast("تم حفظ بيانات اليوم")};
document.querySelector("#habitChecks").addEventListener("change",e=>{let i=e.target.dataset.habit;if(i===undefined)return;let a=db.habitChecks[today()]||[false,false,false];a[+i]=e.target.checked;db.habitChecks[today()]=a;save()});

function compress(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=reject;r.onload=()=>{const im=new Image();im.onerror=reject;im.onload=()=>{let max=1050,scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext("2d").drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL("image/jpeg",.78))};im.src=r.result};r.readAsDataURL(file)})}
function preview(which,data){let el=document.querySelector(which==="food"?"#foodPreview":"#gearPreview");el.innerHTML=`<img src="${data}" alt="معاينة الصورة">`;el.classList.remove("hidden")}
document.querySelector("#foodFile").onchange=async e=>{let f=e.target.files[0];if(!f)return;if(!f.type.startsWith("image/"))return toast("اختر صورة");try{foodImage=await compress(f);preview("food",foodImage);document.querySelector("#analyzeFood").disabled=false;document.querySelector("#saveFood").disabled=false;toast("الصورة جاهزة")}catch{toast("تعذر قراءة الصورة")}e.target.value=""};
document.querySelector("#gearFile").onchange=async e=>{let f=e.target.files[0];if(!f)return;if(!f.type.startsWith("image/"))return toast("اختر صورة");try{gearImage=await compress(f);preview("gear",gearImage);document.querySelector("#saveGear").disabled=false;toast("الصورة جاهزة")}catch{toast("تعذر قراءة الصورة")}e.target.value=""};

async function callAI(message,image){let endpoint=localStorage.getItem("rafiqi_worker_url");if(!endpoint)throw new Error("NO_ENDPOINT");let res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,image})});if(!res.ok)throw new Error("HTTP_"+res.status);let data=await res.json();if(!data.reply)throw new Error("NO_REPLY");return data.reply}
document.querySelector("#analyzeFood").onclick=async()=>{if(!foodImage)return;let b=document.querySelector("#analyzeFood");b.disabled=true;b.textContent="جارٍ تحليل الصورة...";let note=document.querySelector("#foodNote").value;try{let r=await callAI("حلل صورة الطعام فقط: صف المكونات الظاهرة بحذر، اذكر ما لا تستطيع الجزم به، واقترح إضافة متنوعة اختيارية. لا تحسب سعرات ولا تصدر أحكاماً. ملاحظة المستخدم: "+note,foodImage);let box=document.querySelector("#foodResult");box.textContent=r;box.classList.remove("hidden")}catch(e){toast(e.message==="NO_ENDPOINT"?"فعّل اتصال Gemini من صفحة المساعد أولاً":"تعذر التحليل. تحقق من اتصال Gemini.");}finally{b.disabled=false;b.textContent="✨ حلّل الصورة بالذكاء الاصطناعي"}};
document.querySelector("#saveFood").onclick=()=>{if(!foodImage)return;db.meals.unshift({id:Date.now(),name:document.querySelector("#foodName").value.trim()||"وجبة بدون اسم",note:document.querySelector("#foodNote").value.trim(),image:foodImage,date:today()});foodImage=null;document.querySelector("#foodPreview").classList.add("hidden");document.querySelector("#foodName").value="";document.querySelector("#foodNote").value="";document.querySelector("#foodResult").classList.add("hidden");document.querySelector("#analyzeFood").disabled=true;document.querySelector("#saveFood").disabled=true;save();toast("حُفظت الوجبة مع صورتها")};

document.querySelector("#saveGear").onclick=()=>{if(!gearImage)return;db.gear.unshift({id:Date.now(),name:document.querySelector("#gearName").value.trim()||"جهاز غير معروف",note:document.querySelector("#gearNote").value.trim(),image:gearImage,date:today()});gearImage=null;document.querySelector("#gearPreview").classList.add("hidden");document.querySelector("#gearName").value="";document.querySelector("#gearNote").value="";document.querySelector("#saveGear").disabled=true;save();toast("تم حفظ صورة الجهاز")};
function renderGallery(){
 let meals=document.querySelector("#mealGallery"),gear=document.querySelector("#gearGallery");
 meals.className="gallery"+(db.meals.length?"":" empty");meals.innerHTML=db.meals.length?db.meals.map(m=>`<article class="photo-card">${m.image?`<img src="${m.image}" alt="صورة وجبة">`:`<div class="photo-placeholder">🗂️</div>`}<div class="photo-info"><b>${esc(m.name)}</b><p>${esc(m.note||"بدون ملاحظات")} · ${esc(m.date)}</p><div class="photo-actions"><button class="secondary" data-meal-del="${m.id}">حذف</button></div></div></article>`).join(""):"ستظهر صور وجباتك المحفوظة هنا.";
 gear.className="gallery"+(db.gear.length?"":" empty");gear.innerHTML=db.gear.length?db.gear.map(g=>`<article class="photo-card">${g.image?`<img src="${g.image}" alt="صورة جهاز">`:`<div class="photo-placeholder">🏋️</div>`}<div class="photo-info"><b>${esc(g.name)}</b><p>${esc(g.note||"بدون ملاحظات")}</p><div class="photo-actions"><button class="primary" data-gear-ask="${g.id}">عرّفني عليه</button><button class="secondary" data-gear-del="${g.id}">حذف</button></div></div></article>`).join(""):"لم تضف أجهزة بعد.";
}
document.querySelector("#mealGallery").onclick=e=>{let b=e.target.closest("[data-meal-del]");if(b){db.meals=db.meals.filter(m=>m.id!==+b.dataset.mealDel);save()}};
document.querySelector("#gearGallery").onclick=e=>{let ask=e.target.closest("[data-gear-ask]"),del=e.target.closest("[data-gear-del]");if(del){db.gear=db.gear.filter(g=>g.id!==+del.dataset.gearDel);save()}if(ask){let g=db.gear.find(x=>x.id===+ask.dataset.gearAsk);if(g){show("coach");sendWithImage("اعتمد على صورة الجهاز المحفوظة. صف ما تراه، وما التمرين الذي قد يُستخدم له، واشرح إعداداً عاماً آمناً ونقاط الانتباه. لا تفترض الاسم إذا لم تكن متأكداً. ملاحظاتي: "+g.note,g.image)}}};

const plans={
 home:[["اليوم 1","حركة منزلية مريحة","10–20 دقيقة حسب الرغبة"],["اليوم 2","راحة أو تمدد لطيف","استمع لجسمك"],["اليوم 3","نشاط تحبه داخل البيت","موسيقى أو حركة خفيفة"],["اليوم 4","راحة واستعادة النشاط","لا حاجة للتعويض"],["اليوم 5","حركة متنوعة","اختر ما يناسبك"],["اليوم 6","مشي اختياري أو نشاط عائلي","حسب الوقت"],["اليوم 7","راحة ومراجعة الأسبوع","حضّر أسبوعك بهدوء"]],
 gym:[["اليوم 1","تعرف على أجهزة النادي","اطلب شرح المدرب"],["اليوم 2","راحة أو حركة خفيفة","استعادة النشاط"],["اليوم 3","تمارين أجهزة بإشراف","ابدأ بتعلم التقنية"],["اليوم 4","راحة","النوم والاستشفاء"],["اليوم 5","نشاط تختاره","بشدة مريحة"],["اليوم 6","حركة خفيفة أو راحة","حسب جدولك"],["اليوم 7","راحة ومراجعة","خطط للأسبوع القادم"]]
};
function renderPlan(){let p=plans[db.place]||plans.home;document.querySelector("#planTitle").textContent=db.place==="home"?"خطة البيت":"خطة النادي";document.querySelector("#planDesc").textContent=db.place==="home"?"أفكار مرنة للحركة في المنزل دون الحاجة إلى معدات.":"تعرف على الأجهزة واطلب من مدرب النادي شرح الإعداد الصحيح قبل استخدامها.";document.querySelector("#planCards").innerHTML=p.map((x,i)=>{let n=(i+db.planOffset)%7;return `<div class="plan-day"><span class="daynum">اليوم ${n+1}</span><div><b>${x[1]}</b><small>${x[2]}</small></div><span>✦</span></div>`}).join("");document.querySelectorAll("[data-place]").forEach(b=>b.classList.toggle("active",b.dataset.place===db.place))}
document.querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>{db.place=b.dataset.place;save()});
document.querySelector("#missedDay").onclick=()=>{db.planOffset=(db.planOffset+1)%7;save();document.querySelector("#planMsg").textContent="تم تحريك ترتيب الخطة. لا تحتاج إلى تعويض يوم فاتك."};
document.querySelector("#resetWeek").onclick=()=>{db.planOffset=0;save();document.querySelector("#planMsg").textContent="عادت الخطة إلى ترتيبها."};
document.querySelector("#saveActivity").onclick=()=>{let name=document.querySelector("#activityName").value.trim();if(!name)return toast("اكتب نوع النشاط");db.activities.unshift({name,minutes:Number(document.querySelector("#activityMinutes").value)||0,date:today()});document.querySelector("#activityName").value="";document.querySelector("#activityMinutes").value="";save();toast("تم تسجيل النشاط")};

function setTimer(n){totalSecs=n;remaining=n;updateTimer();document.querySelectorAll("[data-secs]").forEach(b=>b.classList.toggle("active",+b.dataset.secs===n))}
function updateTimer(){document.querySelector("#timer").textContent=`${String(Math.floor(remaining/60)).padStart(2,"0")}:${String(remaining%60).padStart(2,"0")}`;document.querySelector("#timerBar").style.width=(remaining/totalSecs*100)+"%"}
document.querySelector("#timerStart").onclick=()=>{if(timer)return;timer=setInterval(()=>{remaining--;updateTimer();if(remaining<=0){clearInterval(timer);timer=null;toast("انتهى وقت الاستراحة");}},1000)};
document.querySelector("#timerPause").onclick=()=>{clearInterval(timer);timer=null};
document.querySelector("#timerReset").onclick=()=>{clearInterval(timer);timer=null;remaining=totalSecs;updateTimer()};
document.querySelectorAll("[data-secs]").forEach(b=>b.onclick=()=>{clearInterval(timer);timer=null;setTimer(+b.dataset.secs)});

function localReply(msg){if(/سافر|نادي|فاتني|مزدحم/.test(msg))return "ولا يهمك. خلينا نختار خطوة بسيطة تناسب ظروفك الحالية، ولا تحتاج إلى تعويض الأيام الماضية.";if(/وجبة|طعام|أكل/.test(msg))return "يمكننا وصف مكونات الوجبة واقتراح تنويع اختياري. أرفق صورة من صفحة الوجبات ليكون الكلام أدق.";return "شكراً لمشاركتك. ما الخطوة الصغيرة التي تجعل يومك أسهل؟ أستطيع مساعدتك في ترتيب العادات والنشاط والوجبات بشكل مرن."}
function renderChat(){let l=document.querySelector("#chatLog");l.innerHTML=db.chat.map(m=>`<div class="bubble ${m.role==="user"?"user":"bot"}">${esc(m.text)}</div>`).join("");l.scrollTop=l.scrollHeight}
async function sendWithImage(msg,image){db.chat.push({role:"user",text:msg+" [صورة محفوظة مرفقة]"});renderChat();let answer;try{answer=await callAI(msg,image)}catch(e){answer=e.message==="NO_ENDPOINT"?"لم يتم إعداد Gemini بعد. افتح إعداد الاتصال وأضف رابط Worker.":"تعذر الاتصال بالذكاء الاصطناعي. تحقق من الرابط وإعداد الخادم."}db.chat.push({role:"assistant",text:answer});save()}
async function send(){let input=document.querySelector("#chatInput"),msg=input.value.trim();if(!msg)return;input.value="";db.chat.push({role:"user",text:msg});renderChat();let answer;try{answer=await callAI(msg,null)}catch(e){answer=e.message==="NO_ENDPOINT"?localReply(msg):"تعذر الاتصال حالياً. "+localReply(msg)}db.chat.push({role:"assistant",text:answer});save()}
document.querySelector("#sendChat").onclick=send;
document.querySelector("#chatInput").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}};
document.querySelectorAll("[data-prompt]").forEach(b=>b.onclick=()=>{document.querySelector("#chatInput").value=b.dataset.prompt;send()});
document.querySelector("#openSettings").onclick=()=>{document.querySelector("#aiSettings").open=true;document.querySelector("#aiSettings").scrollIntoView({behavior:"smooth"})};
document.querySelector("#workerUrl").value=localStorage.getItem("rafiqi_worker_url")||"";
document.querySelector("#saveWorker").onclick=()=>{let u=document.querySelector("#workerUrl").value.trim();if(u&&!/^https:\/\/.+/.test(u))return toast("الرابط يجب أن يبدأ بـ https://");localStorage.setItem("rafiqi_worker_url",u);updateAIStatus();toast(u?"تم حفظ رابط الاتصال":"تم إيقاف الاتصال")};
function updateAIStatus(){let active=!!localStorage.getItem("rafiqi_worker_url"),s=document.querySelector("#aiStatus");s.textContent=active?"رابط الخادم محفوظ":"المساعد المحلي";s.className="status "+(active?"ready":"manual")}
updateAIStatus();

const guides={
 apple:`<h2>ربط Apple Health</h2><ol><li>افتح تطبيق <b>الصحة (Health)</b> على iPhone.</li><li>من صورة الحساب راجع «التطبيقات والخدمات» وصلاحيات مشاركة البيانات.</li><li>حالياً رفيقي يعمل كموقع PWA، ولا يستطيع قراءة قاعدة Apple Health مباشرة من Safari.</li><li>إذا أردت نقل بياناتك الآن، أدخل الخطوات والنوم يدوياً في صفحة «عاداتك».</li><li>للمزامنة التلقائية نحتاج لاحقاً تطبيق iOS أصلياً يستخدم HealthKit، مع شاشة موافقة واضحة لكل نوع بيانات.</li></ol><p class="hint">لا يوجد زر سحري داخل موقع ويب يمنح صلاحية HealthKit. لن نعرضه كمتصل قبل بناء التكامل الأصلي.</p>`,
 fitbit:`<h2>ربط Fitbit</h2><ol><li>تأكد أن بيانات الساعة تظهر أولاً في تطبيق Fitbit الرسمي.</li><li>المزامنة مع موقع رفيقي تحتاج تطبيق Fitbit Developer وتسجيل OAuth 2.0 وخادماً يحفظ رموز الوصول بأمان.</li><li>لا ترسل كلمة مرور Fitbit إلى رفيقي ولا تضعها في صفحة الموقع.</li><li>هذه النسخة تعرض دليل الإعداد فقط؛ لا يوجد اتصال Fitbit فعلي مفعّل بعد.</li><li>يمكنك حالياً تسجيل الخطوات يدوياً إلى أن نبني التكامل ونختبره.</li></ol><p class="hint">عند تنفيذ الربط سنطلب أقل صلاحيات لازمة، وستتمكن من فصل الحساب.</p>`,
 huawei:`<h2>ربط Huawei Health</h2><ol><li>افتح Huawei Health وتأكد من مزامنة الساعة معه.</li><li>التكامل الرسمي يعتمد على Huawei Health Kit وشروط المطور وتطبيق/خادم وسيط، وليس مجرد رابط موقع.</li><li>تحقق من طراز الساعة وإصدار التطبيق والمنطقة المدعومة قبل بدء التكامل.</li><li>هذه النسخة لا تقرأ بيانات Huawei تلقائياً بعد؛ يمكنك إدخال ملخص الخطوات والنوم يدوياً.</li><li>لا تشارك بيانات تسجيل الدخول أو رموز التحقق مع أي جهة.</li></ol><p class="hint">إذا ثبت أن الساعة Fitbit وليست Huawei، استخدم دليل Fitbit بدلاً من هذا الدليل.</p>`
};
document.querySelectorAll("[data-guide]").forEach(b=>b.onclick=()=>{document.querySelector("#guideContent").innerHTML=guides[b.dataset.guide];document.querySelector("#deviceGuide").classList.remove("hidden");document.querySelector("#deviceGuide").scrollIntoView({behavior:"smooth"})});
document.querySelector("#closeGuide").onclick=()=>document.querySelector("#deviceGuide").classList.add("hidden");

function drawOne(id,vals){let c=document.getElementById(id),ctx=c.getContext("2d"),w=c.clientWidth||300,h=118,dpr=window.devicePixelRatio||1;c.width=w*dpr;c.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);let max=Math.max(4,...vals)*1.15,base=h-20,pad=8,gap=(w-16)/7;vals.forEach((v,i)=>{let bh=(v/max)*(base-pad);ctx.fillStyle="#2b4053";ctx.fillRect(8+i*gap,base-bh,Math.max(8,gap-7),bh);ctx.fillStyle="#a7e9cc";ctx.font="9px sans-serif";ctx.textAlign="center";ctx.fillText(v?String(v):"–",8+i*gap+Math.max(8,gap-7)/2,Math.max(10,base-bh-4));ctx.fillStyle="#8fa3b8";ctx.fillText(["س","ح","ن","ث","ر","خ","ج"][i],8+i*gap+Math.max(8,gap-7)/2,h-3)})}
function drawCharts(){if(!document.querySelector("#home"))return;let ks=Array.from({length:7},(_,i)=>dkey(i-6));drawOne("waterChart",ks.map(k=>day(k).water));drawOne("sleepChart",ks.map(k=>Number(day(k).sleep)||0));drawOne("activityChart",ks.map(k=>db.activities.filter(a=>a.date===k).length))}
function exportData(){let a=document.createElement("a"),u=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:"application/json"}));a.href=u;a.download="rafiqi-backup-"+today()+".json";a.click();URL.revokeObjectURL(u)}
["export","export2"].forEach(id=>document.querySelector("#"+id).onclick=exportData);
document.querySelector("#importFile").onchange=async e=>{try{let o=JSON.parse(await e.target.files[0].text());if(!o.days||!Array.isArray(o.meals)||!Array.isArray(o.gear))throw 0;db={...blank(),...o};save();toast("تم استيراد النسخة")}catch{toast("ملف النسخة غير صالح")}e.target.value=""};
document.querySelector("#clearAll").onclick=()=>{if(confirm("هل تريد حذف كل بياناتك وصورك المحفوظة من هذا المتصفح؟")){db=blank();save();toast("تم حذف البيانات")}};
render();
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
window.addEventListener("resize",drawCharts);
(function syncFromAppleShortcut() {
  const params = new URLSearchParams(window.location.search);
  const steps = params.get("steps");
  const sleep = params.get("sleep");
  if (!steps && !sleep) return;
  const x = day();
  if (steps) x.steps = String(Math.round(Number(steps)));
  if (sleep) x.sleep = String(Number(sleep).toFixed(1));
  save();
  window.history.replaceState({}, document.title, window.location.pathname);
  toast(`تمت مزامنة: الخطوات (${x.steps || "—"}) · النوم (${x.sleep || "—"} س)`);
})();

