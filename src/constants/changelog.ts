// Changelog data — append new versions to the top.
// LATEST_VERSION drives the auto-open behavior of WhatsNewDialog: when this
// constant changes, every user sees the dialog once on their next visit.
// Released versions are frozen — never append to them. After a release, bump
// patch by 1 once (`0.4.8` → `0.4.9`) for the next unreleased batch, then fold
// all subsequent work into that one unshipped version until deploy. Do not bump
// per session, per feature, or per commit.

export type ChangelogTag = 'feat' | 'fix' | 'ui' | 'data' | 'misc'

export interface ChangelogEntry {
  text: string
  tag?: ChangelogTag
}

export interface ChangelogVersion {
  version: string
  date: string
  entries: ChangelogEntry[]
  /** 作者碎念 — informal author note rendered below the entries list. */
  note?: string
}

export const TAG_LABELS: Record<ChangelogTag, string> = {
  feat: '新功能',
  fix: '修正',
  ui: '介面',
  data: '資料',
  misc: '其他',
}

export const TAG_COLORS: Record<ChangelogTag, string> = {
  feat: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  fix: 'bg-rose-50 text-rose-700 border-rose-200',
  ui: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  data: 'bg-amber-50 text-amber-700 border-amber-200',
  misc: 'bg-gray-50 text-gray-600 border-gray-200',
}

export const CHANGELOG: ChangelogVersion[] = [
  {
    version: '0.5.20',
    date: '2026-12-28',
    entries: [
      { tag: 'data', text: '足利義輝已在遊戲登場，補上他可選的兵學' },
      { tag: 'data', text: '更正 33 位武將的 50 級屬性與部分武將的可選兵學；真柄直隆的槍術由 Ⅱ 改為 Ⅲ' },
      { tag: 'data', text: '依官方公告更新戰法數值：樓岸一番、傲岸不遜、剛之武者、霸王右筆、新生、冷徹無情' },
      { tag: 'feat', text: '已存的隊伍改為記住配點，會自動換成更正後的屬性，配點不變' },
      { tag: 'fix', text: '另一台裝置已存了相同內容時，不再跳出編組衝突的視窗' },
    ],
  },
  {
    version: '0.5.19',
    date: '2026-12-22',
    entries: [
      { tag: 'ui', text: '左側選單上方可以直接前往真實戰報站和模擬對戰站，也能加入 Discord 社群' },
      { tag: 'ui', text: '左側選單移除尚未推出的「武將資料庫」與「戰鬥模擬」；想模擬對戰，請到模擬對戰站' },
    ],
  },
  {
    version: '0.5.18',
    date: '2026-12-22',
    entries: [
      { tag: 'data', text: '新增武將「足利義輝」，以及戰法「公方之太刀」、「天下靜謐」（數值依上線前公告；兵學尚未公布，之後補上）' },
      { tag: 'data', text: '甘粕景持的特性改為「靈巧Ⅲ」' },
      { tag: 'data', text: '狀態說明補上傭兵、分攤、分擔、警戒、破軍、回生、恐慌' },
    ],
  },
  {
    version: '0.5.17',
    date: '2026-12-06',
    entries: [
      { tag: 'fix', text: '兵種戰法「薩摩鐵炮隊」的說明誤寫成由足輕進化，改正為由鐵炮進化（遊戲內與模擬本來就是鐵炮）' },
    ],
  },
  {
    version: '0.5.16',
    date: '2026-12-02',
    entries: [
      { tag: 'ui', text: '調低武將的突破星數時，放不下的自由加點會自動收回：只扣超出的點數，從加點最多的屬性扣起（例：5 星、武 +100，改成 2 星後變成武 +70）。調高星數不會動到屬性，已存的編組載入時也不會被改' },
      { tag: 'ui', text: '自由屬性加點視窗改版：每個屬性一條滑桿，可以拖曳或直接點在想要的點數上，旋鈕上顯示加了幾點；兩端是 MIN（這一項歸零）與 MAX（把還沒分配的加點全部加上來），− / + 一次一點、按住會連續；原本的 −10 / +10 拿掉了。上方多了剩餘加點的進度條，重置移到左下角' },
    ],
  },
  {
    version: '0.5.15',
    date: '2026-11-30',
    entries: [
      { tag: 'data', text: 'PK3 武將佐佐成政、長宗我部國親、土居清良、小早川秀包補上兵學' },
    ],
  },
  {
    version: '0.5.14',
    date: '2026-11-24',
    entries: [
      { tag: 'data', text: 'PK3 功鎮四國（11/28 開放）的戰法數值改為官方上線前公告的版本：武士之鑑潰走傷害率 54%→108%、對已潰走目標的兵刃傷害率 70%→140%；風聲鶴唳兵刃與謀略傷害率各 83%→166%，降低速度改為 10→20 點；孤注一擲傷害率 80%→160%（恢復率不變）' },
    ],
  },
  {
    version: '0.5.13',
    date: '2026-11-23',
    entries: [
      { tag: 'feat', text: '賽季的 PK 分成三個劇本：PK1 四雄怒濤、PK2 九州爭霸、PK3 功鎮四國（預設 PK3）。卡池相同，只差綁在武將或戰法上的機制；甲斐弓騎兵·拓 只在 PK1 可選' },
      { tag: 'feat', text: 'PK3 時勢武英：淺井長政、十河一存、今川義元、榊原康政可在特性下方選擇強化（特異強化最多 1 個、普通強化最多 3 個），提格使 COST +1；選擇會存進編組。數值依截圖整理，PK3 開打前都是暫定' },
      { tag: 'feat', text: '新增拓印戰法千軍辟易·拓、亂世戰華·拓、所向披靡·拓、縱橫馳突·拓：只有對應的武將能帶，和原戰法放在同一隊時視為同一個戰法' },
      { tag: 'ui', text: '被時勢武英改到的戰法標上「武英」；戰法說明顯示發動率的變化（例如 40% → 44%）以及多出或改變的效果' },
    ],
  },
  {
    version: '0.5.12',
    date: '2026-11-17',
    entries: [
      { tag: 'fix', text: '修正戰法數值：懷柔（恢復率 44%→88%，自第 2 回合起持續 3 回合）、魚目混珠（造成傷害降低 25%→50%）、歸蝶之舞（偶數回合機率 20%→40%）' },
      { tag: 'fix', text: '天下御免、一心一德、同氣連枝、電光石火的屬性增減改以點數顯示（先前誤顯示為百分比）' },
      { tag: 'fix', text: '智者樂水的說明改為與遊戲內相同的寫法；甲山猛虎補上「敵軍處於封擊狀態時傷害率提升至 68%→136%」' },
    ],
  },
  {
    version: '0.5.11',
    date: '2026-11-16',
    entries: [
      { tag: 'data', text: '新增柳生宗嚴、上泉信綱的兵學' },
    ],
  },
  {
    version: '0.5.10',
    date: '2026-11-12',
    entries: [
      { tag: 'data', text: '新增戰法「能鷹隱爪」「孤注一擲」' },
      { tag: 'feat', text: '配將頁新增「賽季」選擇（S1／S2／S3／PK，預設 PK，只記在這台裝置）：選將、選戰法與庫存編輯只列出該賽季可用的；編組裡不屬於該賽季的武將或戰法會留在原位並標上「非 S1」，可一鍵移除' },
    ],
  },
  {
    version: '0.5.9',
    date: '2026-11-12',
    entries: [
      { tag: 'data', text: '新增武將佐佐成政、長宗我部國親、小早川秀包、土居清良，以及戰法「三階菅笠」「武士之鑑」「野之虎」「當機立斷」「雨夜手拍子」「風聲鶴唳」「南予智將」' },
      { tag: 'data', text: '11/11 平衡調整：新生、天下御免、武田之赤備、鬼若子、智者樂水、深謀遠慮；前田慶次統率成長 1.28 → 1.66' },
    ],
  },
  {
    version: '0.5.8',
    date: '2026-11-05',
    entries: [
      { tag: 'fix', text: '編組在其他裝置被刪除時不再卡住雲端同步，此裝置的編組會重新上傳' },
      { tag: 'fix', text: '雲端同步只上傳有變更的編組，減少不必要的衝突提示' },
      { tag: 'fix', text: '登入合併選「稍後再決定」後會暫停雲端同步，直到做出選擇' },
      { tag: 'fix', text: '同一編組在雲端的內容不同時會詢問，不再直接覆蓋' },
      { tag: 'fix', text: '衝突對話框的「暫不同步」只在本次階段生效' },
      { tag: 'fix', text: '登出時不再連帶登出其他裝置' },
      { tag: 'fix', text: '只有全站且未過期的封鎖才會限制公開分享' },
      { tag: 'fix', text: '同時開啟多個分頁時不再反覆互相存檔或誤報衝突' },
    ],
  },
  {
    version: '0.5.7',
    date: '2026-11-04',
    entries: [
      { tag: 'fix', text: '豐臣秀吉 1 星突破起多 15 點可分配屬性點數（立身出世）' },
      { tag: 'feat', text: '隊伍清單可拖曳調整順序；手機與鍵盤用上下移動按鈕（鍵盤也可按 Alt + ↑↓）' },
    ],
  },
  {
    version: '0.5.6',
    date: '2026-10-28',
    entries: [
      { tag: 'fix', text: '舊存檔中柳生宗嚴、上泉信綱的屬性不再顯示多位小數' },
      { tag: 'data', text: '陣前無我回復率改為 278%' },
      { tag: 'data', text: '智者樂水減傷修正為 9→18% / 12→24%' },
      { tag: 'data', text: '軍神滿層加成改為 80%→160%、疊層機率改為 33%→66%' },
      { tag: 'data', text: '越後二天首擊改為 54%→108%' },
      { tag: 'data', text: '豐後戰神統率分支發動加成改為 4%→8%' },
      { tag: 'misc', text: '更新聯絡信箱' },
    ],
  },

  {
    version: '0.5.5',
    date: '2026-10-20',
    entries: [
      { tag: 'data', text: '新增狀態「破壞」：攜帶的特定部位裝備失效' },
      { tag: 'data', text: '柳生宗嚴、上泉信綱屬性改為整數' },
    ],
  },

  {
    version: '0.5.4',
    date: '2026-10-20',
    entries: [
      { tag: 'data', text: '新增武將柳生宗嚴、上泉信綱，以及戰法「無刀取」「燕飛」「轉」「神妙劍」' },
      { tag: 'data', text: '戰法「揮砍」更名為遊戲內的正式名稱「斬斷」' },
    ],
  },

  {
    version: '0.5.3',
    date: '2026-10-14',
    entries: [
      { tag: 'data', text: '同步公告修改：戰法「同氣連枝」「風姿綽約」「一心一德」「破陣亂舞」「勇猛無前」，兵學「強韌」「離間之計」「氣勢崩摧」「反討之計」' },
      { tag: 'data', text: '增加吉岡妙林、相良義陽、島津義久、堀直政、龍造寺隆信、石川數正、種子島時堯兵學' },
    ],
  },

  {
    version: '0.5.2',
    date: '2026-10-10',
    entries: [
      { tag: 'data', text: '戰法「百戰錬磨」更名為遊戲內的正式名稱「百戰磨煉」' },
    ],
  },

  {
    version: '0.5.1',
    date: '2026-09-13',
    entries: [
      { tag: 'misc', text: '更新建議/回報表單連結' },
    ],
  },

  {
    version: '0.5.0',
    date: '2026-09-11',
    entries: [
      { tag: 'feat', text: '可從官方圖鑑分享網址導入庫存，並切換到庫存模式' },
      { tag: 'feat', text: '支援貼上包含「快來幫我配將吧！...」的完整分享文案，自動擷取 snapshot_id' },
      { tag: 'data', text: '補上甲斐弓騎兵·拓' },
      { tag: 'data', text: '修正高橋紹運兵學選項池' },
    ],
  },
  {
    version: '0.4.8',
    date: '2026-08-29',
    entries: [
      { tag: 'feat', text: '公開精選顯示隊伍名稱' },
      { tag: 'feat', text: '作者名稱加上識別碼 #xxxx，並可檢舉不當名稱' },
      { tag: 'ui', text: '識別碼以較小灰色顯示；被隱藏的名稱為劇透條，點擊後才顯示' },
      { tag: 'feat', text: '管理員可隱藏或永久隱藏名稱，並可封鎖帳號（無法再公開分享）' },
      { tag: 'fix', text: '登入並開啟雲端同步時，全部重置後立即加入的武將／戰法不再被雲端舊資料蓋掉' },
      { tag: 'fix', text: '修正部分武將特性（飛龍在天、炮術II 等）兵種等級未計入隊伍兵種' },
      { tag: 'fix', text: '從隊伍格子刪除武將後立刻存檔；關閉分頁時也會寫出尚未存下的變更' },
    ],
  },

  {
    version: '0.4.7',
    date: '2026-08-28',
    entries: [
      { tag: 'feat', text: '配將模擬在側欄分為「自由模式」與「庫存模式」；自由模式可使用全部武將／戰法' },
      { tag: 'feat', text: '自由模式與庫存模式現在各有獨立的編組／隊伍；切換模式不再共用同一套陣容' },
      { tag: 'feat', text: '匯入、分享、重置當前隊伍／編組只作用在目前模式；全部重置仍會清掉兩邊與庫存' },
      { tag: 'feat', text: '配將模擬新增截圖模式，方便一次截圖分享整個編組' },
    ],
    note: '兩邊的隊伍可以放同一名武將。庫存（擁有的武將／戰法）仍然共用。',
  },
  {
    version: '0.4.6',
    date: '2026-08-26',
    entries: [
      { tag: 'data', text: '新增本季事件戰法（誘敵深入、以逸待勞）' },
    ],
    note: '記得要把庫存模式關閉才能看到新增的事件戰法',
  },
  {
    version: '0.4.5',
    date: '2026-08-26',
    entries: [
      { tag: 'ui', text: '戰法圖示改為類型文字標（主／被／兵／陣／指），側欄版本號對齊更新紀錄' },
    ],
  },
  {
    version: '0.4.4',
    date: '2026-08-26',
    entries: [
      { tag: 'data', text: '新增 PK2 賽季武將（島津義久、龍造寺隆信、石川數正、吉岡妙林、相良義陽、種子島時堯）' },
    ],
  },
  {
    version: '0.4.3',
    date: '2026-07-11',
    entries: [
      { tag: 'data', text: '補充 PK 賽季武將兵學（伊達政宗、三好實休、佐竹義重、浦上宗景、大久保長安、藤林正保、長野業正 等）' },
      { tag: 'data', text: '重新爬取 S1～S3 武將屬性資料' },
    ],
  },
  {
    version: '0.4.2',
    date: '2026-06-24',
    entries: [
      { tag: 'fix', text: '修正切換隊伍或重新整理後，武將的突破與屬性數值會歸零的問題' },
      { tag: 'fix', text: '修正「我的提案」會誤顯示他人公開提案；並新增提案刪除功能' },
    ],
  },
  {
    version: '0.4.1',
    date: '2026-06-09',
    entries: [
      { tag: 'data', text: '新增本季事件戰法（出奇制勝、三河武士、越後先手組、追亡逐北）' },
    ],
    note: '記得要把庫存模式關閉才能看到新增的事件戰法',
  },
  {
    version: '0.4.0',
    date: '2026-05-18',
    entries: [
      { tag: 'ui', text: '整體版面大改版，各位都是我的白老鼠，有問題拜託反饋（電腦版找左下角建議與回報）' },
    ],
    note: '官方現在內建配將算不算官方逼死同人(X)',
  },
  {
    version: '0.3.3',
    date: '2026-05-12',
    entries: [
      { tag: 'feat', text: '抽卡紀錄移至左側欄成為一級功能，不再藏在使用者選單裡' },
      { tag: 'ui', text: '抽卡紀錄頁改用切換池下拉選單，新增、重命名、刪除改為就地操作，減少彈窗層數' },
      { tag: 'ui', text: '所有功能頁面改用統一頁首列：頁名與說明顯示於頂部，右側固定保留通知鈴鐺與使用者選單；內容區去除外框讓視覺更乾淨' },
    ],
  },
  {
    version: '0.3.2',
    date: '2026-05-09',
    entries: [
      { tag: 'data', text: '置換資料來源以對齊中文戰法／武將名稱與部分屬性（兵種、勢力、家族、Cost、稀有度）' },
      { tag: 'fix', text: '改名後的舊分享連結仍可透過別名自動配對到對應的戰法／武將' },
      { tag: 'ui', text: '左側隊伍欄不再可橫向捲動' },
    ],
  },
  {
    version: '0.3.1',
    date: '2026-05-03',
    entries: [
      { tag: 'feat', text: '隊伍數量從 5 隊擴充到 10 隊；現有隊伍與分享連結皆相容，多出的 6–10 隊預設為空白' },
      { tag: 'ui', text: 'Footer 連結文字改為「建議或回報」，除翻譯問題外也歡迎提出功能建議' },
      { tag: 'data', text: '修正以下武將名稱、屬性或兵學：立花誾千代（名稱修正、新增兵學）、本多正信（屬性）、柿崎景家／鈴木佐大夫／加藤嘉明／真田昌幸／阿松／安宅冬康／伊達輝宗／阿初／阿江（新增兵學）' },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-04-30',
    entries: [
      { tag: 'feat', text: '抽卡紀錄：登入後從右上使用者選單 →「抽卡紀錄」開啟。可建立多個自訂池、設定池內 S 級武將、即時登錄每抽，自動算保底；標記某武將為稀有後，本池內所有同名武將會一起亮起並重置保底計數' },
      { tag: 'feat', text: '抽卡紀錄分享：分享按鈕產生唯讀連結，對方開啟可看到完整時間軸、Top 10 與保底統計，無需登入' },
    ],
  },
  {
    version: '0.2.1',
    date: '2026-04-27',
    entries: [
      { tag: 'fix', text: '登入更穩定：改善 token 自動續約邏輯，網路抖動或同時觸發多個操作時不再被誤登出' },
      { tag: 'fix', text: '登入逾時不再重新整理頁面 — 自動切回未登入狀態並保留編輯中的隊伍與庫存，以提示告知重新登入即可' },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-04-26',
    entries: [
      { tag: 'feat', text: '角色配置：登入後可儲存多套庫存為命名配置（例：主帳 / 小號 / 幫朋友配將），隨時切換。下次登入自動載入預設配置' },
      { tag: 'feat', text: '從分享連結匯入：他人的「僅分享庫存」連結可直接貼進「管理角色配置」，存成你的新配置' },
      { tag: 'feat', text: '庫存編輯新增「全選 / 取消全選」按鈕，作用範圍跟著目前的搜尋與篩選結果' },
      { tag: 'ui', text: '使用者選單顯示目前角色配置，並依用途重新分組（角色 / 分享 / 帳號）' },
      { tag: 'misc', text: '內部架構重構為未來功能鋪路；你看不出差別，那就代表它成功了' },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-04-26',
    entries: [
      { tag: 'feat', text: '更新紀錄頁：點 header ?  圖示可隨時查看；新版本發布會自動提示一次' },
      { tag: 'feat', text: 'Google / GitHub 登入，登入後可命名分享、管理「我的分享」清單' },
      { tag: 'feat', text: '一鍵分享：產生短網址連結，可分享單隊、全部隊伍或庫存' },
    ],
  },
]

export const LATEST_VERSION = CHANGELOG[0].version
