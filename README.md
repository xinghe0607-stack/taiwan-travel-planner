# 島嶼漫遊｜台灣特色景點與自由行行程規劃

一個以台灣國內旅遊行銷為方向的網站，協助使用者：

- 以真實景點照片探索台灣北、中、南、東特色景點
- 依地區、主題、停留時間與花費搜尋及排序
- 套用精選路線，或自由加入景點、分配日期與調整順序
- 依天數、人數與旅行風格估算預算
- 複製行程、列印或另存 PDF
- 使用瀏覽器 localStorage 保存個人規劃內容

## 後台管理

後台位於 `admin.html`，使用 Supabase Auth 登入與 PostgreSQL 資料庫，支援：

- 新增、編輯、刪除、發布與下架景點
- 新增、編輯、刪除、發布與下架精選路線
- 設定路線天數、景點順序與封面照片
- 搜尋與篩選景點
- 匯出與匯入 JSON 備份
- Row Level Security（RLS）：訪客只能讀取已發布內容，只有 `admin_users` 中的帳號可以寫入

前台會優先從 Supabase 讀取已發布景點與路線；如果 Supabase 尚未設定或暫時無法連線，會自動使用 `app.js` 內的備援資料，避免網站空白。

## Supabase 設定

1. 在 [Supabase](https://supabase.com/dashboard) 建立專案。
2. 開啟專案的 **SQL Editor**，貼上並執行 `supabase/setup.sql`。這會建立資料表、RLS policies，並匯入目前的 12 個景點與 3 條路線。
3. 開啟 **Authentication → Users**，建立管理員 Email 與密碼帳號。建議使用 Auto Confirm User，避免管理員卡在 Email 確認。
4. 回到 SQL Editor，執行 `supabase/setup.sql` 最後附的管理員授權 SQL，並把 email 換成管理員 email。
5. 開啟 **Authentication → Sign In / Providers**，關閉 **Allow new users to sign up**，避免任何人自行註冊。既有管理員仍可登入。
6. 開啟 **Settings → API Keys**，複製 Project URL 與 publishable key；如果專案只有舊版金鑰，複製 anon key。
7. 把公開設定填入 `supabase-config.js`：

```js
window.SUPABASE_CONFIG = {
  url: 'https://YOUR_PROJECT_REF.supabase.co',
  publishableKey: 'sb_publishable_...'
};
```

publishable key / anon key 是給瀏覽器使用的公開金鑰，安全性依賴 RLS。**絕對不要**把 secret key、service_role key 或資料庫密碼填入前端、提交到 GitHub，或傳到公開聊天室。

8. 部署到 GitHub Pages 後，開啟 `admin.html`，使用管理員帳號登入。

## 技術

- 前台：HTML、CSS、JavaScript，可部署至 GitHub Pages
- 後台：Supabase Auth、PostgreSQL、Row Level Security
- 無需建置流程

## 照片授權

網站圖片為真實攝影作品，取自 Wikimedia Commons。作者、來源與授權詳列於 `image-credits.json`。使用或再散布照片時，請遵守各照片的 CC／CC0 授權條款並保留署名。透過後台新增照片時，也請確認照片授權並保留必要的作者與來源資訊。

## 資料提醒

景點花費與停留時間為行程規劃估算；開放時間、票價、天氣、步道與道路狀況請以各景點官方公告為準。
