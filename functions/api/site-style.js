function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}})}
export async function onRequestGet({env}){let raw=await env.COMICS_IMAGES.get('site-style:config');let data={pages:{}};if(raw){try{data=JSON.parse(raw)}catch{}}return json(data)}
