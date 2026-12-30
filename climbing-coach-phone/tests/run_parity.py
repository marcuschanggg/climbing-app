"""Checks the phone rules against the laptop app in Edge. Needs: pip install selenium"""
import os, subprocess, tempfile
import sys,json,threading,http.server,functools
from selenium import webdriver
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(here)
cases=os.path.join(tempfile.mkdtemp(),"cases.json"); subprocess.run([sys.executable,os.path.join(here,"make_cases.py"),cases],check=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def translate_path(s,p): return cases if p=="/cases.json" else super().translate_path(p)
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
o=webdriver.EdgeOptions();o.add_argument("--headless=new");d=webdriver.Edge(options=o)
d.get(f"http://127.0.0.1:{srv.server_port}/fonts/archivo-LICENSE.txt")
r=d.execute_async_script("""
const done=arguments[0];(async()=>{const m={...await import('/js/rules.js')};
m.gateStatus=(...a)=>m.gate(...a)[0];
const same=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<1e-9:a&&b&&typeof a==='object'?Object.keys(b).length===Object.keys(a).length&&Object.keys(b).every(k=>same(a[k],b[k])):(a===b||(typeof a==='boolean'&&a==b));
const cs=await(await fetch('/cases.json')).json(),n={},bad=[];
for(const x of cs){const g=m[x.fn](...x.args);n[x.fn]=(n[x.fn]||0)+1;if(!same(g,x.want))bad.push([x.fn,x.args,g,x.want]);}
return {n,bad:bad.length,first:bad.slice(0,3)};})().then(done,e=>done(String(e.stack)))""")
d.quit();print(json.dumps(r)[:3000]);sys.exit(0 if isinstance(r,dict) and r["bad"]==0 else 1)
