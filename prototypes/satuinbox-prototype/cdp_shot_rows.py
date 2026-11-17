import json,subprocess,time,os,base64,socket,tempfile,urllib.request,websocket
CHROME=r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ROOT=os.getcwd()
INDEX="file:///"+os.path.join(ROOT,"index.html").replace("\\","/")
PORT=9334;W,H=1440,980
prof=tempfile.mkdtemp(prefix="cdp-")
p=subprocess.Popen([CHROME,"--headless=new",f"--remote-debugging-port={PORT}","--remote-allow-origins=*",f"--window-size={W},{H}",f"--user-data-dir={prof}","--no-first-run","--disable-gpu",INDEX],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
for _ in range(200):
    try:socket.create_connection(("127.0.0.1",PORT),0.3).close();break
    except OSError:time.sleep(0.1)
time.sleep(1.5)
tabs=json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json"))
ws=websocket.create_connection(next(t["webSocketDebuggerUrl"] for t in tabs if t["type"]=="page"),max_size=None)
i=[0]
def cmd(m,**pp):
    i[0]+=1;ws.send(json.dumps({"id":i[0],"method":m,"params":pp}))
    while True:
        r=json.loads(ws.recv())
        if r.get("id")==i[0]:return r.get("result",{})
cmd("Page.enable");cmd("Runtime.enable");time.sleep(1)
cmd("Page.navigate",url=INDEX);time.sleep(2.5)
login=r"""(function(){var u=document.querySelector('.auth-card input[type=text],.auth-card input:not([type=password]):not([type=checkbox])');var p=document.querySelector('.auth-card input[type=password]');if(!u||!p)return'no form';function s(e,v){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}s(u,'dany');s(p,'***REDACTED***');var b=[].find.call(document.querySelectorAll('.auth-card button,.auth-card .btn'),x=>/log ?in|masuk/i.test(x.textContent));if(b){b.click();return'ok';}return'nobtn';})()"""
cmd("Runtime.evaluate",expression=login,returnByValue=True);time.sleep(2)
cmd("Page.navigate",url=INDEX+"#/conversation");time.sleep(3.5)
cmd("Emulation.setDeviceMetricsOverride",width=W,height=H,deviceScaleFactor=1,mobile=False);time.sleep(0.5)
cmd("Runtime.evaluate",expression="(function(){try{currentFilter='all';fStatus='open';renderConvList();return 1}catch(e){return 'err '+e}})()",returnByValue=True)
time.sleep(1)
n=cmd("Runtime.evaluate",expression="document.querySelectorAll('#convListBody .conv-row').length",returnByValue=True).get("result",{}).get("value")
print("rows:",n)
d=cmd("Page.captureScreenshot",format="png").get("data")
open("../../figma-exports/proto-conv-rows.png","wb").write(base64.b64decode(d));print("saved rows png")
ws.close();p.terminate()
