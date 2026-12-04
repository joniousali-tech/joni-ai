import React,{useEffect,useRef,useState}from"react";
let localGeneratorPromise;
async function askLocal(messages,onStatus){
 if(!localGeneratorPromise){
  localGeneratorPromise=(async()=>{const {pipeline}=await import("@huggingface/transformers");const device=navigator.gpu?"webgpu":"wasm";return pipeline("text-generation","onnx-community/Qwen2.5-0.5B-Instruct",{device,dtype:"q4",progress_callback:(p)=>{if(p.status==="progress")onStatus?.(`دریافت مدل محلی: ${Math.round(p.progress||0)}٪`);else if(p.status==="downloading")onStatus?.("در حال دانلود مدل محلی...")}})})();
 }
 const generator=await localGeneratorPromise;onStatus?.("مدل محلی آماده شد؛ در حال پاسخ...");
 const recent=messages.slice(-8).map(m=>({role:m.role,content:m.content}));
 const result=await generator(recent,{max_new_tokens:420, do_sample:true, temperature:0.7});
 const output=result?.[0]?.generated_text;
 if(Array.isArray(output)){const last=output[output.length-1];return typeof last==="string"?last:last?.content||"پاسخی دریافت نشد.";}
 return typeof output==="string"?output:"پاسخی دریافت نشد.";
}

const starters=[["✦","ایده‌پردازی کن","برای یک کسب‌وکار اینترنتی ۵ ایده خلاقانه پیشنهاد بده."],["⌘","کدنویسی کن","یک نمونه کد حرفه‌ای برای ساخت صفحه فرود بنویس."],["◈","یاد بده","هوش مصنوعی مولد را ساده و با مثال توضیح بده."],["⌕","تحقیق کن","مزایا و معایب React را بررسی کن."]];
const makeChat=()=>({id:crypto.randomUUID(),title:"گفتگوی جدید",messages:[],updatedAt:Date.now()});
export default function App(){
 const[chats,setChats]=useState(()=>{try{const x=JSON.parse(localStorage.getItem("joni-chats")||"[]");return x.length?x:[makeChat()]}catch{return[makeChat()]}}),[active,setActive]=useState(""),[prompt,setPrompt]=useState(""),[busy,setBusy]=useState(false),[web,setWeb]=useState(false),[mode,setMode]=useState("hybrid"),[localStatus,setLocalStatus]=useState(""),[menu,setMenu]=useState(false),[notice,setNotice]=useState("");
 const bottom=useRef(null),input=useRef(null),file=useRef(null);
 useEffect(()=>{if(!active&&chats[0])setActive(chats[0].id)},[active,chats]);
 useEffect(()=>localStorage.setItem("joni-chats",JSON.stringify(chats)),[chats]);
 const chat=chats.find(c=>c.id===active)||chats[0],messages=chat?.messages||[];
 useEffect(()=>bottom.current?.scrollIntoView({behavior:"smooth"}),[messages,busy]);
 const update=(id,fn)=>setChats(old=>old.map(c=>c.id===id?fn(c):c));
 const newChat=()=>{const c=makeChat();setChats(old=>[c,...old]);setActive(c.id);setPrompt("");setMenu(false)};
 const send=async(text=prompt)=>{
  const q=text.trim();if(!q||busy||!chat)return;const id=chat.id,user={id:crypto.randomUUID(),role:"user",content:q,time:Date.now()},history=[...messages,user];
  update(id,c=>({...c,title:c.messages.length?c.title:q.slice(0,30),messages:history,updatedAt:Date.now()}));setPrompt("");setBusy(true);
  try{let answer="",source="";
   if(mode!=="local"){try{const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.map(({role,content})=>({role,content})),webSearch:web})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"سرویس ابری در دسترس نیست.");answer=d.answer;source="ابری";}catch(cloudError){if(mode==="cloud")throw cloudError;setLocalStatus("سرویس ابری در دسترس نبود؛ انتقال به مدل محلی...");}}
   if(!answer){answer=await askLocal(history,setLocalStatus);source="محلی";}
   update(id,c=>({...c,messages:[...c.messages,{id:crypto.randomUUID(),role:"assistant",content:answer||"پاسخی دریافت نشد.",source,time:Date.now()}],updatedAt:Date.now()}));setLocalStatus("");
  }catch(e){update(id,c=>({...c,messages:[...c.messages,{id:crypto.randomUUID(),role:"assistant",content:"مشکل در دریافت پاسخ: "+e.message,error:true,time:Date.now()}]}));setLocalStatus("")}
  finally{setBusy(false);input.current?.focus()}
 };
 const notify=t=>{setNotice(t);setTimeout(()=>setNotice(""),2600)};
 const remove=(id,e)=>{e.stopPropagation();const rest=chats.filter(c=>c.id!==id),next=rest.length?rest:[makeChat()];setChats(next);if(active===id)setActive(next[0].id)};
 const attach=f=>{if(!f)return;if(f.size>5*1024*1024)return notify("حجم فایل باید کمتر از ۵ مگابایت باشد.");if(!f.type.startsWith("image/"))return notify("فعلاً فقط تصویر قابل انتخاب است؛ تحلیل فایل در فاز بعد اضافه می‌شود.");notify("پیوست تصویر در فاز دوم به مدل متصل می‌شود.");};
 const copy=async s=>{try{await navigator.clipboard.writeText(s);notify("متن کپی شد")}catch{notify("کپی انجام نشد")}};
 return <div className="shell" dir="rtl">
  <aside className={"sidebar "+(menu?"open":"")}><div className="brand"><div className="mark">J</div><div><b>JONI <i>AI</i></b><small>YOUR INTELLIGENT SPACE</small></div><button className="close" onClick={()=>setMenu(false)}>×</button></div>
   <button className="new" onClick={newChat}>＋ گفتگوی جدید</button><div className="label">فضای کاری</div>
   <nav><button className="nav active">◉　دستیار هوشمند</button><button className="nav" onClick={()=>notify("تحلیل فایل در فاز دوم اضافه می‌شود.")}>▧　تحلیل فایل <em>به‌زودی</em></button><button className="nav" onClick={()=>notify("آزمایشگاه تصویر در فاز بعد اضافه می‌شود.")}>✧　آزمایشگاه تصویر <em>به‌زودی</em></button><button className="nav" onClick={()=>notify("دستیار کدنویسی در فاز بعد توسعه می‌یابد.")}>⌘　دستیار کدنویسی <em>به‌زودی</em></button></nav>
   <div className="label history-label">گفتگوهای اخیر</div><div className="history">{[...chats].sort((a,b)=>b.updatedAt-a.updatedAt).map(c=><button className={"history-item "+(c.id===active?"chosen":"")} key={c.id} onClick={()=>{setActive(c.id);setMenu(false)}}><span>•</span><b>{c.title}</b><i onClick={e=>remove(c.id,e)}>×</i></button>)}</div>
   <div className="profile"><div className="avatar">J</div><div><b>کاربر JONI</b><small>نسخه آزمایشی</small></div></div>
  </aside>
  {menu&&<button className="scrim" onClick={()=>setMenu(false)}/>}
  <main><header><div className="head-left"><button className="hamb" onClick={()=>setMenu(!menu)}>☰</button><span className="green"></span><b>JONI AI</b><small>آنلاین</small></div><div className="head-right"><span>حالت</span><select value={mode} onChange={e=>setMode(e.target.value)}><option value="hybrid">ترکیبی رایگان</option><option value="cloud">ابری رایگان</option><option value="local">محلی روی دستگاه</option></select><button className="plus" onClick={newChat}>＋</button></div></header>
   <section className={"conversation "+(messages.length?"filled":"")}>{!messages.length?<div className="welcome"><div className="orb"><span>J</span></div><div className="eyebrow">نسل جدید دستیار هوشمند</div><h1>سلام، من <strong>JONI AI</strong> هستم</h1><p>ایده‌هات رو به واقعیت تبدیل کنیم.<br/>هر چیزی می‌خوای بپرس؛ از یادگیری تا خلق کردن.</p><div className="cards">{starters.map(([icon,title,txt])=><button key={title} onClick={()=>send(txt)}><span>{icon}</span><b>{title}</b><small>{txt}</small></button>)}</div></div>:<div className="messages">{messages.map(m=><article className={"message "+m.role} key={m.id}><div className={"bubble-avatar "+m.role}>{m.role==="user"?"ش":"J"}</div><div className="msg-body"><div className="meta"><b>{m.role==="user"?"شما":"JONI AI"}</b><time>{new Date(m.time).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"})}</time></div><div className={"bubble "+(m.error?"error":"")}>{m.content}</div>{m.role==="assistant"&&m.source&&<small className="source-tag">پاسخ از حالت {m.source}</small>}{m.role==="assistant"&&<button className="copy" onClick={()=>copy(m.content)}>▢ کپی پاسخ</button>}</div></article>)}{busy&&<article className="message assistant"><div className="bubble-avatar assistant">J</div><div className="msg-body"><div className="meta"><b>JONI AI</b><time>در حال فکر کردن...</time></div><div className="bubble typing">●　●　●</div></div></article>}<div ref={bottom}/></div>}</section>
   <footer><div className="tools"><label className={web?"enabled":""}><input type="checkbox" checked={web} onChange={e=>setWeb(e.target.checked)}/> ⌕ جست‌وجوی وب</label><span>⌑ {mode==="local"?"پردازش روی دستگاه":mode==="cloud"?"سهمیه ابری رایگان":"ابری + محلی"}</span></div><div className="composer"><button onClick={()=>file.current?.click()}>＋</button><input ref={file} type="file" hidden accept="image/*" onChange={e=>attach(e.target.files?.[0])}/><textarea ref={input} rows="1" value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}}} placeholder="پیامت رو برای JONI بنویس..."/><button className="send" disabled={!prompt.trim()||busy} onClick={()=>send()}>➤</button></div><div className="footnote">{localStatus||"حالت محلی ممکن است بار اول چندصد مگابایت مدل دانلود کند؛ پاسخ‌ها روی دستگاه پردازش می‌شوند."}　JONI AI ممکن است اشتباه کند.</div></footer>
  </main>{notice&&<div className="toast">{notice}<button onClick={()=>setNotice("")}>×</button></div>}
 </div>
}
