function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}})}
export async function onRequestGet({env}){let configs={};try{configs=await env.COMICS_IMAGES.get("homepage:featured-books","json")||{}}catch{}return json({configs})}
