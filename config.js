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
  neighbors: []
};
