import OpenAI from "openai";
const SYSTEM = "تو JONI AI هستی؛ دستیار چندمنظوره دقیق و مودب. به زبان کاربر پاسخ بده. اگر پاسخ را نمی‌دانی شفاف بگو و اطلاعات نساز. کدها را خوانا ارائه کن.";
export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST") return res.status(405).json({error:"فقط POST مجاز است."});
  if(!process.env.OPENAI_API_KEY) return res.status(503).json({error:"کلید API روی سرور تنظیم نشده است؛ README را ببین."});
  try{
    const {messages,model,webSearch}=req.body||{};
    if(!Array.isArray(messages)||!messages.length) return res.status(400).json({error:"پیام معتبر نیست."});
    const input=messages.slice(-16).map(m=>({role:m.role==="assistant"?"assistant":"user",content:String(m.content||"").slice(0,12000)})).filter(m=>m.content.trim());
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const response=await client.responses.create({
      model:typeof model==="string"&&/^[\w.-]{2,80}$/.test(model)?model:(process.env.OPENAI_MODEL||"gpt-6.2-sol"),
      instructions:SYSTEM,input,
      ...(webSearch?{tools:[{type:"web_search"}]}:{}),max_output_tokens:1800
    });
    return res.status(200).json({answer:response.output_text||"پاسخی دریافت نشد."});
  }catch(e){
    console.error("JONI API:",e?.message||e);
    return res.status(e?.status===429?429:500).json({error:e?.status===429?"محدودیت یا اعتبار API اجازه این درخواست را نداد.":"ارتباط با موتور هوش مصنوعی ناموفق بود؛ تنظیمات API را بررسی کن."});
  }
}
