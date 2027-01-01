import express from "express";
import { fileURLToPath } from "node:url";

export function pilot() {
  const root=fileURLToPath(new URL("../dist/public/",import.meta.url));
  const app = express();
  app.disable("x-powered-by");
  app.use((req,res,next)=>{
    res.set({
      "Cache-Control":"no-store",
      "Referrer-Policy":"no-referrer",
      "X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
      "Permissions-Policy":"geolocation=(), microphone=(), camera=()"
    });
    if (!["127.0.0.1","localhost"].includes(req.hostname) || ["forwarded","x-forwarded-host","x-forwarded-for","x-real-ip"].some(h=>req.get(h))) return res.sendStatus(403);
    if (!["GET","HEAD"].includes(req.method)) return res.status(405).set("Allow","GET, HEAD").end();
    if (!/^\/(?:index\.html|help-card\.txt|favicon\.svg|assets\/[\w.-]+\.(?:js|css|woff2))?$/.test(req.originalUrl)) return res.sendStatus(404);
    next();
  });
  app.use(express.static(root,{redirect:false,cacheControl:false}));
  app.use((_req,res)=>res.sendStatus(404));
  return app;
}
