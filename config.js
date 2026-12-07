// ===== 網站設定（要改名字、電話、分類，改這裡就好）=====
const CONFIG = {
  // Google Apps Script 網址（照「設定說明.md」做完後貼上；空白 = 示範模式）
  API_URL: 'https://script.google.com/macros/s/AKfycbw_BHP_3Rj-Cju5czFzGsSkX2Pcrau8wsdMnapuV6uxqbnZk5SxcN_uN5QJ28v5Pv0/exec',

  name: '蘇坤煌',
  title: '舊埤里長',
  area: '嘉義縣太保市 舊埤里',
  phone: '0987-292-356',
  address: '嘉義縣太保市舊埤里新平路19號',
  slogan: ['親民服務', '用心為民'],
  pledges: ['關懷弱勢', '維護環境', '基礎建設', '守護治安', '傾聽民意'],

  // 反映分類（icon 名稱見 app.js 的 ICONS）
  reportTypes: [
    { name: '路燈不亮', icon: 'bulb' },
    { name: '路面坑洞', icon: 'road' },
    { name: '水溝積水', icon: 'drop' },
    { name: '垃圾髒亂', icon: 'trash' },
    { name: '流浪動物', icon: 'paw' },
    { name: '危險樹木', icon: 'alert' },
    { name: '獨居長輩', icon: 'heart' },
    { name: '其他', icon: 'chat' }
  ],

  // 公告分類
  newsTypes: ['停水停電', '垃圾車', '消毒', '活動', '補助消息'],

  // 鄰長名單：{ lin: '1鄰', name: '王小明', phone: '0912-345-678' }
  neighbors: [],

  // 首頁天氣的位置（舊埤里附近）
  weather: { place: '太保', lat: 23.47, lon: 120.33 },

  // 垃圾車 App（新光保全「全國垃圾通」）
  garbageApp: {
    name: '全國垃圾通',
    ios: 'https://apps.apple.com/tw/app/id1082093177',
    android: 'https://play.google.com/store/search?q=%E5%85%A8%E5%9C%8B%E5%9E%83%E5%9C%BE%E9%80%9A&c=apps'
  },

  // 常用電話（2026/12 查證；號碼有變動改這裡就好，note 可不填）
  phoneBook: [
    { group: '緊急狀況', urgent: true, items: [
      { name: '報案', phone: '110' },
      { name: '火災・救護車', phone: '119' },
      { name: '家暴・兒少保護專線', phone: '113' },
      { name: '反詐騙專線', phone: '165' },
      { name: '安心專線（心情低落、想不開）', phone: '1925' }
    ] },
    { group: '太保在地單位', items: [
      { name: '太保市公所', phone: '05-3711106', note: '太保里66號' },
      { name: '太保市清潔隊（垃圾車、大型垃圾）', phone: '05-3716000' },
      { name: '太保市衛生所', phone: '05-3711273', note: '後潭里443號' },
      { name: '太保分駐所（警察）', phone: '05-3711555', note: '太保里23號' },
      { name: '嘉義縣政府', phone: '05-3620123' },
      { name: '嘉義長庚醫院', phone: '05-3621000', note: '朴子市嘉朴路西段8號' }
    ] },
    { group: '停水停電・生活', items: [
      { name: '停電・電力故障（台電）', phone: '1911' },
      { name: '停水・漏水（自來水）', phone: '1910' },
      { name: '長照服務專線', phone: '1966' },
      { name: '社會福利諮詢', phone: '1957' }
    ] }
  ]
};
