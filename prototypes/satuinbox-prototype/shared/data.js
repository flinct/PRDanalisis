/* === SatuInbox Dummy Data Store === */
// ponytail: flat object, localStorage-backed for CRUD persistence. Reset = clear localStorage.

const STORE_KEY='satui_proto_data';
const SEED_VERSION='2026-11-11-02'; // bump to force-refresh cached seed after data changes
window.SEED_VERSION=SEED_VERSION;

function loadStore(){
  try{const d=localStorage.getItem(STORE_KEY);if(d)return JSON.parse(d)}catch(e){}
  return null;
}
function saveStore(){localStorage.setItem(STORE_KEY,JSON.stringify(DB))}

// Default seed data
const SEED={
  // Auth
  currentUser:null,
  users:[
    {id:'u1',name:'Dany Christian',username:'dany',email:'dany@satuinbox.id',password:'***REDACTED***',role:'admin',initials:'DC',org:'PT Satu Inbox'},
    {id:'u2',name:'Naftal Yunior',username:'naftal',email:'naftal@satuinbox.id',password:'***REDACTED***',role:'agent',initials:'NY',org:'PT Satu Inbox'},
    {id:'u3',name:'Sari Dewi',username:'sari',email:'sari@satuinbox.id',password:'***REDACTED***',role:'spv',initials:'SD',org:'PT Satu Inbox'},
  ],

  // Teams
  teams:[
    {id:'t1',name:'Tim Support A',members:['u1','u2']},
    {id:'t2',name:'Tim Support B',members:['u3']},
  ],

  // Agents (members with capacity)
  agents:[
    {id:'u1',name:'Dany Christian',initials:'DC',role:'admin',teamId:'t1',currentConv:18,maxConv:25,status:'online'},
    {id:'u2',name:'Naftal Yunior',initials:'NY',role:'agent',teamId:'t1',currentConv:30,maxConv:30,status:'online'},
    {id:'u3',name:'Sari Dewi',initials:'SD',role:'spv',teamId:'t2',currentConv:25,maxConv:25,status:'busy'},
    {id:'u4',name:'Agung Darmawan',initials:'AD',role:'agent',teamId:'t1',currentConv:12,maxConv:20,status:'online'},
    {id:'u5',name:'Lisa Permata',initials:'LP',role:'agent',teamId:'t2',currentConv:8,maxConv:15,status:'offline'},
    {id:'unknown',name:'PIC Unknown',initials:'?',role:'pool',teamId:null,currentConv:0,maxConv:0,status:'offline'},
  ],

  // Contacts
  contacts:[
    {id:'c1',name:'Yosep Danny',phone:'+6289655057778',channel:'whatsapp-web',tags:['VIP'],lastActive:'2026-09-19T14:52:00',email:'yosep.danny@mail.com',location:'Bandung, Indonesia',os:'Windows 11',browser:'Chrome'},
    {id:'c2',name:'Rina Marlina',phone:'+6281234567890',channel:'whatsapp-api',tags:['Pelanggan'],lastActive:'2026-09-18T10:14:00'},
    {id:'c3',name:'Toko Kirana',phone:'+628119876543',channel:'whatsapp-api',tags:['Merchant'],lastActive:'2026-09-19T11:02:00'},
    {id:'c4',name:'Budi Santoso',phone:'+6285612345678',channel:'whatsapp-api',tags:['Pelanggan'],lastActive:'2026-09-17T09:30:00'},
    {id:'c5',name:'Ani Lestari',phone:'+6287890123456',channel:'whatsapp-web',tags:['VIP','Pelanggan'],lastActive:'2026-09-19T15:10:00'},
    {id:'c6',name:'Rani Wijaya',phone:'+6281345678901',channel:'whatsapp-api',tags:['Pelanggan'],lastActive:'2026-09-19T11:25:00'},
    {id:'c7',name:'Siti Rahma',phone:'+6282198765432',channel:'whatsapp-api',tags:['Pelanggan'],lastActive:'2026-09-18T16:40:00'},
    {id:'c8',name:'Hendra Kurniawan',phone:'+6285234567890',channel:'whatsapp-web',tags:['Merchant'],lastActive:'2026-09-16T14:20:00'},
  ],

  // Channels (inbox by channel) — visible to all roles
  channels:[
    {id:'widget',title:'Widget',icon:'💬',count:0,connected:false},
    {id:'whatsapp-api',title:'WhatsApp API',icon:'🟢',count:3},
    {id:'whatsapp-web',title:'WhatsApp Web',icon:'💻',count:5,connected:false},
    {id:'instagram',title:'Instagram',icon:'📷',count:1},
    {id:'ig-comments',title:'IG Comments',icon:'💭',count:0},
    {id:'email',title:'Email',icon:'✉️',count:0},
  ],

  // ponytail: team channel accounts for reconnect — dummy data for prototype
  teamChannels:[
    {id:'tc1',teamId:'t1',platform:'widget',name:'Widget Baru',phone:'-',status:'active'},
  ],

  // ponytail: WA API message templates (active, broadcast-ready)
  templates:[
    {id:'tpl1',name:'welcome_message',language:'id',status:'APPROVED',category:'UTILITY',body:'Halo {{1}}, terima kasih telah menghubungi kami. Ada yang bisa kami bantu?',buttons:[{type:'QUICK_REPLY',text:'Lihat Produk'},{type:'QUICK_REPLY',text:'Hubungi Agent'}],created:'2026-08-01'},
    {id:'tpl2',name:'order_confirmation',language:'id',status:'APPROVED',category:'UTILITY',body:'Pesanan Anda #{{1}} sudah dikonfirmasi. Total: {{2}}. Estimasi pengiriman: {{3}} hari kerja.',buttons:[{type:'QUICK_REPLY',text:'Lacak Pesanan'}],created:'2026-08-10'},
    {id:'tpl3',name:'shipping_update',language:'id',status:'APPROVED',category:'UTILITY',body:'Pesanan #{{1}} sedang dalam pengiriman. No. Resi: {{2}}. Kurir: {{3}}.',buttons:[{type:'URL',text:'Lacak',url:'https://track.example.com/{{2}}'}],created:'2026-08-15'},
    {id:'tpl4',name:'promo_bulanan',language:'id',status:'APPROVED',category:'MARKETING',body:'🎉 Promo spesial bulan ini! Dapatkan diskon {{1}} untuk semua produk. Gunakan kode: {{2}}. Berlaku hingga {{3}}.',buttons:[{type:'URL',text:'Belanja Sekarang',url:'https://shop.example.com/promo'}],created:'2026-09-01'},
    {id:'tpl5',name:'feedback_request',language:'id',status:'APPROVED',category:'UTILITY',body:'Hi {{1}}, bagaimana pengalaman Anda dengan pesanan #{{2}}? Kami sangat menghargai feedback Anda.',buttons:[{type:'QUICK_REPLY',text:'⭐⭐⭐⭐⭐'},{type:'QUICK_REPLY',text:'Berikan Saran'}],created:'2026-09-05'},
    {id:'tpl6',name:'payment_reminder',language:'id',status:'APPROVED',category:'UTILITY',body:'Reminder: Pembayaran untuk pesanan #{{1}} sebesar {{2}} belum diterima. Silakan selesaikan pembayaran sebelum {{3}}.',buttons:[{type:'URL',text:'Bayar Sekarang',url:'https://pay.example.com/{{1}}'}],created:'2026-09-10'},
  ],

  // Cost simulation config (per-chat monthly cap for WA API)
  costConfig:{
    capPerChat:50000, // Rp 50.000 per chat per bulan
    alertEnabled:true,
    blockOnExceed:false, // true = block sending when cap exceeded
  },


  // Team inboxes — visible to all; "+ Buat Tim" button only spv/admin
  teams:[
    {id:'t1',title:'Tim Support',color:'#4f46e5',icon:'🎧',count:6},
    {id:'t2',title:'Tim Sales',color:'#16a34a',icon:'💰',count:2},
    {id:'t3',title:'Tim Billing',color:'#ea580c',icon:'🧾',count:1},
  ],

  // Conversations
  conversations:[
    {id:'cv1',contactId:'c1',channel:'whatsapp-api',status:'open',assignee:'u1',teamId:'t1',section:'personal',unread:0,pinned:true,lastMsg:'Kalau sudah kirim tolong infokan resinya.',lastTime:'2026-09-19T14:52:00'},
    {id:'cv2',contactId:'c5',channel:'whatsapp-web',status:'open',assignee:'u1',teamId:'t1',section:'personal',unread:4,pinned:false,lastMsg:'Kak, order #8875 sudah sampai belum?',lastTime:'2026-09-19T15:10:00'},
    {id:'cv3',contactId:'c4',channel:'whatsapp-api',status:'open',assignee:'u2',teamId:'t1',section:'personal',unread:0,pinned:false,lastMsg:'Baik, ditunggu ya kak.',lastTime:'2026-09-17T09:30:00'},
    {id:'cv4',contactId:'c3',channel:'whatsapp-api',status:'pending',assignee:'u3',teamId:'t2',section:'personal',unread:0,pinned:false,lastMsg:'Pesanan sedang diproses ya…',lastTime:'2026-09-19T11:02:00'},
    {id:'cv5',contactId:'c2',channel:'instagram',status:'open',assignee:'u1',teamId:'t1',section:'personal',unread:0,pinned:false,lastMsg:'Terima kasih infonya kak 🙏',lastTime:'2026-09-18T10:14:00',expired24h:true},
    {id:'cv6',contactId:null,channel:'whatsapp-api',status:'open',assignee:'u1',teamId:'t1',section:'group',unread:1,isGroup:true,groupName:'Grup Support Web',participants:['c6','c1','c3'],mentionTo:'Dany',lastMsg:'@Dany halo kak, saya juga ada kendala di order #8901.',lastTime:'2026-09-19T11:25:00'},
    {id:'cv7',contactId:null,channel:'whatsapp-api',status:'open',assignee:'u2',teamId:'t1',section:'group',unread:0,isGroup:true,groupName:'Tim Dev SatuInbox',participants:['u1','u2','u4'],lastMsg:'Sprint review jam 3 sore ya.',lastTime:'2026-09-19T09:00:00'},
    {id:'cv11',contactId:null,channel:'whatsapp-api',status:'open',assignee:'u1',teamId:'t2',section:'group',unread:2,isGroup:true,groupName:'Grup Pelanggan VIP',participants:['c1','c5','c2'],lastMsg:'Kak, promo bulan ini masih ada?',lastTime:'2026-09-19T13:40:00'},
    {id:'cv12',contactId:null,channel:'whatsapp-api',status:'open',assignee:'u3',teamId:'t2',section:'group',unread:0,isGroup:true,groupName:'Grup Reseller Jkt',participants:['c3','c4','c6'],lastMsg:'Stok ready semua ya kak.',lastTime:'2026-09-18T17:15:00'},
    {id:'cv8',contactId:'c7',channel:'whatsapp-api',status:'open',assignee:null,teamId:'t2',section:'personal',unread:2,pinned:false,lastMsg:'Oke, saya cek lagi ya.',lastTime:'2026-09-18T16:40:00'},
    {id:'cv9',contactId:'c8',channel:'widget',status:'open',assignee:'u1',teamId:'t1',section:'personal',unread:0,pinned:false,disconnected:true,lastMsg:'Resi pengiriman: JNE12345',lastTime:'2026-09-16T14:20:00'},
    {id:'cv10',contactId:'c3',channel:'whatsapp-api',status:'open',assignee:'u1',teamId:'t3',section:'personal',unread:0,pinned:false,spam:true,lastMsg:'PROMO!!! Klik link ini untuk hadiah gratis 🎁',lastTime:'2026-09-15T08:00:00'},
  ],

  // Thread messages per conversation (keyed by conversation id)
  threads:{
    cv1:[
      {dateSep:'Kemarin'},
      {system:'Percakapan ditugaskan ke Dany Christian'},
      {id:'m1',from:'c1',text:'Halo kak, pesanan saya sudah dikirim belum ya? 🙏',time:'14:40',dir:'in'},
      {id:'m2',from:'u1',text:'Halo kak Yosep, saya cek dulu ya 🙏',time:'14:41',dir:'out',read:true},
      {id:'m3',from:'c1',replyTo:{name:'Yosep',text:'Halo kak Yosep, saya cek dulu ya'},text:'Baik kak, ini nomor order saya: #8842',time:'14:42',dir:'in'},
      {id:'m4',from:'c1',image:'bukti-transfer.jpg',text:'Ini bukti transfernya kak',time:'14:43',dir:'in'},
      {id:'m5',from:'u1',text:'Terima kasih, pembayaran sudah kami terima ✅',time:'14:45',dir:'out',read:true},
      {id:'m6',from:'u1',file:'invoice-8842.pdf',fileSize:'243 KB',text:'Invoice terlampir ya kak',time:'14:46',dir:'out',read:true},
      {dateSep:'Hari ini'},
      {id:'m7',from:'u1',text:'Pesanan sudah diproses, estimasi kirim hari ini.',time:'14:50',dir:'out',read:true},
      {newSep:true},
      {id:'m8',from:'c1',text:'Baik kak, ditunggu ya. Kalau sudah kirim tolong infokan resinya.',time:'14:52',dir:'in'},
      {id:'m9',from:'u1',text:'Siap kak, nanti resi saya kirim di sini 👍',time:'14:53',dir:'out',read:false},
      {id:'m10',from:'c1',voice:'0.12',time:'14:54',dir:'in'},
      {id:'m11',from:'u1',contact:{name:'Jasper Hargrove'},time:'14:55',dir:'out',read:true},
    ],
    cv2:[
      {id:'m5',from:'c5',text:'Kak, order #8875 sudah sampai belum?',time:'15:08',dir:'in'},
      {id:'m6',from:'u1',text:'Halo kak Ani, saya cek resi ya...',time:'15:09',dir:'out',read:true},
      {id:'m7',from:'u1',text:'Paket sudah sampai kurir, estimasi besok ya.',time:'15:10',dir:'out',read:true},
      {id:'m8',from:'c5',text:'Oke ditunggu kak 🙏',time:'15:10',dir:'in'},
      {expiredBanner:true},
    ],
    cv5:[
      {id:'m9',from:'u1',text:'Halo kak Rina, pesanan sudah dikirim ya via JNE, resi 1234567890.',time:'10:12',dir:'out'},
      {id:'m10',from:'c2',text:'Terima kasih infonya kak 🙏',time:'10:14',dir:'in'},
    ],
    cv6:[
      {id:'m11',from:'c6',sender:'Rani',senderType:'Pelanggan',text:'Tim, order #8842 belum masuk sistem ya?',time:'11:10',dir:'in'},
      {id:'m12',from:'u2',sender:'Budi',senderType:'Agen',text:'Saya cek dulu di dashboard.',time:'11:12',dir:'in'},
      {id:'m13',from:'u1',text:'Sudah ketemu, order-nya pending pembayaran.',time:'11:15',dir:'out'},
      {id:'m14',from:'c6',sender:'Rani',senderType:'Pelanggan',text:'@Dany tolong cek lagi ya, soalnya customer sudah tunggu 2 hari.',time:'11:18',dir:'in',mention:true},
      {id:'m15',from:'u1',text:'Oke saya follow up sekarang.',time:'11:20',dir:'out'},
      {id:'m16',from:'c7',sender:'Siti',senderType:'Pelanggan',text:'@Dany halo kak, saya juga ada kendala di order #8901. Bisa dibantu?',time:'11:25',dir:'in',mention:true},
    ],
    cv3:[
      {id:'m17',from:'c4',text:'Halo, saya mau tanya soal refund order #8800 ya.',time:'09:25',dir:'in'},
      {id:'m18',from:'u2',text:'Halo kak Budi, saya cek dulu ya.',time:'09:26',dir:'out'},
      {id:'m19',from:'u2',text:'Refund sudah diproses, estimasi 3-5 hari kerja.',time:'09:28',dir:'out'},
      {id:'m20',from:'c4',text:'Baik, ditunggu ya kak.',time:'09:30',dir:'in'},
    ],
    cv4:[
      {id:'m21',from:'c3',text:'Kak, produk yang dikirim kok ada yang cacat ya?',time:'10:55',dir:'in'},
      {id:'m22',from:'u3',text:'Mohon maaf kak, bisa kirim foto produknya?',time:'10:57',dir:'out'},
      {id:'m23',from:'c3',text:'Ini fotonya kak, ada retak di bagian belakang.',time:'11:00',dir:'in'},
      {id:'m24',from:'u3',text:'Pesanan sedang diproses ya…',time:'11:02',dir:'out'},
    ],
    cv7:[
      {id:'m25',from:'u2',sender:'Naftal',senderType:'Dev',text:'Sprint review jam 3 sore ya.',time:'08:55',dir:'in'},
      {id:'m26',from:'u4',sender:'Agung',senderType:'Dev',text:'Siap, saya sudah selesai fitur template.',time:'08:58',dir:'in'},
      {id:'m27',from:'u1',text:'Oke, saya join juga. Ada yang perlu dibahas soal API WhatsApp?',time:'09:00',dir:'out'},
    ],
    cv8:[
      {id:'m28',from:'c7',text:'Kak, saya mau follow up soal komplain kemarin.',time:'16:35',dir:'in'},
      {id:'m29',from:'u4',text:'Halo kak Siti, saya cek lagi ya.',time:'16:38',dir:'out'},
      {id:'m30',from:'u4',text:'Oke, saya cek lagi ya.',time:'16:40',dir:'out'},
    ],
    cv9:[
      {id:'m31',from:'u1',text:'Halo kak Hendra, resi pengirimannya sudah ada ya.',time:'14:15',dir:'out',read:true},
      {id:'m32',from:'u1',text:'Resi pengiriman: JNE12345',time:'14:18',dir:'out',read:true},
      {id:'m33',from:'c8',text:'Oke terima kasih kak, saya cek.',time:'14:20',dir:'in'},
      {disconnectedBanner:true},
    ],
  },

  // Tickets
  tickets:[
    {id:'tk1',subject:'Order #8842 belum masuk sistem',conversationId:'cv6',contactId:'c6',status:'open',priority:'high',assignee:'u1',teamId:'t1',createdAt:'2026-09-19T11:10:00'},
    {id:'tk2',subject:'Refund request order #8800',conversationId:'cv3',contactId:'c4',status:'pending',priority:'medium',assignee:'u2',teamId:'t1',createdAt:'2026-09-17T09:30:00'},
    {id:'tk3',subject:'Pengiriman terlambat 3 hari',conversationId:'cv2',contactId:'c5',status:'open',priority:'high',assignee:'u1',teamId:'t1',createdAt:'2026-09-19T15:10:00'},
    {id:'tk4',subject:'Produk cacat - klaim garansi',conversationId:'cv4',contactId:'c3',status:'pending',priority:'low',assignee:'u3',teamId:'t2',createdAt:'2026-09-19T11:02:00'},
    {id:'tk5',subject:'Request invoice pajak',conversationId:null,contactId:'c1',status:'resolved',priority:'low',assignee:'u4',teamId:'t1',createdAt:'2026-09-15T10:00:00'},
  ],

  // Conversation detail drawer data (per gambar spec) — keyed by convId; cv1 = versi lengkap
  convDetail:{
    cv1:{
      accountConnected:'HUB JKT +6281234567890',
      topics:['Pengiriman'], subtopics:['Resi belum update'],
      customAttrs:[
        {k:'Nomor Order',v:'#8842'},{k:'Metode Bayar',v:'Transfer BCA'},{k:'Kurir',v:'JNE REG'},
        {k:'Nilai Order',v:'Rp 450.000'},{k:'Kota Tujuan',v:'Bandung'},{k:'Status Bayar',v:'Lunas'},
        {k:'Tipe Pelanggan',v:'VIP'},{k:'Sumber',v:'Iklan IG'},{k:'Referral',v:'-'},{k:'Segmen',v:'Retail'},
      ],
      clientTags:['chat','warning'],
      sla:{frt:{val:'12m 40s',state:'warn',label:'⚠ Approaching'},ttc:{val:'2h 15m',state:'ok',label:'● On track'},rlt:{val:'45m',state:'ok',label:'● On track'},wait:{val:'3m 10s',state:'ok',label:'● Antre'}},
      notes:[
        {by:'John Doe',text:'Penipu handal'},
        {by:'Diaz Vasquez',text:'Perlu diperhatikan, karena pengiriman sedikit bermasalah'},
        {by:'Marina Klum',text:'Jangan gegabah'},
        {by:'Wolf Hendrick',text:'Tolong diperhatikan untuk user ini'},
        {by:'Bernardo Silva',text:'User ini pelanggan setia kita'},
      ], notesTotal:8,
      pinned:[
        {from:'Yosep Danny',text:'Halo, saya mengalami masalah saat mencoba melakukan pembayaran. Setelah klik "Bayar", muncul error.',pinnedBy:'Bruno Fernandez'},
        {from:'Yosep Danny',text:'Ini bukti transfernya kak, tolong dicek ya.',pinnedBy:'Bruno Fernandez'},
        {from:'Yosep Danny',text:'Nomor order saya #8842, mohon diproses.',pinnedBy:'Marina Klum'},
      ], pinnedTotal:8,
      history:[
        {name:'Carlos Newmann',time:'03/05/2026, 19:45',preview:'✓ Halo, saya mengalami masalah saat mencoba me...'},
        {name:'Yosep Danny',time:'12/04/2026, 10:12',preview:'✓ Terima kasih infonya kak 🙏'},
        {name:'Yosep Danny',time:'28/03/2026, 08:30',preview:'✓ Sudah saya terima paketnya.'},
      ], historyTotal:6,
      files:[
        {by:'You',name:'InvoiceListShipping_08092025.xlsx',size:'98kb',ext:'xlsx'},
        {by:'Bruno Fernandez',name:'BuktiKirim_8842.pdf',size:'98kb',ext:'pdf'},
        {by:'John Doe',name:'FormKlaim_Garansi.doc',size:'98kb',ext:'doc'},
      ], filesTotal:5,
      media:['🖼️','🎬','🖼️','🖼️','🎬','🖼️'], mediaTotal:12,
      events:[
        {t:'Hari ini 10:30 WIB',text:'Dany Christian menutup percakapan ini',dot:'blue'},
        {t:'Hari ini 9:34 WIB',text:'Naftal Yunior menambahkan Agung, Sari, Rina, dan Dany ke percakapan ini'},
        {t:'Hari ini 9:30 WIB',text:'Naftal Yunior menambahkan Tim Support ke percakapan ini'},
        {t:'Hari ini 9:27 WIB',text:'Naftal Yunior menambahkan Dany Christian ke percakapan ini'},
        {t:'Hari ini 9:19 WIB',text:'Naftal Yunior mengeluarkan Sari dari percakapan ini'},
      ], eventsTotal:8,
    },
  },


  // Broadcasts
  broadcasts:[
    {id:'bc1',name:'Promo Lebaran',templateId:'tpl1',recipients:1204,status:'sent',sentAt:'2026-09-18T09:00:00'},
    {id:'bc2',name:'Follow-up Order',templateId:'tpl2',recipients:88,status:'scheduled',scheduledAt:'2026-09-20T10:00:00'},
  ],
  broadcastDrafts:[
    {id:'bd1',name:'Flash Sale 10.10',templateId:'tpl1',recipients:0,status:'draft'},
  ],

  // WA Templates
  templates:[
    {id:'tpl1',name:'promo_ramadan',status:'approved',body:'Spesial Ramadan untuk {{1}}! Diskon 30% berlaku hingga akhir bulan.',lang:'id'},
    {id:'tpl2',name:'order_followup',status:'approved',body:'Halo {{1}}, pesanan {{2}} Anda sudah kami proses. Ada yang bisa kami bantu lagi?',lang:'id'},
    {id:'tpl3',name:'payment_reminder',status:'approved',body:'Halo {{1}}, pembayaran untuk order {{2}} belum kami terima. Silakan segera lakukan pembayaran.',lang:'id'},
    {id:'tpl4',name:'welcome_new',status:'pending',body:'Selamat datang di SatuInbox, {{1}}! Terima kasih telah bergabung.',lang:'id'},
    {id:'tpl5',name:'csat_survey',status:'approved',body:'Bagaimana pengalaman layanan kami? Berikan penilaian Anda di link berikut: {{1}}',lang:'id'},
  ],

  // Leads (prospek) — enriched for Sales module prototype
leads:[
    {id:'ld001',company:'PT Maju Bersama',contact:'Yoga Setiawan',phone:'+628****2824',status:'lost',source:'Widget',value:30000000,assignee:'u1',teamId:'t2',tags:['Cold','Startup'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Real estate, lead management.',createdAt:'2026-07-19T17:12:00',lostReason:'Timeline mundur',lostAt:'2026-08-07T17:12:00'},
    {id:'ld002',company:'CV Teknologi Nusantara',contact:'Nina Hartono',phone:'+628****1409',status:'new',source:'WhatsApp',value:25000000,assignee:'u1',teamId:'t2',tags:['Enterprise','Hot Lead'],segment:'Startup',nextAction:'Demo produk',nextActionAt:'2026-09-29T17:45:00',description:'Enterprise, 50 agent multi-channel.',createdAt:'2026-07-15T10:08:00'},
    {id:'ld003',company:'UD Sumber Rejeki',contact:null,phone:null,status:'contacted',source:'Widget',value:8000000,assignee:'u4',teamId:'t2',tags:['Enterprise','Warm'],segment:'VIP',nextAction:null,nextActionAt:null,description:'Enterprise, 200 agent multi-channel.',createdAt:'2026-07-14T10:46:00'},
    {id:'ld004',company:'PT Digital Solusi',contact:'Irma Hartono',phone:'+628****5012',status:'new',source:'WhatsApp',value:80000000,assignee:'u1',teamId:'t2',tags:['VIP','Hot Lead'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Enterprise, 150 agent multi-channel.',createdAt:'2026-09-10T11:10:00'},
    {id:'ld005',company:'PT Graha Indah',contact:'Irma Permata',phone:'+628****4657',status:'qualified',source:'Referral',value:150000000,assignee:'u1',teamId:'t2',tags:[],segment:'SMB',nextAction:'Follow-up telepon',nextActionAt:'2026-10-01T09:00:00',description:'Healthcare, HIPAA-like requirements.',createdAt:'2026-08-15T11:03:00'},
    {id:'ld006',company:'PT Sentosa Abadi',contact:'Rina Siregar',phone:'+628****3286',status:'new',source:'Broadcast',value:60000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'E-commerce, butuh live chat widget.',createdAt:'2026-06-28T13:15:00'},
    {id:'ld007',company:'CV Berkah Jaya',contact:'Fitri Permata',phone:'+628****2679',status:'won',source:'Widget',value:10000000,assignee:'u4',teamId:'t2',tags:[],segment:'VIP',nextAction:null,nextActionAt:null,description:'Healthcare, HIPAA-like requirements.',createdAt:'2026-09-08T16:09:00',wonReason:'Onboarding scheduled',wonAt:'2026-09-19T16:09:00'},
    {id:'ld008',company:'PT Gemilang Corp',contact:'Lim Pratama',phone:'+628****9935',status:'won',source:'WhatsApp',value:12000000,assignee:'u4',teamId:'t2',tags:['VIP','Warm'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Food & beverage, multi-outlet.',createdAt:'2026-07-28T10:02:00',wonReason:'Onboarding scheduled',wonAt:'2026-08-08T10:02:00'},
    {id:'ld009',company:'PT Nusantara Sejahtera',contact:'Luki Aditya',phone:'+628****2424',status:'won',source:'Broadcast',value:25000000,assignee:'u1',teamId:'t2',tags:['Hot Lead','Enterprise'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Food & beverage, multi-outlet.',createdAt:'2026-09-17T15:14:00',wonReason:'Onboarding scheduled',wonAt:'2026-10-01T15:14:00'},
    {id:'ld010',company:'PT Sukses Mandiri',contact:'Gilang Susanto',phone:'+628****7912',status:'new',source:'Broadcast',value:10000000,assignee:'u1',teamId:'t2',tags:['Cold','Hot Lead'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Real estate, lead management.',createdAt:'2026-09-08T17:27:00'},
    {id:'ld011',company:'PT Mundur Jaya',contact:'Fitri Kurniawan',phone:'+628****1520',status:'new',source:'Referral',value:60000000,assignee:'u1',teamId:'t2',tags:['VIP','Cold'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Retail, integrasi marketplace.',createdAt:'2026-08-01T16:53:00'},
    {id:'ld012',company:'PT Cahaya Terang',contact:null,phone:null,status:'negotiation',source:'Referral',value:8000000,assignee:'u4',teamId:'t2',tags:['VIP','Warm'],segment:'Startup',nextAction:null,nextActionAt:null,description:'E-commerce, butuh live chat widget.',createdAt:'2026-06-24T14:31:00'},
    {id:'ld013',company:'CV Mitra Sejati',contact:null,phone:null,status:'new',source:'Widget',value:80000000,assignee:'u4',teamId:'t2',tags:['VIP','SMB'],segment:'VIP',nextAction:'Visit onsite',nextActionAt:'2026-10-05T11:45:00',description:'Service company, support 24/7.',createdAt:'2026-07-07T13:48:00'},
    {id:'ld014',company:'PT Anugrah Prima',contact:'Rahmat Putra',phone:'+628****4582',status:'won',source:'Widget',value:12000000,assignee:'u1',teamId:'t2',tags:['Enterprise'],segment:'Enterprise',nextAction:'Meeting kantor',nextActionAt:'2026-10-04T15:00:00',description:'Travel, seasonal peaks.',createdAt:'2026-08-10T16:29:00',wonReason:'PO diterima',wonAt:'2026-08-15T16:29:00'},
    {id:'ld015',company:'PT Bintang Timur',contact:'Gilang Santoso',phone:'+628****4811',status:'qualified',source:'WhatsApp',value:200000000,assignee:'u1',teamId:'t2',tags:['Enterprise','Warm'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-07-24T10:03:00'},
    {id:'ld016',company:'CV Sumber Makmur',contact:'Lim Handoko',phone:'+628****9279',status:'contacted',source:'Broadcast',value:80000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:'Demo produk',nextActionAt:'2026-09-30T10:00:00',description:'Food & beverage, multi-outlet.',createdAt:'2026-07-06T17:47:00'},
    {id:'ld017',company:'PT Global Innovasi',contact:'Irma Utomo',phone:'+628****1434',status:'new',source:'Widget',value:60000000,assignee:'u4',teamId:'t2',tags:['SMB','VIP'],segment:'VIP',nextAction:'Kirim quotation',nextActionAt:'2026-10-01T12:00:00',description:'Retail, integrasi marketplace.',createdAt:'2026-07-22T15:27:00'},
    {id:'ld018',company:'PT Tekno Solusi',contact:'Wati Susanto',phone:'+628****4257',status:'contacted',source:'Broadcast',value:250000000,assignee:'u1',teamId:'t2',tags:['Warm','Hot Lead'],segment:'Enterprise',nextAction:'Meeting kantor',nextActionAt:'2026-10-06T16:45:00',description:'Real estate, lead management.',createdAt:'2026-08-22T14:31:00'},
    {id:'ld019',company:'PT Prima Data',contact:'Winda Maharani',phone:'+628****9928',status:'qualified',source:'Broadcast',value:150000000,assignee:'u4',teamId:'t2',tags:['Enterprise','Cold'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Enterprise, 100 agent multi-channel.',createdAt:'2026-08-13T12:14:00'},
    {id:'ld020',company:'PT Cakra Buana',contact:'Tina Saputra',phone:'+628****7873',status:'negotiation',source:'WhatsApp',value:35000000,assignee:'u1',teamId:'t2',tags:['Warm'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Fintech, compliance ketat.',createdAt:'2026-08-06T10:19:00'},
    {id:'ld021',company:'CV Harapan Jaya',contact:'Siti Putra',phone:'+628****4611',status:'proposal',source:'WhatsApp',value:8000000,assignee:'u1',teamId:'t2',tags:[],segment:'SMB',nextAction:'Email proposal',nextActionAt:'2026-10-04T12:45:00',description:'Service company, support 24/7.',createdAt:'2026-07-11T12:05:00'},
    {id:'ld022',company:'PT Sinar Dunia',contact:'Luki Hidayat',phone:'+628****8359',status:'won',source:'Referral',value:250000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'Travel, seasonal peaks.',createdAt:'2026-08-23T12:45:00',wonReason:'Deal signed',wonAt:'2026-09-18T12:45:00'},
    {id:'ld023',company:'PT Matahari Corp',contact:null,phone:null,status:'contacted',source:'Broadcast',value:250000000,assignee:'u4',teamId:'t2',tags:[],segment:'VIP',nextAction:'Kirim quotation',nextActionAt:'2026-10-07T17:45:00',description:'Service company, support 24/7.',createdAt:'2026-07-24T12:44:00'},
    {id:'ld024',company:'PT Pelangi Nusantara',contact:null,phone:null,status:'negotiation',source:'WhatsApp',value:200000000,assignee:'u4',teamId:'t2',tags:['Hot Lead','Warm'],segment:'Enterprise',nextAction:'Kirim quotation',nextActionAt:'2026-09-26T15:45:00',description:'Tertarik integrasi WA Business API.',createdAt:'2026-07-23T16:41:00'},
    {id:'ld025',company:'PT Garuda Teknik',contact:'Dian Lestari',phone:'+628****3615',status:'lost',source:'WhatsApp',value:50000000,assignee:'u4',teamId:'t2',tags:['Hot Lead'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Education, semester-based volume.',createdAt:'2026-08-28T16:23:00',lostReason:'Budget tidak tersedia',lostAt:'2026-09-06T16:23:00'},
    {id:'ld026',company:'CV Tunas Bangsa',contact:'Nita Prasetyo',phone:'+628****7924',status:'new',source:'Broadcast',value:100000000,assignee:'u4',teamId:'t2',tags:['SMB'],segment:'Startup',nextAction:'Demo produk',nextActionAt:'2026-10-03T12:15:00',description:'Travel, seasonal peaks.',createdAt:'2026-07-22T15:15:00'},
    {id:'ld027',company:'PT Lestari Abadi',contact:'Dian Hermawan',phone:'+628****6574',status:'new',source:'Referral',value:25000000,assignee:'u1',teamId:'t2',tags:['Hot Lead'],segment:'VIP',nextAction:'Visit onsite',nextActionAt:'2026-10-03T11:45:00',description:'Butuh solusi CS untuk 30 agent.',createdAt:'2026-08-12T15:45:00'},
    {id:'ld028',company:'PT Bumi Sejahtera',contact:'Ratna Hermawan',phone:'+628****5552',status:'proposal',source:'Broadcast',value:50000000,assignee:'u4',teamId:'t2',tags:['Hot Lead','VIP'],segment:'Enterprise',nextAction:'Kirim quotation',nextActionAt:'2026-09-28T10:45:00',description:'Tertarik integrasi WA Business API.',createdAt:'2026-09-13T11:40:00'},
    {id:'ld029',company:'PT Mega Karya',contact:'Maya Kurniawan',phone:'+628****3547',status:'contacted',source:'Broadcast',value:80000000,assignee:'u4',teamId:'t2',tags:['Startup'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Fintech, compliance ketat.',createdAt:'2026-09-20T15:57:00'},
    {id:'ld030',company:'PT Jaya Raya',contact:'Sari Utomo',phone:'+628****4527',status:'contacted',source:'Broadcast',value:80000000,assignee:'u1',teamId:'t2',tags:['SMB'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-07-22T09:15:00'},
    {id:'ld031',company:'CV Kurnia Utama',contact:'Yoga Kusuma',phone:'+628****6514',status:'won',source:'Widget',value:500000000,assignee:'u1',teamId:'t2',tags:['Startup','Hot Lead'],segment:'SMB',nextAction:'Demo produk',nextActionAt:'2026-09-23T13:30:00',description:'Logistics, high-volume WA.',createdAt:'2026-08-13T15:02:00',wonReason:'Kontrak 1 tahun',wonAt:'2026-08-24T15:02:00'},
    {id:'ld032',company:'PT Samudera Biru',contact:'Irma Pratama',phone:'+628****2674',status:'new',source:'Referral',value:25000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-08-02T08:16:00'},
    {id:'ld033',company:'PT Mutiara Indah',contact:'Gilang Kurniawan',phone:'+628****2519',status:'qualified',source:'Broadcast',value:80000000,assignee:'u4',teamId:'t2',tags:['Startup','SMB'],segment:'VIP',nextAction:null,nextActionAt:null,description:'Service company, support 24/7.',createdAt:'2026-09-02T14:41:00'},
    {id:'ld034',company:'PT Kencana Mas',contact:'Lisa Santoso',phone:'+628****7224',status:'new',source:'Widget',value:40000000,assignee:'u1',teamId:'t2',tags:['Warm','Hot Lead'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Travel, seasonal peaks.',createdAt:'2026-07-13T11:37:00'},
    {id:'ld035',company:'PT Alam Sutera',contact:null,phone:null,status:'new',source:'WhatsApp',value:60000000,assignee:'u1',teamId:'t2',tags:['Enterprise'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Fintech, compliance ketat.',createdAt:'2026-08-06T16:37:00'},
    {id:'ld036',company:'CV Bintang Jaya',contact:'Bayu Dewi',phone:'+628****6881',status:'won',source:'Referral',value:10000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'E-commerce, butuh live chat widget.',createdAt:'2026-09-11T13:38:00',wonReason:'Onboarding scheduled',wonAt:'2026-09-28T13:38:00'},
    {id:'ld037',company:'PT Rezeki Barokah',contact:'Agus Susanto',phone:'+628****6635',status:'qualified',source:'Broadcast',value:40000000,assignee:'u4',teamId:'t2',tags:[],segment:'VIP',nextAction:null,nextActionAt:null,description:'Tertarik integrasi WA Business API.',createdAt:'2026-06-26T15:04:00'},
    {id:'ld038',company:'PT Inti Pratama',contact:'Hadi Handoko',phone:'+628****5333',status:'contacted',source:'WhatsApp',value:60000000,assignee:'u4',teamId:'t2',tags:[],segment:'Enterprise',nextAction:'Jadwalkan call',nextActionAt:'2026-10-02T09:15:00',description:'Travel, seasonal peaks.',createdAt:'2026-08-29T12:44:00'},
    {id:'ld039',company:'PT Duta Persada',contact:'Dewi Gunawan',phone:'+628****1711',status:'new',source:'Referral',value:30000000,assignee:'u4',teamId:'t2',tags:['VIP'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Fintech, compliance ketat.',createdAt:'2026-07-27T14:17:00'},
    {id:'ld040',company:'PT Cendana Wangi',contact:'Tina Widodo',phone:'+628****8527',status:'contacted',source:'WhatsApp',value:40000000,assignee:'u1',teamId:'t2',tags:['Startup'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Logistics, high-volume WA.',createdAt:'2026-07-28T10:08:00'},
    {id:'ld041',company:'CV Makmur Sentosa',contact:'Hadi Hidayat',phone:'+628****9785',status:'won',source:'WhatsApp',value:45000000,assignee:'u4',teamId:'t2',tags:[],segment:'SMB',nextAction:'Email proposal',nextActionAt:'2026-10-03T13:30:00',description:'Enterprise, 100 agent multi-channel.',createdAt:'2026-08-21T14:37:00',wonReason:'Kontrak 1 tahun',wonAt:'2026-08-28T14:37:00'},
    {id:'ld042',company:'PT Buana Lestari',contact:'Sinta Widodo',phone:'+628****3045',status:'contacted',source:'Widget',value:15000000,assignee:'u1',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'Education, semester-based volume.',createdAt:'2026-07-03T15:29:00'},
    {id:'ld043',company:'PT Rajawali Emas',contact:'Siti Halim',phone:'+628****7201',status:'new',source:'Referral',value:250000000,assignee:'u4',teamId:'t2',tags:['VIP','Startup'],segment:'VIP',nextAction:'Meeting kantor',nextActionAt:'2026-10-01T16:15:00',description:'Butuh solusi CS untuk 200 agent.',createdAt:'2026-09-16T15:58:00'},
    {id:'ld044',company:'PT Surya Kencana',contact:'Dani Saputra',phone:'+628****2291',status:'proposal',source:'Widget',value:250000000,assignee:'u4',teamId:'t2',tags:['Cold'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Healthcare, HIPAA-like requirements.',createdAt:'2026-08-03T14:49:00'},
    {id:'ld045',company:'PT Angkasa Pura',contact:'Eka Halim',phone:'+628****5803',status:'contacted',source:'WhatsApp',value:12000000,assignee:'u4',teamId:'t2',tags:['Cold','Hot Lead'],segment:'SMB',nextAction:'Jadwalkan call',nextActionAt:'2026-10-06T12:15:00',description:'E-commerce, butuh live chat widget.',createdAt:'2026-08-06T12:11:00'},
    {id:'ld046',company:'CV Damai Sejahtera',contact:'Hadi Kurniawan',phone:'+628****6925',status:'negotiation',source:'Widget',value:50000000,assignee:'u1',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'Butuh solusi CS untuk 150 agent.',createdAt:'2026-06-25T17:51:00'},
    {id:'ld047',company:'PT Berkah Mandiri',contact:'Fajar Kusuma',phone:'+628****4150',status:'qualified',source:'Referral',value:120000000,assignee:'u1',teamId:'t2',tags:[],segment:'VIP',nextAction:null,nextActionAt:null,description:'Education, semester-based volume.',createdAt:'2026-07-06T10:55:00'},
    {id:'ld048',company:'PT Wahana Cipta',contact:null,phone:null,status:'contacted',source:'WhatsApp',value:50000000,assignee:'u4',teamId:'t2',tags:[],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Logistics, high-volume WA.',createdAt:'2026-09-18T13:59:00'},
    {id:'ld049',company:'PT Pesona Nusa',contact:'Andi Widodo',phone:'+628****1750',status:'contacted',source:'Referral',value:12000000,assignee:'u1',teamId:'t2',tags:['Warm'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Education, semester-based volume.',createdAt:'2026-08-14T09:03:00'},
    {id:'ld050',company:'PT Tritunggal Mas',contact:'Budi Siregar',phone:'+628****4733',status:'contacted',source:'Referral',value:25000000,assignee:'u1',teamId:'t2',tags:['Startup','Hot Lead'],segment:'Enterprise',nextAction:'Follow-up telepon',nextActionAt:'2026-10-03T16:00:00',description:'Education, semester-based volume.',createdAt:'2026-07-16T13:04:00'},
    {id:'ld051',company:'PT Maju Bersama 2',contact:'Siti Utomo',phone:'+628****5741',status:'lost',source:'WhatsApp',value:80000000,assignee:'u4',teamId:'t2',tags:[],segment:'SMB',nextAction:null,nextActionAt:null,description:'Food & beverage, multi-outlet.',createdAt:'2026-09-16T11:56:00',lostReason:'Timeline mundur',lostAt:'2026-10-01T11:56:00'},
    {id:'ld052',company:'CV Teknologi Nusantara 2',contact:'Yoga Dewi',phone:'+628****2307',status:'new',source:'Widget',value:60000000,assignee:'u4',teamId:'t2',tags:['Hot Lead'],segment:'Startup',nextAction:null,nextActionAt:null,description:'Service company, support 24/7.',createdAt:'2026-09-11T13:42:00'},
    {id:'ld053',company:'UD Sumber Rejeki 2',contact:null,phone:null,status:'contacted',source:'Widget',value:120000000,assignee:'u1',teamId:'t2',tags:[],segment:'VIP',nextAction:null,nextActionAt:null,description:'Enterprise, 100 agent multi-channel.',createdAt:'2026-07-06T15:02:00'},
    {id:'ld054',company:'PT Digital Solusi 2',contact:'Lim Santoso',phone:'+628****2654',status:'lost',source:'Referral',value:15000000,assignee:'u4',teamId:'t2',tags:['Hot Lead','Cold'],segment:'Enterprise',nextAction:'Kirim quotation',nextActionAt:'2026-10-06T12:00:00',description:'E-commerce, butuh live chat widget.',createdAt:'2026-08-19T15:13:00',lostReason:'Tidak ada respon',lostAt:'2026-08-27T15:13:00'},
    {id:'ld055',company:'PT Graha Indah 2',contact:'Fitri Kurniawan',phone:'+628****7227',status:'negotiation',source:'WhatsApp',value:8000000,assignee:'u4',teamId:'t2',tags:['Startup'],segment:'SMB',nextAction:'Email proposal',nextActionAt:'2026-09-25T14:00:00',description:'Service company, support 24/7.',createdAt:'2026-07-22T16:26:00'},
    {id:'ld056',company:'PT Sentosa Abadi 2',contact:'Rahmat Maharani',phone:'+628****5554',status:'proposal',source:'WhatsApp',value:35000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'Retail, integrasi marketplace.',createdAt:'2026-07-02T16:17:00'},
    {id:'ld057',company:'CV Berkah Jaya 2',contact:'Andi Nugroho',phone:'+628****8428',status:'won',source:'Broadcast',value:150000000,assignee:'u4',teamId:'t2',tags:['Warm'],segment:'VIP',nextAction:'Follow-up telepon',nextActionAt:'2026-09-26T16:45:00',description:'Service company, support 24/7.',createdAt:'2026-06-26T14:19:00',wonReason:'Kontrak 1 tahun',wonAt:'2026-07-11T14:19:00'},
    {id:'ld058',company:'PT Gemilang Corp 2',contact:'Hadi Hidayat',phone:'+628****6977',status:'contacted',source:'WhatsApp',value:12000000,assignee:'u1',teamId:'t2',tags:['Enterprise'],segment:'Enterprise',nextAction:'Demo produk',nextActionAt:'2026-10-01T14:15:00',description:'Real estate, lead management.',createdAt:'2026-07-05T14:15:00'},
    {id:'ld059',company:'PT Nusantara Sejahtera 2',contact:null,phone:null,status:'proposal',source:'Broadcast',value:20000000,assignee:'u4',teamId:'t2',tags:[],segment:'SMB',nextAction:'Kirim quotation',nextActionAt:'2026-09-24T11:00:00',description:'Manufacturing, deadline Q4.',createdAt:'2026-08-03T16:28:00'},
    {id:'ld060',company:'PT Sukses Mandiri 2',contact:'Arief Kurniawan',phone:'+628****7065',status:'contacted',source:'Broadcast',value:250000000,assignee:'u1',teamId:'t2',tags:['VIP'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Logistics, high-volume WA.',createdAt:'2026-08-14T17:21:00'},
    {id:'ld061',company:'PT Mundur Jaya 2',contact:'Dani Susanto',phone:'+628****6820',status:'qualified',source:'Referral',value:12000000,assignee:'u1',teamId:'t2',tags:['VIP'],segment:'SMB',nextAction:'Follow-up telepon',nextActionAt:'2026-09-25T17:15:00',description:'Fintech, compliance ketat.',createdAt:'2026-07-05T15:55:00'},
    {id:'ld062',company:'PT Cahaya Terang 2',contact:'Mega Susanto',phone:'+628****4432',status:'qualified',source:'Broadcast',value:45000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:'Visit onsite',nextActionAt:'2026-10-02T11:30:00',description:'Butuh solusi CS untuk 80 agent.',createdAt:'2026-07-10T16:24:00'},
    {id:'ld063',company:'CV Mitra Sejati 2',contact:'Gilang Widodo',phone:'+628****5374',status:'proposal',source:'Widget',value:30000000,assignee:'u1',teamId:'t2',tags:['Startup','VIP'],segment:'VIP',nextAction:'Meeting kantor',nextActionAt:'2026-09-28T09:00:00',description:'Manufacturing, deadline Q4.',createdAt:'2026-08-22T11:03:00'},
    {id:'ld064',company:'PT Anugrah Prima 2',contact:'Rani Dewi',phone:'+628****2169',status:'new',source:'Referral',value:5000000,assignee:'u4',teamId:'t2',tags:[],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Healthcare, HIPAA-like requirements.',createdAt:'2026-08-15T08:00:00'},
    {id:'ld065',company:'PT Bintang Timur 2',contact:null,phone:null,status:'contacted',source:'Widget',value:200000000,assignee:'u1',teamId:'t2',tags:['SMB','Startup'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Manufacturing, deadline Q4.',createdAt:'2026-08-01T14:32:00'},
    {id:'ld066',company:'CV Sumber Makmur 2',contact:'Nina Handoko',phone:'+628****9751',status:'lost',source:'WhatsApp',value:200000000,assignee:'u4',teamId:'t2',tags:['Cold','Startup'],segment:'Startup',nextAction:null,nextActionAt:null,description:'Retail, integrasi marketplace.',createdAt:'2026-08-22T08:42:00',lostReason:'Tidak ada respon',lostAt:'2026-09-10T08:42:00'},
    {id:'ld067',company:'PT Global Innovasi 2',contact:'Adi Prasetyo',phone:'+628****5010',status:'contacted',source:'WhatsApp',value:25000000,assignee:'u4',teamId:'t2',tags:['Startup','Cold'],segment:'VIP',nextAction:null,nextActionAt:null,description:'Fintech, compliance ketat.',createdAt:'2026-09-12T17:07:00'},
    {id:'ld068',company:'PT Tekno Solusi 2',contact:'Irma Kurniawan',phone:'+628****3677',status:'proposal',source:'Referral',value:60000000,assignee:'u1',teamId:'t2',tags:['Enterprise','Startup'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Butuh solusi CS untuk 50 agent.',createdAt:'2026-08-13T08:25:00'},
    {id:'ld069',company:'PT Prima Data 2',contact:null,phone:null,status:'lost',source:'Referral',value:12000000,assignee:'u4',teamId:'t2',tags:['Enterprise'],segment:'SMB',nextAction:'Demo produk',nextActionAt:'2026-10-02T10:15:00',description:'Fintech, compliance ketat.',createdAt:'2026-08-04T14:05:00',lostReason:'Timeline mundur',lostAt:'2026-08-11T14:05:00'},
    {id:'ld070',company:'PT Cakra Buana 2',contact:'Yosep Purnama',phone:'+628****7216',status:'lost',source:'WhatsApp',value:10000000,assignee:'u4',teamId:'t2',tags:['SMB','Hot Lead'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Butuh solusi CS untuk 200 agent.',createdAt:'2026-08-22T11:04:00',lostReason:'Timeline mundur',lostAt:'2026-08-26T11:04:00'},
    {id:'ld071',company:'CV Harapan Jaya 2',contact:'Sinta Gunawan',phone:'+628****5422',status:'proposal',source:'Referral',value:25000000,assignee:'u4',teamId:'t2',tags:['Hot Lead'],segment:'SMB',nextAction:'Demo produk',nextActionAt:'2026-10-04T17:45:00',description:'Butuh solusi CS untuk 100 agent.',createdAt:'2026-07-12T17:56:00'},
    {id:'ld072',company:'PT Sinar Dunia 2',contact:'Wati Rahma',phone:'+628****4598',status:'contacted',source:'WhatsApp',value:350000000,assignee:'u4',teamId:'t2',tags:['Hot Lead'],segment:'Startup',nextAction:null,nextActionAt:null,description:'Education, semester-based volume.',createdAt:'2026-07-15T11:03:00'},
    {id:'ld073',company:'PT Matahari Corp 2',contact:'Budi Rahma',phone:'+628****6313',status:'new',source:'Referral',value:10000000,assignee:'u1',teamId:'t2',tags:['VIP','Startup'],segment:'VIP',nextAction:null,nextActionAt:null,description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-08-26T14:58:00'},
    {id:'ld074',company:'PT Pelangi Nusantara 2',contact:'Andi Widodo',phone:'+628****1916',status:'proposal',source:'Referral',value:200000000,assignee:'u4',teamId:'t2',tags:[],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Travel, seasonal peaks.',createdAt:'2026-08-27T13:14:00'},
    {id:'ld075',company:'PT Garuda Teknik 2',contact:'Siti Prasetyo',phone:'+628****4752',status:'won',source:'WhatsApp',value:5000000,assignee:'u4',teamId:'t2',tags:[],segment:'SMB',nextAction:'Follow-up telepon',nextActionAt:'2026-09-27T17:45:00',description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-07-03T11:04:00',wonReason:'PO diterima',wonAt:'2026-07-29T11:04:00'},
    {id:'ld076',company:'CV Tunas Bangsa 2',contact:'Irma Handoko',phone:'+628****1525',status:'contacted',source:'Broadcast',value:25000000,assignee:'u1',teamId:'t2',tags:['SMB','Startup'],segment:'Startup',nextAction:null,nextActionAt:null,description:'Fintech, compliance ketat.',createdAt:'2026-09-17T09:25:00'},
    {id:'ld077',company:'PT Lestari Abadi 2',contact:'Agus Setiawan',phone:'+628****6168',status:'proposal',source:'Widget',value:5000000,assignee:'u1',teamId:'t2',tags:['VIP','Enterprise'],segment:'VIP',nextAction:null,nextActionAt:null,description:'Food & beverage, multi-outlet.',createdAt:'2026-08-18T08:59:00'},
    {id:'ld078',company:'PT Bumi Sejahtera 2',contact:'Desi Prasetyo',phone:'+628****7572',status:'qualified',source:'Broadcast',value:8000000,assignee:'u1',teamId:'t2',tags:['Warm','VIP'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Logistics, high-volume WA.',createdAt:'2026-08-03T16:21:00'},
    {id:'ld079',company:'PT Mega Karya 2',contact:'Siti Susanto',phone:'+628****5386',status:'negotiation',source:'Referral',value:250000000,assignee:'u4',teamId:'t2',tags:[],segment:'SMB',nextAction:null,nextActionAt:null,description:'Enterprise, 100 agent multi-channel.',createdAt:'2026-07-02T12:50:00'},
    {id:'ld080',company:'PT Jaya Raya 2',contact:'Nina Hidayat',phone:'+628****2084',status:'contacted',source:'WhatsApp',value:30000000,assignee:'u1',teamId:'t2',tags:[],segment:'Enterprise',nextAction:'Visit onsite',nextActionAt:'2026-09-24T09:00:00',description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-08-29T14:28:00'},
    {id:'ld081',company:'CV Kurnia Utama 2',contact:'Nina Widodo',phone:'+628****4456',status:'proposal',source:'WhatsApp',value:12000000,assignee:'u1',teamId:'t2',tags:['Cold'],segment:'SMB',nextAction:'Jadwalkan call',nextActionAt:'2026-09-29T12:45:00',description:'Healthcare, HIPAA-like requirements.',createdAt:'2026-07-30T12:30:00'},
    {id:'ld082',company:'PT Samudera Biru 2',contact:'Lestari Susanto',phone:'+628****6155',status:'qualified',source:'Referral',value:30000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:'Demo produk',nextActionAt:'2026-09-21T16:15:00',description:'Service company, support 24/7.',createdAt:'2026-07-11T11:37:00'},
    {id:'ld083',company:'PT Mutiara Indah 2',contact:'Adi Kurniawan',phone:'+628****4483',status:'won',source:'Referral',value:60000000,assignee:'u1',teamId:'t2',tags:['VIP'],segment:'VIP',nextAction:'Visit onsite',nextActionAt:'2026-09-22T14:00:00',description:'Tertarik integrasi WA Business API.',createdAt:'2026-07-22T17:25:00',wonReason:'Onboarding scheduled',wonAt:'2026-08-01T17:25:00'},
    {id:'ld084',company:'PT Kencana Mas 2',contact:'Sari Lestari',phone:'+628****9179',status:'new',source:'Broadcast',value:10000000,assignee:'u1',teamId:'t2',tags:['Startup','VIP'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-07-12T17:44:00'},
    {id:'ld085',company:'PT Alam Sutera 2',contact:'Dani Susanto',phone:'+628****7482',status:'new',source:'WhatsApp',value:35000000,assignee:'u1',teamId:'t2',tags:[],segment:'SMB',nextAction:'Meeting kantor',nextActionAt:'2026-10-07T11:15:00',description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-08-09T09:43:00'},
    {id:'ld086',company:'CV Bintang Jaya 2',contact:'Gilang Melati',phone:'+628****8517',status:'contacted',source:'Widget',value:40000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:'Jadwalkan call',nextActionAt:'2026-10-03T15:00:00',description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-08-19T15:33:00'},
    {id:'ld087',company:'PT Rezeki Barokah 2',contact:'Mega Permata',phone:'+628****3340',status:'new',source:'Broadcast',value:15000000,assignee:'u4',teamId:'t2',tags:['Hot Lead','Cold'],segment:'VIP',nextAction:null,nextActionAt:null,description:'Manufacturing, deadline Q4.',createdAt:'2026-09-20T15:08:00'},
    {id:'ld088',company:'PT Inti Pratama 2',contact:'Hadi Kusuma',phone:'+628****5339',status:'proposal',source:'WhatsApp',value:45000000,assignee:'u4',teamId:'t2',tags:['Warm','Enterprise'],segment:'Enterprise',nextAction:'Follow-up telepon',nextActionAt:'2026-10-05T13:30:00',description:'Travel, seasonal peaks.',createdAt:'2026-09-08T11:19:00'},
    {id:'ld089',company:'PT Duta Persada 2',contact:'Fajar Permata',phone:'+628****3287',status:'negotiation',source:'WhatsApp',value:30000000,assignee:'u1',teamId:'t2',tags:['Hot Lead'],segment:'SMB',nextAction:'Meeting kantor',nextActionAt:'2026-09-25T14:15:00',description:'Real estate, lead management.',createdAt:'2026-08-17T10:44:00'},
    {id:'ld090',company:'PT Cendana Wangi 2',contact:'Yoga Pratama',phone:'+628****5040',status:'lost',source:'Broadcast',value:80000000,assignee:'u1',teamId:'t2',tags:['Enterprise','Warm'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Travel, seasonal peaks.',createdAt:'2026-07-29T11:31:00',lostReason:'Tidak ada kebutuhan',lostAt:'2026-08-18T11:31:00'},
    {id:'ld091',company:'CV Makmur Sentosa 2',contact:'Budi Dewi',phone:'+628****9830',status:'contacted',source:'Broadcast',value:12000000,assignee:'u1',teamId:'t2',tags:['Hot Lead'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Education, semester-based volume.',createdAt:'2026-06-30T13:16:00'},
    {id:'ld092',company:'PT Buana Lestari 2',contact:'Hendra Utomo',phone:'+628****5304',status:'new',source:'Widget',value:3000000,assignee:'u4',teamId:'t2',tags:[],segment:'Startup',nextAction:null,nextActionAt:null,description:'Butuh solusi CS untuk 10 agent.',createdAt:'2026-09-05T17:14:00'},
    {id:'ld093',company:'PT Rajawali Emas 2',contact:'Ratna Kurniawan',phone:'+628****8019',status:'new',source:'WhatsApp',value:120000000,assignee:'u1',teamId:'t2',tags:['Cold'],segment:'VIP',nextAction:null,nextActionAt:null,description:'Travel, seasonal peaks.',createdAt:'2026-08-25T10:58:00'},
    {id:'ld094',company:'PT Surya Kencana 2',contact:'Toni Hartono',phone:'+628****7543',status:'contacted',source:'WhatsApp',value:350000000,assignee:'u1',teamId:'t2',tags:['VIP','SMB'],segment:'Enterprise',nextAction:'Follow-up telepon',nextActionAt:'2026-09-30T12:15:00',description:'Logistics, high-volume WA.',createdAt:'2026-07-06T12:49:00'},
    {id:'ld095',company:'PT Angkasa Pura 2',contact:'Rani Kusuma',phone:'+628****6930',status:'qualified',source:'WhatsApp',value:8000000,assignee:'u1',teamId:'t2',tags:[],segment:'SMB',nextAction:'Visit onsite',nextActionAt:'2026-10-07T13:45:00',description:'Manufacturing, deadline Q4.',createdAt:'2026-08-19T11:02:00'},
    {id:'ld096',company:'CV Damai Sejahtera 2',contact:'Ani Aditya',phone:'+628****4593',status:'new',source:'Broadcast',value:150000000,assignee:'u4',teamId:'t2',tags:['Startup','SMB'],segment:'Startup',nextAction:'Meeting kantor',nextActionAt:'2026-09-22T12:00:00',description:'Food & beverage, multi-outlet.',createdAt:'2026-06-26T09:19:00'},
    {id:'ld097',company:'PT Berkah Mandiri 2',contact:'Wahyu Gunawan',phone:'+628****3266',status:'lost',source:'WhatsApp',value:15000000,assignee:'u1',teamId:'t2',tags:['Warm','Startup'],segment:'VIP',nextAction:'Kirim quotation',nextActionAt:'2026-09-26T14:15:00',description:'Logistics, high-volume WA.',createdAt:'2026-09-20T10:31:00',lostReason:'Proyek dibatalkan',lostAt:'2026-09-26T10:31:00'},
    {id:'ld098',company:'PT Wahana Cipta 2',contact:'Arief Maharani',phone:'+628****9348',status:'new',source:'Widget',value:100000000,assignee:'u4',teamId:'t2',tags:[],segment:'Enterprise',nextAction:'Email proposal',nextActionAt:'2026-09-28T17:00:00',description:'Butuh solusi CS untuk 10 agent.',createdAt:'2026-08-20T09:57:00'},
    {id:'ld099',company:'PT Pesona Nusa 2',contact:'Dian Widodo',phone:'+628****9085',status:'new',source:'Broadcast',value:200000000,assignee:'u1',teamId:'t2',tags:['Startup','Hot Lead'],segment:'SMB',nextAction:'Follow-up telepon',nextActionAt:'2026-10-03T10:45:00',description:'Travel, seasonal peaks.',createdAt:'2026-08-30T11:51:00'},
    {id:'ld100',company:'PT Tritunggal Mas 2',contact:'Ilham Rahma',phone:'+628****2489',status:'lost',source:'Widget',value:150000000,assignee:'u1',teamId:'t2',tags:[],segment:'Enterprise',nextAction:'Follow-up telepon',nextActionAt:'2026-10-01T09:45:00',description:'Travel, seasonal peaks.',createdAt:'2026-07-31T08:14:00',lostReason:'Budget tidak tersedia',lostAt:'2026-08-09T08:14:00'},
    {id:'ld101',company:'PT Maju Bersama 3',contact:'Wulan Hidayat',phone:'+628****1771',status:'lost',source:'WhatsApp',value:8000000,assignee:'u1',teamId:'t2',tags:['SMB','Enterprise'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Education, semester-based volume.',createdAt:'2026-09-12T17:36:00',lostReason:'Memilih kompetitor',lostAt:'2026-09-24T17:36:00'},
    {id:'ld102',company:'CV Teknologi Nusantara 3',contact:'Lim Anggraini',phone:'+628****2796',status:'contacted',source:'Referral',value:20000000,assignee:'u4',teamId:'t2',tags:['Cold'],segment:'Startup',nextAction:'Kirim quotation',nextActionAt:'2026-09-22T12:30:00',description:'E-commerce, butuh live chat widget.',createdAt:'2026-09-06T09:10:00'},
    {id:'ld103',company:'UD Sumber Rejeki 3',contact:'Fitri Hartono',phone:'+628****3504',status:'new',source:'WhatsApp',value:80000000,assignee:'u1',teamId:'t2',tags:[],segment:'VIP',nextAction:'Meeting kantor',nextActionAt:'2026-09-25T12:45:00',description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-09-20T08:53:00'},
    {id:'ld104',company:'PT Digital Solusi 3',contact:'Sari Melati',phone:'+628****3621',status:'contacted',source:'Widget',value:20000000,assignee:'u4',teamId:'t2',tags:['Enterprise'],segment:'Enterprise',nextAction:'Meeting kantor',nextActionAt:'2026-09-30T16:45:00',description:'Food & beverage, multi-outlet.',createdAt:'2026-09-02T08:39:00'},
    {id:'ld105',company:'PT Graha Indah 3',contact:'Gilang Aditya',phone:'+628****7916',status:'new',source:'Broadcast',value:50000000,assignee:'u4',teamId:'t2',tags:['SMB','Enterprise'],segment:'SMB',nextAction:null,nextActionAt:null,description:'Retail, integrasi marketplace.',createdAt:'2026-08-08T17:32:00'},
    {id:'ld106',company:'PT Sentosa Abadi 3',contact:null,phone:null,status:'contacted',source:'Widget',value:200000000,assignee:'u1',teamId:'t2',tags:[],segment:'Startup',nextAction:'Follow-up telepon',nextActionAt:'2026-09-28T15:30:00',description:'Food & beverage, multi-outlet.',createdAt:'2026-08-21T11:17:00'},
    {id:'ld107',company:'CV Berkah Jaya 3',contact:'Yosep Prasetyo',phone:'+628****7304',status:'proposal',source:'Broadcast',value:150000000,assignee:'u1',teamId:'t2',tags:['Hot Lead'],segment:'VIP',nextAction:'Follow-up telepon',nextActionAt:'2026-10-07T16:00:00',description:'Startup, budget terbatas tapi growth cepat.',createdAt:'2026-09-10T08:14:00'},
    {id:'ld108',company:'PT Gemilang Corp 3',contact:'Wulan Pratama',phone:'+628****7252',status:'qualified',source:'Referral',value:500000000,assignee:'u1',teamId:'t2',tags:['Cold'],segment:'Enterprise',nextAction:'Visit onsite',nextActionAt:'2026-10-06T14:15:00',description:'Logistics, high-volume WA.',createdAt:'2026-08-11T10:10:00'},
    {id:'ld109',company:'PT Nusantara Sejahtera 3',contact:'Ilham Handoko',phone:'+628****8668',status:'new',source:'Broadcast',value:15000000,assignee:'u1',teamId:'t2',tags:['VIP','Hot Lead'],segment:'SMB',nextAction:'Meeting kantor',nextActionAt:'2026-10-02T14:15:00',description:'Education, semester-based volume.',createdAt:'2026-07-20T10:21:00'},
    {id:'ld110',company:'PT Sukses Mandiri 3',contact:'Eka Maharani',phone:'+628****9669',status:'proposal',source:'WhatsApp',value:50000000,assignee:'u4',teamId:'t2',tags:['Startup','SMB'],segment:'Enterprise',nextAction:null,nextActionAt:null,description:'Travel, seasonal peaks.',createdAt:'2026-08-24T10:28:00'},
  ],

  leadActivities:[
    {id:'la0001',leadId:'ld001',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #2832',at:'2026-08-30T00:12:00'},
    {id:'la0002',leadId:'ld002',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Nina',at:'2026-08-31T17:08:00'},
    {id:'la0003',leadId:'ld002',type:'status',actor:'u1',text:'Status: New → Proposal',detail:'Pain confirmed',at:'2026-08-15T13:08:00'},
    {id:'la0004',leadId:'ld002',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #1964',at:'2026-08-12T10:08:00'},
    {id:'la0005',leadId:'ld003',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Butuh approval manajemen"',at:'2026-07-26T11:46:00'},
    {id:'la0006',leadId:'ld003',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'13 Sep 2026 · 16:46',at:'2026-09-06T16:46:00'},
    {id:'la0007',leadId:'ld003',type:'status',actor:'u1',text:'Status: Qualified → Contacted',detail:'Budget OK',at:'2026-07-21T16:46:00'},
    {id:'la0008',leadId:'ld003',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-09-20T17:46:00'},
    {id:'la0009',leadId:'ld004',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-09-16T11:10:00'},
    {id:'la0010',leadId:'ld005',type:'status',actor:'u1',text:'Status: Contacted → Contacted',detail:'Proposal sent',at:'2026-09-16T12:03:00'},
    {id:'la0011',leadId:'ld005',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-09-09T12:03:00'},
    {id:'la0012',leadId:'ld006',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'12 Jul 2026 · 13:15',at:'2026-07-07T13:15:00'},
    {id:'la0013',leadId:'ld006',type:'status',actor:'u1',text:'Status: Qualified → Qualified',detail:'DM identified',at:'2026-09-04T16:15:00'},
    {id:'la0014',leadId:'ld006',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-08-14T17:15:00'},
    {id:'la0015',leadId:'ld006',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #9666',at:'2026-08-05T22:15:00'},
    {id:'la0016',leadId:'ld007',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #2512',at:'2026-09-15T20:09:00'},
    {id:'la0017',leadId:'ld007',type:'activity',actor:'u1',text:'Menjadwalkan demo',detail:'15 Sep 2026 · 16:09',at:'2026-09-08T16:09:00'},
    {id:'la0018',leadId:'ld007',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'16 Sep 2026 · 03:09',at:'2026-09-11T03:09:00'},
    {id:'la0019',leadId:'ld008',type:'status',actor:'u1',text:'Status: Proposal → Qualified',detail:'Budget OK',at:'2026-08-19T22:02:00'},
    {id:'la0020',leadId:'ld008',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-08-23T10:02:00'},
    {id:'la0021',leadId:'ld009',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-09-18T01:14:00'},
    {id:'la0022',leadId:'ld009',type:'activity',actor:'system',text:'Menjadwalkan demo',detail:'22 Sep 2026 · 16:14',at:'2026-09-19T16:14:00'},
    {id:'la0023',leadId:'ld010',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #4114',at:'2026-09-16T18:27:00'},
    {id:'la0024',leadId:'ld010',type:'status',actor:'system',text:'Status: New → Qualified',detail:'DM identified',at:'2026-09-19T23:27:00'},
    {id:'la0025',leadId:'ld010',type:'status',actor:'system',text:'Status: Qualified → Contacted',detail:null,at:'2026-09-18T22:27:00'},
    {id:'la0026',leadId:'ld010',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #6344',at:'2026-09-13T03:27:00'},
    {id:'la0027',leadId:'ld011',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #8618',at:'2026-09-09T02:53:00'},
    {id:'la0028',leadId:'ld011',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Fitri',at:'2026-09-13T19:53:00'},
    {id:'la0029',leadId:'ld011',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-09-12T17:53:00'},
    {id:'la0030',leadId:'ld011',type:'status',actor:'u1',text:'Status: Qualified → Qualified',detail:'Budget OK',at:'2026-09-18T19:53:00'},
    {id:'la0031',leadId:'ld012',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Lestari',at:'2026-07-22T16:31:00'},
    {id:'la0032',leadId:'ld013',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'14 Sep 2026 · 20:48',at:'2026-09-11T20:48:00'},
    {id:'la0033',leadId:'ld013',type:'status',actor:'u1',text:'Status: Qualified → Proposal',detail:'DM identified',at:'2026-08-12T16:48:00'},
    {id:'la0034',leadId:'ld014',type:'activity',actor:'u1',text:'Menjadwalkan call',detail:'07 Sep 2026 · 22:29',at:'2026-09-03T22:29:00'},
    {id:'la0035',leadId:'ld014',type:'activity',actor:'system',text:'Menjadwalkan meeting',detail:'10 Sep 2026 · 23:29',at:'2026-09-06T23:29:00'},
    {id:'la0036',leadId:'ld014',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Rahmat',at:'2026-08-20T23:29:00'},
    {id:'la0037',leadId:'ld015',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'17 Aug 2026 · 22:03',at:'2026-08-14T22:03:00'},
    {id:'la0038',leadId:'ld015',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'16 Sep 2026 · 11:03',at:'2026-09-15T11:03:00'},
    {id:'la0039',leadId:'ld015',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'14 Aug 2026 · 20:03',at:'2026-08-07T20:03:00'},
    {id:'la0040',leadId:'ld015',type:'status',actor:'u1',text:'Status: New → Qualified',detail:'Budget OK',at:'2026-08-08T13:03:00'},
    {id:'la0041',leadId:'ld016',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Lim',at:'2026-07-31T18:47:00'},
    {id:'la0042',leadId:'ld016',type:'status',actor:'system',text:'Status: New → Contacted',detail:'DM identified',at:'2026-08-14T03:47:00'},
    {id:'la0043',leadId:'ld016',type:'activity',actor:'system',text:'Menjadwalkan demo',detail:'16 Jul 2026 · 01:47',at:'2026-07-15T01:47:00'},
    {id:'la0044',leadId:'ld016',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Lim',at:'2026-07-19T23:47:00'},
    {id:'la0045',leadId:'ld017',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Irma',at:'2026-08-28T00:27:00'},
    {id:'la0046',leadId:'ld017',type:'activity',actor:'system',text:'Menjadwalkan demo',detail:'25 Jul 2026 · 22:27',at:'2026-07-23T22:27:00'},
    {id:'la0047',leadId:'ld018',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'01 Sep 2026 · 20:31',at:'2026-08-29T20:31:00'},
    {id:'la0048',leadId:'ld019',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #8933',at:'2026-08-24T15:14:00'},
    {id:'la0049',leadId:'ld020',type:'status',actor:'system',text:'Status: Qualified → Qualified',detail:null,at:'2026-08-09T18:19:00'},
    {id:'la0050',leadId:'ld020',type:'status',actor:'system',text:'Status: Qualified → Negotiation',detail:'Demo completed',at:'2026-08-06T19:19:00'},
    {id:'la0051',leadId:'ld020',type:'activity',actor:'system',text:'Menjadwalkan demo',detail:'24 Aug 2026 · 10:19',at:'2026-08-17T10:19:00'},
    {id:'la0052',leadId:'ld021',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #1986',at:'2026-09-03T16:05:00'},
    {id:'la0053',leadId:'ld021',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Butuh approval manajemen"',at:'2026-08-07T16:05:00'},
    {id:'la0054',leadId:'ld021',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-08-10T14:05:00'},
    {id:'la0055',leadId:'ld022',type:'activity',actor:'u1',text:'Menjadwalkan call',detail:'22 Sep 2026 · 00:45',at:'2026-09-18T00:45:00'},
    {id:'la0056',leadId:'ld022',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #5352',at:'2026-08-30T22:45:00'},
    {id:'la0057',leadId:'ld023',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Dedi',at:'2026-09-09T17:44:00'},
    {id:'la0058',leadId:'ld024',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Rahmat',at:'2026-08-13T21:41:00'},
    {id:'la0059',leadId:'ld024',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Butuh approval manajemen"',at:'2026-08-13T22:41:00'},
    {id:'la0060',leadId:'ld024',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'07 Sep 2026 · 22:41',at:'2026-09-03T22:41:00'},
    {id:'la0061',leadId:'ld025',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #8941',at:'2026-09-01T20:23:00'},
    {id:'la0062',leadId:'ld025',type:'status',actor:'u1',text:'Status: Contacted → Qualified',detail:'DM identified',at:'2026-09-18T01:23:00'},
    {id:'la0063',leadId:'ld025',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #2858',at:'2026-09-10T17:23:00'},
    {id:'la0064',leadId:'ld026',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Nita',at:'2026-08-13T03:15:00'},
    {id:'la0065',leadId:'ld026',type:'status',actor:'system',text:'Status: Qualified → Negotiation',detail:'Budget OK',at:'2026-08-10T02:15:00'},
    {id:'la0066',leadId:'ld026',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #9903',at:'2026-08-21T20:15:00'},
    {id:'la0067',leadId:'ld027',type:'status',actor:'u1',text:'Status: Proposal → Contacted',detail:null,at:'2026-09-09T16:45:00'},
    {id:'la0068',leadId:'ld027',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Dian',at:'2026-08-21T16:45:00'},
    {id:'la0069',leadId:'ld027',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'09 Sep 2026 · 00:45',at:'2026-09-03T00:45:00'},
    {id:'la0070',leadId:'ld028',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Sudah follow up"',at:'2026-09-17T11:40:00'},
    {id:'la0071',leadId:'ld028',type:'status',actor:'u1',text:'Status: Qualified → Negotiation',detail:'Budget OK',at:'2026-09-17T16:40:00'},
    {id:'la0072',leadId:'ld028',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #3950',at:'2026-09-19T20:40:00'},
    {id:'la0073',leadId:'ld028',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-09-14T20:40:00'},
    {id:'la0074',leadId:'ld029',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Maya',at:'2026-09-22T00:57:00'},
    {id:'la0075',leadId:'ld030',type:'status',actor:'u1',text:'Status: Proposal → Proposal',detail:'Pain confirmed',at:'2026-09-13T19:15:00'},
    {id:'la0076',leadId:'ld030',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #4770',at:'2026-09-07T16:15:00'},
    {id:'la0077',leadId:'ld030',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-08-31T12:15:00'},
    {id:'la0078',leadId:'ld031',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #5465',at:'2026-09-05T23:02:00'},
    {id:'la0079',leadId:'ld031',type:'activity',actor:'system',text:'Menjadwalkan demo',detail:'19 Sep 2026 · 03:02',at:'2026-09-13T03:02:00'},
    {id:'la0080',leadId:'ld032',type:'activity',actor:'u1',text:'Menjadwalkan call',detail:'12 Aug 2026 · 18:16',at:'2026-08-08T18:16:00'},
    {id:'la0081',leadId:'ld032',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #4626',at:'2026-09-06T13:16:00'},
    {id:'la0082',leadId:'ld032',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Irma',at:'2026-09-15T12:16:00'},
    {id:'la0083',leadId:'ld032',type:'status',actor:'u1',text:'Status: New → Proposal',detail:'Demo completed',at:'2026-08-10T08:16:00'},
    {id:'la0084',leadId:'ld033',type:'status',actor:'system',text:'Status: Proposal → Negotiation',detail:'Budget OK',at:'2026-09-13T17:41:00'},
    {id:'la0085',leadId:'ld033',type:'status',actor:'system',text:'Status: Qualified → Contacted',detail:'Demo completed',at:'2026-09-13T22:41:00'},
    {id:'la0086',leadId:'ld033',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Sudah follow up"',at:'2026-09-05T21:41:00'},
    {id:'la0087',leadId:'ld034',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-07-13T15:37:00'},
    {id:'la0088',leadId:'ld034',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #2801',at:'2026-08-14T23:37:00'},
    {id:'la0089',leadId:'ld034',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-07-14T16:37:00'},
    {id:'la0090',leadId:'ld035',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #1510',at:'2026-08-25T23:37:00'},
    {id:'la0091',leadId:'ld036',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Bayu',at:'2026-09-19T22:38:00'},
    {id:'la0092',leadId:'ld036',type:'status',actor:'u1',text:'Status: Contacted → Negotiation',detail:'Demo completed',at:'2026-09-12T23:38:00'},
    {id:'la0093',leadId:'ld036',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Bayu',at:'2026-09-16T20:38:00'},
    {id:'la0094',leadId:'ld037',type:'status',actor:'system',text:'Status: Contacted → Contacted',detail:'Proposal sent',at:'2026-08-13T03:04:00'},
    {id:'la0095',leadId:'ld037',type:'status',actor:'system',text:'Status: Proposal → Contacted',detail:'DM identified',at:'2026-08-17T20:04:00'},
    {id:'la0096',leadId:'ld037',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'12 Jul 2026 · 00:04',at:'2026-07-10T00:04:00'},
    {id:'la0097',leadId:'ld037',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-07-09T20:04:00'},
    {id:'la0098',leadId:'ld038',type:'status',actor:'u1',text:'Status: New → Contacted',detail:null,at:'2026-09-02T23:44:00'},
    {id:'la0099',leadId:'ld038',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Hadi',at:'2026-09-11T19:44:00'},
    {id:'la0100',leadId:'ld038',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Butuh approval manajemen"',at:'2026-09-09T16:44:00'},
    {id:'la0101',leadId:'ld038',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #3549',at:'2026-09-17T13:44:00'},
    {id:'la0102',leadId:'ld039',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Dewi',at:'2026-08-03T18:17:00'},
    {id:'la0103',leadId:'ld039',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #4612',at:'2026-09-07T18:17:00'},
    {id:'la0104',leadId:'ld039',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #5938',at:'2026-07-30T14:17:00'},
    {id:'la0105',leadId:'ld040',type:'status',actor:'system',text:'Status: New → Negotiation',detail:'Pain confirmed',at:'2026-08-22T21:08:00'},
    {id:'la0106',leadId:'ld040',type:'status',actor:'system',text:'Status: Proposal → Negotiation',detail:null,at:'2026-09-21T15:08:00'},
    {id:'la0107',leadId:'ld040',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'07 Aug 2026 · 16:08',at:'2026-08-04T16:08:00'},
    {id:'la0108',leadId:'ld041',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #6752',at:'2026-09-03T02:37:00'},
    {id:'la0109',leadId:'ld042',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-08-28T16:29:00'},
    {id:'la0110',leadId:'ld042',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'11 Aug 2026 · 00:29',at:'2026-08-08T00:29:00'},
    {id:'la0111',leadId:'ld042',type:'activity',actor:'system',text:'Menjadwalkan meeting',detail:'01 Sep 2026 · 22:29',at:'2026-08-31T22:29:00'},
    {id:'la0112',leadId:'ld043',type:'activity',actor:'u1',text:'Menjadwalkan call',detail:'22 Sep 2026 · 16:58',at:'2026-09-21T16:58:00'},
    {id:'la0113',leadId:'ld044',type:'status',actor:'u1',text:'Status: Proposal → Proposal',detail:'DM identified',at:'2026-08-24T15:49:00'},
    {id:'la0114',leadId:'ld044',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'11 Aug 2026 · 23:49',at:'2026-08-08T23:49:00'},
    {id:'la0115',leadId:'ld044',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Dani',at:'2026-08-11T23:49:00'},
    {id:'la0116',leadId:'ld045',type:'activity',actor:'system',text:'Menjadwalkan meeting',detail:'18 Aug 2026 · 20:11',at:'2026-08-12T20:11:00'},
    {id:'la0117',leadId:'ld046',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-08-21T02:51:00'},
    {id:'la0118',leadId:'ld046',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-09-01T20:51:00'},
    {id:'la0119',leadId:'ld046',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-08-12T03:51:00'},
    {id:'la0120',leadId:'ld047',type:'visit',actor:'system',text:'Visit dijadwalkan ulang',detail:'Visit #3042',at:'2026-07-19T21:55:00'},
    {id:'la0121',leadId:'ld047',type:'status',actor:'u1',text:'Status: Proposal → Qualified',detail:'Demo completed',at:'2026-07-26T14:55:00'},
    {id:'la0122',leadId:'ld047',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Sudah follow up"',at:'2026-09-01T15:55:00'},
    {id:'la0123',leadId:'ld048',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-09-18T17:59:00'},
    {id:'la0124',leadId:'ld048',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Arief',at:'2026-09-21T22:59:00'},
    {id:'la0125',leadId:'ld049',type:'status',actor:'u1',text:'Status: New → Qualified',detail:null,at:'2026-09-14T18:03:00'},
    {id:'la0126',leadId:'ld050',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'21 Jul 2026 · 18:04',at:'2026-07-18T18:04:00'},
    {id:'la0127',leadId:'ld050',type:'status',actor:'system',text:'Status: New → Proposal',detail:'Proposal sent',at:'2026-08-27T15:04:00'},
    {id:'la0128',leadId:'ld050',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-09-14T00:04:00'},
    {id:'la0129',leadId:'ld051',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'19 Sep 2026 · 23:56',at:'2026-09-16T23:56:00'},
    {id:'la0130',leadId:'ld051',type:'status',actor:'system',text:'Status: Qualified → Contacted',detail:'DM identified',at:'2026-09-21T16:56:00'},
    {id:'la0131',leadId:'ld051',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Siti',at:'2026-09-21T18:56:00'},
    {id:'la0132',leadId:'ld051',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'20 Sep 2026 · 18:56',at:'2026-09-17T18:56:00'},
    {id:'la0133',leadId:'ld052',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Yoga',at:'2026-09-16T20:42:00'},
    {id:'la0134',leadId:'ld052',type:'activity',actor:'u1',text:'Menjadwalkan demo',detail:'26 Sep 2026 · 19:42',at:'2026-09-20T19:42:00'},
    {id:'la0135',leadId:'ld053',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Fikri',at:'2026-09-16T15:02:00'},
    {id:'la0136',leadId:'ld053',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Fikri',at:'2026-08-22T20:02:00'},
    {id:'la0137',leadId:'ld053',type:'status',actor:'system',text:'Status: Qualified → Negotiation',detail:'DM identified',at:'2026-09-17T17:02:00'},
    {id:'la0138',leadId:'ld054',type:'status',actor:'system',text:'Status: Qualified → Contacted',detail:'Proposal sent',at:'2026-09-09T01:13:00'},
    {id:'la0139',leadId:'ld054',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'06 Sep 2026 · 02:13',at:'2026-08-30T02:13:00'},
    {id:'la0140',leadId:'ld054',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #3275',at:'2026-09-02T16:13:00'},
    {id:'la0141',leadId:'ld054',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Lim',at:'2026-08-20T20:13:00'},
    {id:'la0142',leadId:'ld055',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-09-17T04:26:00'},
    {id:'la0143',leadId:'ld055',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Sudah follow up"',at:'2026-08-19T00:26:00'},
    {id:'la0144',leadId:'ld055',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #3653',at:'2026-07-31T20:26:00'},
    {id:'la0145',leadId:'ld056',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #6531',at:'2026-09-14T18:17:00'},
    {id:'la0146',leadId:'ld056',type:'status',actor:'system',text:'Status: Qualified → Qualified',detail:'Proposal sent',at:'2026-07-12T16:17:00'},
    {id:'la0147',leadId:'ld057',type:'activity',actor:'u1',text:'Menjadwalkan demo',detail:'10 Aug 2026 · 01:19',at:'2026-08-06T01:19:00'},
    {id:'la0148',leadId:'ld057',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'02 Sep 2026 · 22:19',at:'2026-08-30T22:19:00'},
    {id:'la0149',leadId:'ld058',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #9148',at:'2026-09-02T21:15:00'},
    {id:'la0150',leadId:'ld058',type:'status',actor:'system',text:'Status: Proposal → Qualified',detail:'Budget OK',at:'2026-08-24T22:15:00'},
    {id:'la0151',leadId:'ld058',type:'status',actor:'u1',text:'Status: Proposal → Negotiation',detail:'DM identified',at:'2026-07-11T18:15:00'},
    {id:'la0152',leadId:'ld058',type:'status',actor:'system',text:'Status: Qualified → Proposal',detail:'Demo completed',at:'2026-08-29T16:15:00'},
    {id:'la0153',leadId:'ld059',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #4261',at:'2026-08-27T04:28:00'},
    {id:'la0154',leadId:'ld059',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #3245',at:'2026-08-05T16:28:00'},
    {id:'la0155',leadId:'ld059',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Dewi',at:'2026-09-05T23:28:00'},
    {id:'la0156',leadId:'ld060',type:'status',actor:'system',text:'Status: New → Negotiation',detail:'Proposal sent',at:'2026-09-06T22:21:00'},
    {id:'la0157',leadId:'ld060',type:'status',actor:'u1',text:'Status: Qualified → Qualified',detail:null,at:'2026-09-22T00:21:00'},
    {id:'la0158',leadId:'ld060',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #7229',at:'2026-09-13T19:21:00'},
    {id:'la0159',leadId:'ld060',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Butuh approval manajemen"',at:'2026-08-17T02:21:00'},
    {id:'la0160',leadId:'ld061',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #8531',at:'2026-08-22T20:55:00'},
    {id:'la0161',leadId:'ld061',type:'visit',actor:'system',text:'Visit dijadwalkan ulang',detail:'Visit #5331',at:'2026-08-20T01:55:00'},
    {id:'la0162',leadId:'ld061',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-08-05T19:55:00'},
    {id:'la0163',leadId:'ld061',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-08-13T03:55:00'},
    {id:'la0164',leadId:'ld062',type:'activity',actor:'system',text:'Menjadwalkan demo',detail:'11 Sep 2026 · 02:24',at:'2026-09-05T02:24:00'},
    {id:'la0165',leadId:'ld063',type:'status',actor:'u1',text:'Status: Contacted → Contacted',detail:'Proposal sent',at:'2026-09-12T23:03:00'},
    {id:'la0166',leadId:'ld063',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Gilang',at:'2026-09-11T18:03:00'},
    {id:'la0167',leadId:'ld063',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-09-15T15:03:00'},
    {id:'la0168',leadId:'ld063',type:'status',actor:'u1',text:'Status: New → Qualified',detail:'Proposal sent',at:'2026-09-20T23:03:00'},
    {id:'la0169',leadId:'ld064',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'15 Sep 2026 · 18:00',at:'2026-09-13T18:00:00'},
    {id:'la0170',leadId:'ld064',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'30 Aug 2026 · 20:00',at:'2026-08-27T20:00:00'},
    {id:'la0171',leadId:'ld064',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Rani',at:'2026-08-31T19:00:00'},
    {id:'la0172',leadId:'ld065',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-08-31T19:32:00'},
    {id:'la0173',leadId:'ld065',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'01 Sep 2026 · 17:32',at:'2026-08-25T17:32:00'},
    {id:'la0174',leadId:'ld066',type:'status',actor:'u1',text:'Status: Qualified → Qualified',detail:'Budget OK',at:'2026-09-11T12:42:00'},
    {id:'la0175',leadId:'ld066',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Nina',at:'2026-08-26T15:42:00'},
    {id:'la0176',leadId:'ld066',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Nina',at:'2026-09-13T16:42:00'},
    {id:'la0177',leadId:'ld067',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-09-18T01:07:00'},
    {id:'la0178',leadId:'ld067',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Sudah follow up"',at:'2026-09-22T00:07:00'},
    {id:'la0179',leadId:'ld068',type:'status',actor:'system',text:'Status: New → Contacted',detail:'Pain confirmed',at:'2026-09-09T13:25:00'},
    {id:'la0180',leadId:'ld069',type:'status',actor:'system',text:'Status: Qualified → Negotiation',detail:null,at:'2026-09-21T14:05:00'},
    {id:'la0181',leadId:'ld069',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #8546',at:'2026-08-28T17:05:00'},
    {id:'la0182',leadId:'ld070',type:'status',actor:'u1',text:'Status: Contacted → Qualified',detail:'Pain confirmed',at:'2026-09-03T18:04:00'},
    {id:'la0183',leadId:'ld070',type:'visit',actor:'system',text:'Visit dijadwalkan ulang',detail:'Visit #6224',at:'2026-08-31T14:04:00'},
    {id:'la0184',leadId:'ld071',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #7688',at:'2026-08-22T04:56:00'},
    {id:'la0185',leadId:'ld071',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'31 Aug 2026 · 19:56',at:'2026-08-29T19:56:00'},
    {id:'la0186',leadId:'ld071',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'01 Aug 2026 · 05:56',at:'2026-07-31T05:56:00'},
    {id:'la0187',leadId:'ld071',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Sinta',at:'2026-09-22T01:56:00'},
    {id:'la0188',leadId:'ld072',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-08-11T18:03:00'},
    {id:'la0189',leadId:'ld073',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Budi',at:'2026-09-13T00:58:00'},
    {id:'la0190',leadId:'ld073',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'07 Sep 2026 · 19:58',at:'2026-09-03T19:58:00'},
    {id:'la0191',leadId:'ld073',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Budi',at:'2026-09-19T19:58:00'},
    {id:'la0192',leadId:'ld073',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'10 Sep 2026 · 20:58',at:'2026-09-05T20:58:00'},
    {id:'la0193',leadId:'ld074',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #5216',at:'2026-09-16T23:14:00'},
    {id:'la0194',leadId:'ld074',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Andi',at:'2026-09-10T15:14:00'},
    {id:'la0195',leadId:'ld074',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-09-01T00:14:00'},
    {id:'la0196',leadId:'ld074',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Sudah follow up"',at:'2026-09-13T23:14:00'},
    {id:'la0197',leadId:'ld075',type:'status',actor:'system',text:'Status: Proposal → Contacted',detail:'Pain confirmed',at:'2026-07-03T19:04:00'},
    {id:'la0198',leadId:'ld075',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #8054',at:'2026-08-08T11:04:00'},
    {id:'la0199',leadId:'ld075',type:'status',actor:'system',text:'Status: Contacted → Qualified',detail:'Budget OK',at:'2026-07-15T19:04:00'},
    {id:'la0200',leadId:'ld075',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'07 Aug 2026 · 23:04',at:'2026-08-06T23:04:00'},
    {id:'la0201',leadId:'ld076',type:'status',actor:'system',text:'Status: Proposal → Negotiation',detail:null,at:'2026-09-18T10:25:00'},
    {id:'la0202',leadId:'ld077',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-09-07T08:59:00'},
    {id:'la0203',leadId:'ld078',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #2600',at:'2026-09-19T21:21:00'},
    {id:'la0204',leadId:'ld079',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Siti',at:'2026-07-25T22:50:00'},
    {id:'la0205',leadId:'ld079',type:'status',actor:'system',text:'Status: Contacted → Contacted',detail:'Pain confirmed',at:'2026-09-19T16:50:00'},
    {id:'la0206',leadId:'ld079',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Butuh approval manajemen"',at:'2026-08-19T23:50:00'},
    {id:'la0207',leadId:'ld079',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Siti',at:'2026-08-11T17:50:00'},
    {id:'la0208',leadId:'ld080',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Nina',at:'2026-08-29T18:28:00'},
    {id:'la0209',leadId:'ld080',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Nina',at:'2026-09-01T01:28:00'},
    {id:'la0210',leadId:'ld080',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #7237',at:'2026-09-14T16:28:00'},
    {id:'la0211',leadId:'ld081',type:'status',actor:'system',text:'Status: New → Negotiation',detail:'DM identified',at:'2026-08-07T16:30:00'},
    {id:'la0212',leadId:'ld081',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'03 Sep 2026 · 17:30',at:'2026-08-27T17:30:00'},
    {id:'la0213',leadId:'ld081',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'23 Aug 2026 · 21:30',at:'2026-08-19T21:30:00'},
    {id:'la0214',leadId:'ld081',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-08-24T17:30:00'},
    {id:'la0215',leadId:'ld082',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Lestari',at:'2026-09-12T13:37:00'},
    {id:'la0216',leadId:'ld083',type:'visit',actor:'system',text:'Visit dijadwalkan ulang',detail:'Visit #7547',at:'2026-09-02T03:25:00'},
    {id:'la0217',leadId:'ld084',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #1402',at:'2026-09-14T19:44:00'},
    {id:'la0218',leadId:'ld084',type:'status',actor:'u1',text:'Status: New → Contacted',detail:null,at:'2026-08-18T23:44:00'},
    {id:'la0219',leadId:'ld084',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'27 Aug 2026 · 22:44',at:'2026-08-20T22:44:00'},
    {id:'la0220',leadId:'ld084',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #2599',at:'2026-09-11T22:44:00'},
    {id:'la0221',leadId:'ld085',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-09-03T19:43:00'},
    {id:'la0222',leadId:'ld085',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Dani',at:'2026-09-03T09:43:00'},
    {id:'la0223',leadId:'ld085',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Dani',at:'2026-09-15T15:43:00'},
    {id:'la0224',leadId:'ld085',type:'status',actor:'u1',text:'Status: Qualified → Contacted',detail:'Proposal sent',at:'2026-08-22T12:43:00'},
    {id:'la0225',leadId:'ld086',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #5873',at:'2026-08-31T01:33:00'},
    {id:'la0226',leadId:'ld086',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-09-08T16:33:00'},
    {id:'la0227',leadId:'ld086',type:'status',actor:'u1',text:'Status: Contacted → Negotiation',detail:'Demo completed',at:'2026-08-30T20:33:00'},
    {id:'la0228',leadId:'ld086',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #8973',at:'2026-09-12T21:33:00'},
    {id:'la0229',leadId:'ld087',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Mega',at:'2026-09-22T02:08:00'},
    {id:'la0230',leadId:'ld087',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Mega',at:'2026-09-20T16:08:00'},
    {id:'la0231',leadId:'ld087',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-09-21T15:08:00'},
    {id:'la0232',leadId:'ld087',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #9115',at:'2026-09-21T17:08:00'},
    {id:'la0233',leadId:'ld088',type:'status',actor:'system',text:'Status: Contacted → Qualified',detail:null,at:'2026-09-20T23:19:00'},
    {id:'la0234',leadId:'ld088',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #3281',at:'2026-09-18T17:19:00'},
    {id:'la0235',leadId:'ld088',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-09-20T11:19:00'},
    {id:'la0236',leadId:'ld088',type:'visit',actor:'system',text:'Visit dijadwalkan ulang',detail:'Visit #3758',at:'2026-09-12T20:19:00'},
    {id:'la0237',leadId:'ld089',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-09-03T20:44:00'},
    {id:'la0238',leadId:'ld089',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Fajar',at:'2026-08-21T20:44:00'},
    {id:'la0239',leadId:'ld089',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Fajar',at:'2026-09-18T21:44:00'},
    {id:'la0240',leadId:'ld089',type:'activity',actor:'u1',text:'Menjadwalkan demo',detail:'20 Sep 2026 · 17:44',at:'2026-09-15T17:44:00'},
    {id:'la0241',leadId:'ld090',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #1793',at:'2026-09-21T18:31:00'},
    {id:'la0242',leadId:'ld090',type:'status',actor:'u1',text:'Status: Proposal → Contacted',detail:'Pain confirmed',at:'2026-09-07T23:31:00'},
    {id:'la0243',leadId:'ld091',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Budi',at:'2026-09-18T17:16:00'},
    {id:'la0244',leadId:'ld092',type:'status',actor:'u1',text:'Status: Contacted → Negotiation',detail:'Pain confirmed',at:'2026-09-19T04:14:00'},
    {id:'la0245',leadId:'ld092',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Hendra',at:'2026-09-08T04:14:00'},
    {id:'la0246',leadId:'ld092',type:'status',actor:'u1',text:'Status: Qualified → Qualified',detail:'Demo completed',at:'2026-09-15T22:14:00'},
    {id:'la0247',leadId:'ld093',type:'status',actor:'system',text:'Status: New → Negotiation',detail:'DM identified',at:'2026-08-29T22:58:00'},
    {id:'la0248',leadId:'ld094',type:'status',actor:'system',text:'Status: Proposal → Contacted',detail:'Budget OK',at:'2026-08-05T19:49:00'},
    {id:'la0249',leadId:'ld094',type:'visit',actor:'system',text:'Visit disetujui',detail:'Visit #6916',at:'2026-07-15T20:49:00'},
    {id:'la0250',leadId:'ld094',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-08-24T21:49:00'},
    {id:'la0251',leadId:'ld095',type:'visit',actor:'u1',text:'Visit disetujui',detail:'Visit #6077',at:'2026-08-28T15:02:00'},
    {id:'la0252',leadId:'ld096',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Ani',at:'2026-09-12T18:19:00'},
    {id:'la0253',leadId:'ld097',type:'activity',actor:'u1',text:'Menjadwalkan meeting',detail:'24 Sep 2026 · 14:31',at:'2026-09-21T14:31:00'},
    {id:'la0254',leadId:'ld098',type:'status',actor:'u1',text:'Status: Proposal → Qualified',detail:'Budget OK',at:'2026-09-19T14:57:00'},
    {id:'la0255',leadId:'ld098',type:'visit',actor:'system',text:'Visit selesai',detail:'Visit #5067',at:'2026-09-15T12:57:00'},
    {id:'la0256',leadId:'ld099',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'02 Sep 2026 · 19:51',at:'2026-09-01T19:51:00'},
    {id:'la0257',leadId:'ld099',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-09-08T20:51:00'},
    {id:'la0258',leadId:'ld099',type:'created',actor:'system',text:'Lead dibuat',detail:'Assignee: Dian',at:'2026-09-10T20:51:00'},
    {id:'la0259',leadId:'ld100',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Ilham',at:'2026-08-31T08:14:00'},
    {id:'la0260',leadId:'ld100',type:'activity',actor:'system',text:'Menjadwalkan call',detail:'12 Aug 2026 · 08:14',at:'2026-08-05T08:14:00'},
    {id:'la0261',leadId:'ld101',type:'activity',actor:'system',text:'Menjadwalkan demo',detail:'22 Sep 2026 · 04:36',at:'2026-09-19T04:36:00'},
    {id:'la0262',leadId:'ld101',type:'activity',actor:'u1',text:'Menjadwalkan call',detail:'17 Sep 2026 · 18:36',at:'2026-09-15T18:36:00'},
    {id:'la0263',leadId:'ld101',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Minta demo"',at:'2026-09-13T19:36:00'},
    {id:'la0264',leadId:'ld102',type:'activity',actor:'system',text:'Menjadwalkan meeting',detail:'24 Sep 2026 · 17:10',at:'2026-09-18T17:10:00'},
    {id:'la0265',leadId:'ld102',type:'activity',actor:'system',text:'Menjadwalkan visit',detail:'18 Sep 2026 · 09:10',at:'2026-09-11T09:10:00'},
    {id:'la0266',leadId:'ld103',type:'status',actor:'u1',text:'Status: Contacted → Negotiation',detail:'Budget OK',at:'2026-09-20T09:53:00'},
    {id:'la0267',leadId:'ld103',type:'activity',actor:'u1',text:'Menjadwalkan visit',detail:'21 Sep 2026 · 08:53',at:'2026-09-20T08:53:00'},
    {id:'la0268',leadId:'ld103',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #9128',at:'2026-09-21T19:53:00'},
    {id:'la0269',leadId:'ld104',type:'status',actor:'u1',text:'Status: Contacted → Negotiation',detail:'Budget OK',at:'2026-09-10T14:39:00'},
    {id:'la0270',leadId:'ld105',type:'activity',actor:'system',text:'Menjadwalkan meeting',detail:'22 Sep 2026 · 20:32',at:'2026-09-15T20:32:00'},
    {id:'la0271',leadId:'ld106',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Butuh approval manajemen"',at:'2026-09-10T23:17:00'},
    {id:'la0272',leadId:'ld106',type:'visit',actor:'u1',text:'Visit dijadwalkan ulang',detail:'Visit #6761',at:'2026-08-22T22:17:00'},
    {id:'la0273',leadId:'ld107',type:'activity',actor:'u1',text:'Menjadwalkan demo',detail:'22 Sep 2026 · 10:14',at:'2026-09-21T10:14:00'},
    {id:'la0274',leadId:'ld107',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Respons cepat"',at:'2026-09-19T19:14:00'},
    {id:'la0275',leadId:'ld108',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #5825',at:'2026-08-22T16:10:00'},
    {id:'la0276',leadId:'ld108',type:'comment',actor:'system',text:'Menambahkan komentar',detail:'"Budget disetujui"',at:'2026-08-11T21:10:00'},
    {id:'la0277',leadId:'ld109',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Ilham',at:'2026-07-21T14:21:00'},
    {id:'la0278',leadId:'ld109',type:'comment',actor:'u1',text:'Menambahkan komentar',detail:'"Tertarik produk"',at:'2026-07-28T15:21:00'},
    {id:'la0279',leadId:'ld109',type:'status',actor:'system',text:'Status: Proposal → Negotiation',detail:'Budget OK',at:'2026-07-26T16:21:00'},
    {id:'la0280',leadId:'ld110',type:'status',actor:'u1',text:'Status: New → Contacted',detail:'DM identified',at:'2026-09-03T14:28:00'},
    {id:'la0281',leadId:'ld110',type:'created',actor:'u1',text:'Lead dibuat',detail:'Assignee: Eka',at:'2026-08-29T21:28:00'},
    {id:'la0282',leadId:'ld110',type:'visit',actor:'u1',text:'Visit selesai',detail:'Visit #8909',at:'2026-09-21T11:28:00'},
  ],

  visits:[
    {id:'vs001',leadId:'ld013',assignee:'u1',status:'approved',outcome:'visited',plannedAt:'2026-09-21T17:00:00',checkedInAt:'2026-09-21T18:00:00',closedAt:'2026-09-21T22:00:00',location:'Kantor PT Sentosa',note:'Presentasi proposal',approval:{by:'u3',at:'2026-09-21T22:00:00',note:'Sesuai jadwal'}},
    {id:'vs002',leadId:'ld024',assignee:'u1',status:'approved',outcome:'visited',plannedAt:'2026-09-17T17:00:00',checkedInAt:'2026-09-17T20:00:00',closedAt:'2026-09-17T22:00:00',location:'Gedung Wisma 46',note:'Negosiasi harga',approval:{by:'u3',at:'2026-09-17T22:00:00',note:'Approved'}},
    {id:'vs003',leadId:'ld028',assignee:'u4',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-19T15:00:00',checkedInAt:'2026-09-19T16:00:00',closedAt:null,location:'Kantor PT Sentosa',note:'Serah terima',approval:null},
    {id:'vs004',leadId:'ld022',assignee:'u4',status:'on_plan',outcome:null,plannedAt:'2026-09-30T13:00:00',checkedInAt:null,closedAt:null,location:'Kantor PT Sentosa',note:'Presentasi proposal',approval:null},
    {id:'vs005',leadId:'ld018',assignee:'u4',status:'on_plan',outcome:null,plannedAt:'2026-09-28T11:00:00',checkedInAt:null,closedAt:null,location:'Kantor Pusat',note:'Visit follow-up',approval:null},
    {id:'vs006',leadId:'ld015',assignee:'u1',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-29T08:00:00',checkedInAt:'2026-09-29T10:00:00',closedAt:null,location:'Mall Central Park',note:'Demo produk',approval:null},
    {id:'vs007',leadId:'ld024',assignee:'u1',status:'rejected',outcome:'visited',plannedAt:'2026-09-20T16:00:00',checkedInAt:'2026-09-20T17:00:00',closedAt:'2026-09-20T20:00:00',location:'Mall Central Park',note:'Negosiasi harga',approval:{by:'u3',at:'2026-09-20T20:00:00',rejected:true,note:'Foto tidak jelas'}},
    {id:'vs008',leadId:'ld022',assignee:'u1',status:'approved',outcome:'visited',plannedAt:'2026-09-17T14:00:00',checkedInAt:'2026-09-17T14:00:00',closedAt:'2026-09-17T19:00:00',location:'Ruko Blok A',note:'Presentasi proposal',approval:{by:'u3',at:'2026-09-17T19:00:00',note:'Good visit'}},
    {id:'vs009',leadId:'ld005',assignee:'u4',status:'approved',outcome:'visited',plannedAt:'2026-09-21T08:00:00',checkedInAt:'2026-09-21T09:00:00',closedAt:'2026-09-21T15:00:00',location:'Mall Central Park',note:'Presentasi proposal',approval:{by:'u3',at:'2026-09-21T15:00:00',note:'Good visit'}},
    {id:'vs010',leadId:'ld023',assignee:'u1',status:'rejected',outcome:'visited',plannedAt:'2026-09-16T10:00:00',checkedInAt:'2026-09-16T11:00:00',closedAt:'2026-09-16T18:00:00',location:'Kantor PT Sentosa',note:'Visit follow-up',approval:{by:'u3',at:'2026-09-16T18:00:00',rejected:true,note:'Lokasi salah'}},
    {id:'vs011',leadId:'ld005',assignee:'u1',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-20T10:00:00',checkedInAt:'2026-09-20T13:00:00',closedAt:null,location:'Mall Central Park',note:'Serah terima',approval:null},
    {id:'vs012',leadId:'ld011',assignee:'u1',status:'rejected',outcome:'visited',plannedAt:'2026-09-22T12:00:00',checkedInAt:'2026-09-22T12:00:00',closedAt:'2026-09-22T18:00:00',location:'Kantor Pusat',note:'Presentasi proposal',approval:{by:'u3',at:'2026-09-22T18:00:00',rejected:true,note:'Foto tidak jelas'}},
    {id:'vs013',leadId:'ld001',assignee:'u4',status:'on_plan',outcome:null,plannedAt:'2026-09-25T11:00:00',checkedInAt:null,closedAt:null,location:'Ruko Blok A',note:'Presentasi proposal',approval:null},
    {id:'vs014',leadId:'ld027',assignee:'u1',status:'approved',outcome:'visited',plannedAt:'2026-09-27T14:00:00',checkedInAt:'2026-09-27T16:00:00',closedAt:'2026-09-27T22:00:00',location:'Kantor PT Sentosa',note:'Presentasi proposal',approval:{by:'u3',at:'2026-09-27T22:00:00',note:'OK'}},
    {id:'vs015',leadId:'ld024',assignee:'u1',status:'approved',outcome:'visited',plannedAt:'2026-09-29T11:00:00',checkedInAt:'2026-09-29T13:00:00',closedAt:'2026-09-29T16:00:00',location:'Gedung Wisma 46',note:'Demo produk',approval:{by:'u3',at:'2026-09-29T16:00:00',note:'Good visit'}},
    {id:'vs016',leadId:'ld025',assignee:'u1',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-27T12:00:00',checkedInAt:'2026-09-27T15:00:00',closedAt:null,location:'Ruko Blok A',note:'Negosiasi harga',approval:null},
    {id:'vs017',leadId:'ld030',assignee:'u4',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-17T16:00:00',checkedInAt:'2026-09-17T18:00:00',closedAt:null,location:'Ruko Blok A',note:'Serah terima',approval:null},
    {id:'vs018',leadId:'ld005',assignee:'u1',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-28T12:00:00',checkedInAt:'2026-09-28T15:00:00',closedAt:null,location:'Gedung Wisma 46',note:'Negosiasi harga',approval:null},
    {id:'vs019',leadId:'ld022',assignee:'u1',status:'rejected',outcome:'visited',plannedAt:'2026-09-21T14:00:00',checkedInAt:'2026-09-21T16:00:00',closedAt:'2026-09-21T19:00:00',location:'Gedung Wisma 46',note:'Presentasi proposal',approval:{by:'u3',at:'2026-09-21T19:00:00',rejected:true,note:'Lokasi salah'}},
    {id:'vs020',leadId:'ld028',assignee:'u1',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-20T12:00:00',checkedInAt:'2026-09-20T15:00:00',closedAt:null,location:'Ruko Blok A',note:'Presentasi proposal',approval:null},
    {id:'vs021',leadId:'ld022',assignee:'u1',status:'approved',outcome:'visited',plannedAt:'2026-09-15T09:00:00',checkedInAt:'2026-09-15T10:00:00',closedAt:'2026-09-15T13:00:00',location:'Kantor Pusat',note:'Negosiasi harga',approval:{by:'u3',at:'2026-09-15T13:00:00',note:'Good visit'}},
    {id:'vs022',leadId:'ld030',assignee:'u4',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-23T14:00:00',checkedInAt:'2026-09-23T17:00:00',closedAt:null,location:'Mall Central Park',note:'Visit follow-up',approval:null},
    {id:'vs023',leadId:'ld004',assignee:'u1',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-17T17:00:00',checkedInAt:'2026-09-17T17:00:00',closedAt:null,location:'Ruko Blok A',note:'Presentasi proposal',approval:null},
    {id:'vs024',leadId:'ld012',assignee:'u4',status:'waiting_review',outcome:'visited',plannedAt:'2026-09-21T09:00:00',checkedInAt:'2026-09-21T12:00:00',closedAt:null,location:'Mall Central Park',note:'Presentasi proposal',approval:null},
    {id:'vs025',leadId:'ld015',assignee:'u1',status:'approved',outcome:'visited',plannedAt:'2026-09-19T10:00:00',checkedInAt:'2026-09-19T13:00:00',closedAt:'2026-09-19T17:00:00',location:'Gedung Wisma 46',note:'Presentasi proposal',approval:{by:'u3',at:'2026-09-19T17:00:00',note:'Approved'}},
  ],

  // Notifications
  notifications:[
    {id:'n1',type:'message',title:'Pesan baru dari Yosep Danny',body:'Kalau sudah kirim tolong infokan resinya.',time:'2026-09-19T14:52:00',read:false,link:'conversation'},
    {id:'n2',type:'ticket',title:'Tiket baru: Order #8842',body:'Dibuat oleh Rani Wijaya',time:'2026-09-19T11:10:00',read:false,link:'ticketing'},
    {id:'n3',type:'broadcast',title:'Broadcast "Promo Lebaran" terkirim',body:'1.204 pesan berhasil dikirim',time:'2026-09-18T09:05:00',read:true,link:'broadcast/messages'},
    {id:'n4',type:'assignment',title:'Anda ditugaskan ke order #8800',body:'Oleh Sari Dewi',time:'2026-09-17T09:35:00',read:true,link:'ticketing'},
    {id:'n5',type:'lead',title:'Prospek baru: PT Global Tech',body:'Sumber: Broadcast, nilai Rp 35.000.000',time:'2026-09-19T08:00:00',read:false,link:'leads'},
  ],

  // Settings
  settings:{
    org:{name:'PT Satu Inbox',industry:'E-commerce',timezone:'Asia/Jakarta',lang:'id'},
    members:[], // mirrors agents
    roles:[
      {id:'r1',name:'Admin',perms:['all']},
      {id:'r2',name:'SPV',perms:['assign','view_all','manage_members']},
      {id:'r3',name:'Agent',perms:['reply','view_assigned']},
    ],
    teamInboxes:[
      {id:'ti1',name:'Tim Support A',description:'Support umum',agents:['u1','u2','u4'],sla:4},
      {id:'ti2',name:'Tim Support B',description:'Support merchant',agents:['u3','u5'],sla:8},
    ],
    sla:{firstResponse:60,resolveTime:240},
    channels:{
      whatsappApi:{connected:true,number:'+6281234567890',provider:'Meta Cloud API'},
      whatsappWeb:{connected:true,number:'+6289655057778',status:'active'},
      widget:{enabled:true,domain:'satuinbox.id',color:'#4f46e5'},
    },
    shiftHours:[
      {id:'sh1',name:'Shift Pagi',start:'08:00',end:'16:00',days:'Senin-Jumat'},
      {id:'sh2',name:'Shift Malam',start:'16:00',end:'00:00',days:'Senin-Jumat'},
      {id:'sh3',name:'Weekend',start:'09:00',end:'17:00',days:'Sabtu-Minggu'},
    ],
    tags:['VIP','Pelanggan','Merchant','Follow-up','Escalated'],
    macros:[
      {id:'mc1',name:'Greeting',reply:'Halo kak, terima kasih telah menghubungi kami. Ada yang bisa kami bantu?'},
      {id:'mc2',name:'Closing',reply:'Terima kasih telah menghubungi kami. Jika ada pertanyaan lain, jangan ragu untuk menghubungi kami kembali. 🙏'},
    ],
    csat:{enabled:true,question:'Bagaimana pengalaman layanan kami?',scale:'1-5'},
    webhooks:[
      {id:'wh1',url:'https://api.satuinbox.id/webhook/incoming',events:['message.incoming','conversation.created'],active:true},
    ],

    // Lead Pipeline Config (dynamic — editable in Settings > Lead Pipeline)
    leadStages:[
      {key:'new',label:'New',color:'#3b82f6',icon:'🔵'},
      {key:'contacted',label:'Contacted',color:'#8b5cf6',icon:'🟣'},
      {key:'qualified',label:'Qualified',color:'#22c55e',icon:'🟢'},
      {key:'proposal',label:'Proposal',color:'#eab308',icon:'🟡'},
      {key:'negotiation',label:'Negotiation',color:'#f97316',icon:'🟠'},
      {key:'won',label:'Won',color:'#16a34a',icon:'✅',isTerminal:true},
      {key:'lost',label:'Lost',color:'#ef4444',icon:'❌',isTerminal:true},
    ],
    leadSegments:['Enterprise','SMB','Startup','VIP'],
    // Metrik pipeline konfigurable (produk general multi-perusahaan) — BD-5
    leadMetrics:{
      value:{enabled:true,label:'Pipeline Value',currency:'Rp'},
      count:{enabled:true,label:'Jumlah Lead'},
      quantity:{enabled:false,label:'Volume',unitLabel:'unit'},
    },
    // SLA aging lead (ambang overdue global) — BD-2
    leadSla:{overdueDays:7},
  },

  // Statistics (dummy chart data)
  statistics:{
    conversations:{total:1247,thisWeek:182,avgResponseTime:'23m',resolutionRate:'87%'},
    agents:[
      {id:'u1',name:'Dany Christian',handled:45,avgResponse:'18m',csat:4.8},
      {id:'u2',name:'Naftal Yunior',handled:38,avgResponse:'25m',csat:4.5},
      {id:'u3',name:'Sari Dewi',handled:32,avgResponse:'20m',csat:4.7},
    ],
    channels:{whatsappApi:780,whatsappWeb:467},
    weekly:[120,135,142,128,155,190,182],
  },
};

// Initialize DB from localStorage or seed — auto-reset when SEED_VERSION changes
const VER_KEY='satui_proto_seed_ver';
if(localStorage.getItem(VER_KEY)!==SEED_VERSION){
  localStorage.removeItem(STORE_KEY);
  localStorage.setItem(VER_KEY,SEED_VERSION);
}
let DB = loadStore() || JSON.parse(JSON.stringify(SEED));
if(!loadStore()) saveStore();

// Fase 0 foundation — backfill field turunan + merge settings baru ke DB cached (idempotent)
(function migrateLeadFoundation(){
  var changed=false;
  (DB.leads||[]).forEach(function(l){ if(!l.stageEnteredAt){l.stageEnteredAt=l.createdAt;changed=true;} });
  if(DB.settings){
    if(!DB.settings.leadMetrics){DB.settings.leadMetrics=JSON.parse(JSON.stringify(SEED.settings.leadMetrics));changed=true;}
    if(!DB.settings.leadSla){DB.settings.leadSla=JSON.parse(JSON.stringify(SEED.settings.leadSla));changed=true;}
  }
  if(!(DB.agents||[]).some(function(a){return a.id==='unknown';})){ (DB.agents||[]).push(JSON.parse(JSON.stringify(SEED.agents.find(function(a){return a.id==='unknown';})))); changed=true; }
  if(changed)saveStore();
})();

// BD-6: generate dummy quantity deterministik (value / harga-per-unit per segment + variasi dari hash id).
// Hanya mengisi lead yang quantity masih 0/kosong, jadi aman dipanggil berulang. Global (dipakai Settings + leads render).
function _qtyHash(str){var h=0;for(var i=0;i<String(str).length;i++){h=(h<<5)-h+String(str).charCodeAt(i);h|=0;}return Math.abs(h);}
function seedDummyQuantity(){
  var PPU={Enterprise:1500000,VIP:3000000,SMB:8000000,Startup:5000000,_default:4000000};
  var n=0;
  (DB.leads||[]).forEach(function(l){
    if(+l.quantity>0)return;
    var ppu=PPU[l.segment]||PPU._default;
    var base=Math.max(1,Math.round((l.value||0)/ppu));
    var variasi=0.8+((_qtyHash(l.id)%41)/100);
    l.quantity=Math.max(1,Math.round(base*variasi));
    n++;
  });
  if(n>0)saveStore();
  return n;
}

// Helpers
function dbGet(table){return DB[table]||[]}
function dbFind(table,id){return (DB[table]||[]).find(r=>r.id===id)}
function dbAdd(table,row){DB[table].push(row);saveStore();return row}
function dbUpdate(table,id,patch){
  const i=(DB[table]||[]).findIndex(r=>r.id===id);if(i<0)return null;
  Object.assign(DB[table][i],patch);saveStore();return DB[table][i];
}
function dbRemove(table,id){DB[table]=(DB[table]||[]).filter(r=>r.id!==id);saveStore()}
function dbReset(){localStorage.removeItem(STORE_KEY);DB=JSON.parse(JSON.stringify(SEED));saveStore()}
function fmtRupiah(n){return 'Rp '+n.toLocaleString('id-ID')}
function fmtTime(iso){if(!iso)return'';const d=new Date(iso);return d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}
function fmtDate(iso){if(!iso)return'';const d=new Date(iso);return d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}
function genId(prefix){return prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,5)}

