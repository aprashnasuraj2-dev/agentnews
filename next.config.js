/** @type {import('next').NextConfig} */
const dev=process.env.NODE_ENV!=='production';
const policy=["default-src 'self'","script-src 'self' 'unsafe-inline'"+(dev?" 'unsafe-eval'":""),"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self'","connect-src 'self'"+(dev?" ws: wss:":""),"worker-src 'self'","object-src 'none'","base-uri 'self'","frame-ancestors 'none'","form-action 'self'"].join('; ');
const pages=process.env.PAGES_EXPORT==='1';
const config={reactStrictMode:true,poweredByHeader:false,images:{unoptimized:true},...(pages?{output:'export',trailingSlash:true}:{async headers(){return [{source:'/:path*',headers:[{key:'Content-Security-Policy',value:policy},{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Frame-Options',value:'DENY'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}]},{source:'/sw.js',headers:[{key:'Cache-Control',value:'no-cache, no-store, must-revalidate'},{key:'Service-Worker-Allowed',value:'/'}]}]}})};
module.exports=config;
