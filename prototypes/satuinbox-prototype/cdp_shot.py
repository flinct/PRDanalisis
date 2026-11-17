#!/usr/bin/env python
"""Capture conversation page screenshot via Chrome CDP (seeds login first)."""
import json, subprocess, time, os, sys, urllib.request, base64, socket, tempfile
import websocket

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ROOT = os.path.dirname(os.path.abspath(__file__))
INDEX = "file:///" + os.path.join(ROOT, "index.html").replace("\\", "/")
PORT = 9333
WIDTH, HEIGHT = 1440, 980
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..", "..", "figma-exports", "proto-conv.png")

profile = tempfile.mkdtemp(prefix="chrome-cdp-")
proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}",
    "--remote-allow-origins=*", f"--window-size={WIDTH},{HEIGHT}",
    f"--user-data-dir={profile}", "--no-first-run", "--disable-gpu", INDEX],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def wait_port(p, t=20):
    for _ in range(t*10):
        try:
            socket.create_connection(("127.0.0.1", p), 0.3).close(); return True
        except OSError: time.sleep(0.1)
    return False
wait_port(PORT)
time.sleep(1.5)

tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json"))
ws_url = next(t["webSocketDebuggerUrl"] for t in tabs if t["type"]=="page")
ws = websocket.create_connection(ws_url, max_size=None)
_id = [0]
def cmd(method, **params):
    _id[0]+=1; mid=_id[0]
    ws.send(json.dumps({"id":mid,"method":method,"params":params}))
    while True:
        m=json.loads(ws.recv())
        if m.get("id")==mid: return m.get("result",{})

cmd("Page.enable"); cmd("Runtime.enable")
time.sleep(1)
cmd("Page.navigate", url=INDEX)
time.sleep(2.5)
# Drive the real login form (README creds: dany / ***REDACTED***)
login_js = r"""(function(){
  var u=document.querySelector('.auth-card input[type=text],.auth-card input:not([type=password]):not([type=checkbox])');
  var p=document.querySelector('.auth-card input[type=password]');
  if(!u||!p) return 'no form';
  function setv(el,v){var d=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;d.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
  setv(u,'dany'); setv(p,'***REDACTED***');
  var btn=[].find.call(document.querySelectorAll('.auth-card button,.auth-card .btn'),b=>/log ?in|masuk/i.test(b.textContent));
  if(btn){btn.click();return 'submitted';}
  var f=document.querySelector('.auth-card form'); if(f){f.requestSubmit?f.requestSubmit():f.submit();return 'form-submit';}
  return 'no btn';
})()"""
print("login:", cmd("Runtime.evaluate", expression=login_js, returnByValue=True).get("result",{}).get("value"))
time.sleep=getattr(time,'sleep'); time.sleep(2)
cmd("Page.navigate", url=INDEX+"#/conversation")
time.sleep(3.5)
cmd("Emulation.setDeviceMetricsOverride", width=WIDTH, height=HEIGHT, deviceScaleFactor=1, mobile=False)
time.sleep(1)
hash_now = cmd("Runtime.evaluate", expression="location.hash", returnByValue=True).get("result",{}).get("value")
cur = cmd("Runtime.evaluate", expression="(JSON.parse(localStorage.getItem('satui_proto_data'))||{}).currentUser?.name||'none'", returnByValue=True).get("result",{}).get("value")
has_list = cmd("Runtime.evaluate", expression="getComputedStyle(document.querySelector('.conv-layout')||document.body).display", returnByValue=True).get("result",{}).get("value")
login_vis = cmd("Runtime.evaluate", expression="!!document.querySelector('.auth-card')", returnByValue=True).get("result",{}).get("value")
print("hash:", hash_now, "| currentUser:", cur, "| conv display:", has_list, "| auth-card present:", login_vis)
res = cmd("Page.captureScreenshot", format="png")
data = res.get("data")
if data:
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT,"wb").write(base64.b64decode(data))
    print("saved:", os.path.abspath(OUT), os.path.getsize(OUT), "bytes")
else:
    print("NO screenshot data")
ws.close(); proc.terminate()
