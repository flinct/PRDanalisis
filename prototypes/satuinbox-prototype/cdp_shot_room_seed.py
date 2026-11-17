import json,subprocess,time,os,base64,socket,tempfile,urllib.request,websocket
CHROME=r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ROOT=os.getcwd()
INDEX="file:///"+os.path.join(ROOT,"index.html").replace("\\","/")
PORT=9337;W,H=1440,980
prof=tempfile.mkdtemp(prefix="cdp-")  # fresh profile = empty localStorage = fresh seed
p=subprocess.Popen([CHROME,"--headless=new",f"--remote-debugging-port={PORT}","--remote-allow-origins=*",f"--window-size={W},{H}",f"--user-data-dir={prof}","--no-first-run","--disable-gpu",INDEX],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
for _ in range(200):
    try:socket.create_connection(("127.0.0.1",PORT),0.3).close();break
    except OSError:time.sleep(0.1)
time.sleep(1.5)
ws=websocket.create_connection(next(t["webSocketDebuggerUrl"] for t in json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json")) if t["type"]=="page"),max_size=None)
i=[0]
def ev(e):
    i[0]+=1;ws.send(json.dumps({"id":i[0],"method":"Runtime.evaluate","params":{"expression":e,"returnByValue":True}}))
    while True:
        r=json.loads(ws.recv())
        if r.get("id")==i[0]:return r.get("result",{}).get("result",{}).get("value")
def nav(u):
    i[0]+=1;ws.send(json.dumps({"id":i[0],"method":"Page.navigate","params":{"url":u}}))
    while True:
        r=json.loads(ws.recv())
        if r.get("id")==i[0]:return
ws.send(json.dumps({"id":1,"method":"Page.enable"}));ws.recv()
ws.send(json.dumps({"id":2,"method":"Emulation.setDeviceMetricsOverride","params":{"width":W,"height":H,"deviceScaleFactor":1,"mobile":False}}));ws.recv()
nav(INDEX);time.sleep(2.5)
print("SEED_VERSION in page:",ev("window.SEED_VERSION"))
ev(r"""(function(){var a=document.querySelector('.auth-card input[type=text],.auth-card input:not([type=password]):not([type=checkbox])');var b=document.querySelector('.auth-card input[type=password]');function s(e,v){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}));}s(a,'dany');s(b,'***REDACTED***');var x=[].find.call(document.querySelectorAll('.auth-card button'),y=>/log ?in/i.test(y.textContent));if(x)x.click();})()""")
time.sleep(2)
nav(INDEX+"#/conversation");time.sleep(3)
# Click Yosep Danny purely from seed (no manual thread inject). Ensure visible via 'all' filter first.
print("click:",ev(r"""(function(){try{
  currentFilter='all';fStatus='open';renderConvList();
  // cv1 = Yosep Danny
  selectConv('cv1');
  var msgs=(DB.threads['cv1']||[]);
  var hasVoice=msgs.some(m=>m.voice), hasContact=msgs.some(m=>m.contact);
  return 'ok voice='+hasVoice+' contact='+hasContact+' msgs='+msgs.length;
}catch(e){return 'err '+e}})()"""))
time.sleep(1.2)
d=None
i[0]+=1;ws.send(json.dumps({"id":i[0],"method":"Page.captureScreenshot","params":{"format":"png"}}))
while True:
    r=json.loads(ws.recv())
    if r.get("id")==i[0]:d=r.get("result",{}).get("data");break
open("../../figma-exports/proto-room-seed.png","wb").write(base64.b64decode(d));print("saved proto-room-seed.png")
ws.close();p.terminate()
