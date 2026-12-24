function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=60, stale-while-revalidate=300"}})}
export async function onRequestGet({env}){let seals={};try{seals=JSON.parse(await env.COMICS_IMAGES.get("reader-seals:config")||"{}")}catch{}return json({seals})}
