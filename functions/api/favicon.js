export async function onRequestGet({env}){
  if(!env.COMICS_IMAGES)return new Response("Not found",{status:404});
  const listed=await env.COMICS_IMAGES.list({prefix:"img:",limit:1000});
  const logo=(listed.keys||[]).filter(x=>x.metadata?.imageType==="brand-logo").sort((a,b)=>String(b.metadata?.createdAt||"").localeCompare(String(a.metadata?.createdAt||"")))[0];
  if(!logo)return new Response("Not found",{status:404});
  const stored=await env.COMICS_IMAGES.getWithMetadata(logo.name,"arrayBuffer");
  const type=stored?.metadata?.contentType||"application/octet-stream";
  if(!stored?.value||!["image/webp","image/png","image/jpeg"].includes(type))return new Response("Not found",{status:404});
  return new Response(stored.value,{headers:{"Content-Type":type,"X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=86400, stale-while-revalidate=604800"}});
}