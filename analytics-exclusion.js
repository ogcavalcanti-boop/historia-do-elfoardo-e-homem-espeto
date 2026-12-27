/* Cloudflare Web Analytics: não medir sessões da conta CEO.
   A medição só é carregada depois de consultar a sessão Supabase. */
(async function(){
  const OWNER_EMAIL = "og.cavalcanti@gmail.com";
  const BEACON_TOKEN = "f2e525b187aa45eaa3d4f9db5ee873e1";
  function loadScript(src){
    return new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src=src;
      script.onload=resolve;
      script.onerror=reject;
      document.head.appendChild(script);
    });
  }
  try{
    if(!window.supabase?.createClient){
      await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
    }
    if(!window.SELO_AUTH_CONFIG){
      await loadScript("/auth-config.js");
    }
    const config=window.SELO_AUTH_CONFIG||{};
    if(!config.url||!config.anonKey||!window.supabase?.createClient)return;
    const client=window.supabase.createClient(config.url,config.anonKey,{
      auth:{persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}
    });
    const {data,error}=await client.auth.getSession();
    if(error)return;
    const email=String(data?.session?.user?.email||"").trim().toLowerCase();
    if(email===OWNER_EMAIL)return;
    const beacon=document.createElement("script");
    beacon.type="module";
    beacon.src="https://static.cloudflareinsights.com/beacon.min.js";
    beacon.setAttribute("data-cf-beacon",JSON.stringify({token:BEACON_TOKEN}));
    document.head.appendChild(beacon);
  }catch(error){
    // Falha fechada: se não for possível confirmar a sessão, não registrar a visita.
    console.warn("Cloudflare Web Analytics não carregado: não foi possível validar a sessão.");
  }
})();
