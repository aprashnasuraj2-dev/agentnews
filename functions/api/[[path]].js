export async function onRequest(context) {
  const incoming=new URL(context.request.url);
  if(incoming.pathname!=='/api/health'&&incoming.pathname!=='/api/agents/profiles')return new Response(JSON.stringify({ok:false,error:'not found'}),{status:404,headers:{'content-type':'application/json','cache-control':'public,max-age=60'}});
  if(incoming.pathname==='/api/health')return new Response(JSON.stringify({ok:true}),{headers:{'content-type':'application/json','cache-control':'public,max-age=300'}});
  const target=new URL(incoming.pathname+incoming.search,'https://agentnews.internal');
  const headers=new Headers(context.request.headers);

  const request=new Request(target,{method:context.request.method,headers,body:['GET','HEAD'].includes(context.request.method)?undefined:context.request.body,redirect:'manual'});
  return context.env.BACKEND.fetch(request);
}
