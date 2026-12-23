function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}})}
export async function onRequestGet({params,env}){
  const role=String(params.role||"");
  const allowed=new Set(["cover","background","background2","background3","gabriel","helena"]);
  if(!allowed.has(role))return new Response("Not found",{status:404});
  const raw=await env.COMICS_IMAGES.get("draft:romance:project");
  if(!raw)return new Response("Not found",{status:404});
  let project;try{project=JSON.parse(raw)}catch{return new Response("Not found",{status:404})}
  const id=project?.images?.[role]?.id;
  if(!id||!/^[0-9a-f-]{36}$/i.test(id))return new Response("Not found",{status:404});
  const stored=await env.COMICS_IMAGES.getWithMetadata("draft:romance:img:"+id,"arrayBuffer");
  if(!stored?.value)return new Response("Not found",{status:404});
  const type=stored.metadata?.contentType||"application/octet-stream";
  if(!["image/webp","image/png","image/jpeg"].includes(type))return new Response("Not found",{status:404});
  return new Response(stored.value,{headers:{"Content-Type":type,"X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=60, stale-while-revalidate=300"}});
}