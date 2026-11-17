import json,subprocess,time,os,base64,socket,tempfile,urllib.request,websocket
CHROME=r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ROOT=os.getcwd()
INDEX="file:///"+os.path.join(ROOT,"index.html").replace("\\","/")
PORT=9335;W,H=1440,980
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
def ev(e):return cmd("Runtime.evaluate",expression=e,returnByValue=True).get("result",{}).get("value")
cmd("Page.enable");cmd("Runtime.enable");time.sleep(1)
cmd("Page.navigate",url=INDEX);time.sleep(2.5)
ev(r"""(function(){var u=document.querySelector('.auth-card input[type=text],.auth-card input:not([type=password]):not([type=checkbox])');var p=document.querySelector('.auth-card input[type=password]');function s(e,v){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}s(u,'dany');s(p,'***REDACTED***');var b=[].find.call(document.querySelectorAll('.auth-card button,.auth-card .btn'),x=>/log ?in|masuk/i.test(x.textContent));if(b)b.click();return'ok';})()""")
time.sleep(2)
cmd("Page.navigate",url=INDEX+"#/conversation");time.sleep(3.5)
cmd("Emulation.setDeviceMetricsOverride",width=W,height=H,deviceScaleFactor=1,mobile=False);time.sleep(0.5)
# Pick first conv (any), then inject a demo thread matching img 1 and re-render
setup=r"""(function(){
  try{
    currentFilter='all';fStatus='open';renderConvList();
    var c=DB.conversations.find(x=>!x.isGroup);
    if(!c)return 'no conv';
    // inject demo thread (Figma img1 shapes)
    DB.threads[c.id]=[
      {id:'d0',dateSep:'15:00'},
      {dir:'out',text:'Baik, saya cek dulu status pengiriman Anda melalui sistem kami. Mohon tunggu sebentar ya. 🙏',time:'15.00',read:true,sender:'Bruno Fernandez'},
      {dir:'out',text:'Terima kasih sudah menunggu. Berdasarkan data kami, paket Anda sudah diterima oleh Rina pada tanggal 3 Oktober 2025, sekitar pukul 14:30.\n\nApakah anda mengenal nama tersebut?',time:'15.00',read:true,sender:'Bruno Fernandez'},
      {dir:'in',text:'Hmm, sepertinya bukan penghuni di alamat saya. Bisa dibantu ditelusuri ya?',time:'15.00',sender:'Brian Wakwaw',senderPhone:'+62 812-3456-7890'},
      {dir:'out',text:'Tentu, saya bantu tindak lanjut ke tim logistik kami untuk pengecekan lebih lanjut.\n\nSaya juga akan membuat tiket laporan agar kasus ini bisa dipantau.',time:'15.00',read:true,sender:'Bruno Fernandez'},
      {dir:'in',voice:'0.12',time:'15.00',sender:'Brian Wakwaw',senderPhone:'+62 812-3456-7890'},
      {dir:'out',contact:{name:'Jasper Hargrove'},time:'15.00',read:true,sender:'Bruno Fernandez'}
    ];
    selectConv(c.id);
    return 'ok '+c.id;
  }catch(e){return 'err '+e}
})()"""
print("setup:",ev(setup))
time.sleep(1.2)
d=cmd("Page.captureScreenshot",format="png").get("data")
open("../../figma-exports/proto-room.png","wb").write(base64.b64decode(d));print("saved room png")
ws.close();p.terminate()
