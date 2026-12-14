// Gemini proxy for Rafiqi PWA. Keep API key as a Cloudflare Worker Secret.
export default {
 async fetch(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGIN || "*").split(",").map(x=>x.trim());
  const allowOrigin = allowed.includes("*") || allowed.includes(origin) ? origin || "*" : "null";
  const cors = {"Access-Control-Allow-Origin":allowOrigin,"Vary":"Origin","Access-Control-Allow-Methods":"POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
  if(request.method==="OPTIONS") return new Response("",{headers:cors});
  if(request.method!=="POST") return new Response("Method not allowed",{status:405,headers:cors});
  if(allowOrigin==="null") return Response.json({error:"Origin not allowed"},{status:403,headers:cors});
  try {
   if(!env.GEMINI_API_KEY) return Response.json({error:"Server key is missing"},{status:503,headers:cors});
   const {message="",image=null}=await request.json();
   if(!message && !image) return Response.json({error:"Empty message"},{status:400,headers:cors});
   const system = `أنت مساعد عربي ودود في تطبيق رفيقي. أجب بالعربية الواضحة. عند صورة الطعام: صف المكونات الظاهرة بحذر واذكر ما لا يمكن الجزم به، واقترح تنويعاً اختيارياً فقط. عند صورة جهاز رياضي: حلل الصورة بصرياً، صف شكل الجهاز وأجزائه الظاهرة، لا تخترع اسمه إذا لم تتأكد، واشرح الاستخدام العام الآمن ونقاط الانتباه، وانصح بطلب شرح المدرب في النادي. لا تقدم تشخيصاً طبياً أو خطط تقييد للطعام أو أهداف سعرات أو أحكاماً على الأجسام. لا تطلب صور أشخاص. كن حذراً من عدم اليقين.`;
   const parts=[{text:system+"\n\nرسالة المستخدم: "+message}];
   if(image){
    const match=String(image).match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    if(!match) return Response.json({error:"Unsupported image format"},{status:400,headers:cors});
    parts.push({inline_data:{mime_type:match[1],data:match[2]}});
   }
   const model=env.GEMINI_MODEL || "gemini-2.5-flash";
   const url=`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
   const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},body:JSON.stringify({contents:[{parts}],generationConfig:{temperature:0.55,maxOutputTokens:850}})});
   const j=await r.json();
   if(!r.ok) return Response.json({error:"Gemini request failed",providerStatus:r.status},{status:502,headers:cors});
   const reply=j.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"لم أتمكن من إنشاء رد.";
   return Response.json({reply},{headers:{...cors,"Content-Type":"application/json"}});
  } catch(e){return Response.json({error:"Bad request"},{status:400,headers:cors});}
 }
};
