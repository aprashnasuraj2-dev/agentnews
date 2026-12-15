export async function onRequest(context) {
  const incoming=new URL(context.request.url);
  const target=new URL(incoming.pathname+incoming.search,'https://agentnews.internal');
  const headers=new Headers(context.request.headers);
  headers.set('x-aalochak-public-origin','https://aalochak-ai.pages.dev');
  const request=new Request(target,{method:context.request.method,headers,body:['GET','HEAD'].includes(context.request.method)?undefined:context.request.body,redirect:'manual'});
  return context.env.BACKEND.fetch(request);
}
