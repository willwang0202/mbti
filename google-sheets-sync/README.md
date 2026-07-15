# Supabase → Google Sheet 同步設定

把每一筆「作答紀錄」和「預約名單」自動寫進 Google 試算表，給團隊直接看。

**架構**：網頁 → 寫進 Supabase（快、穩）→ Supabase 主動推播 → Google Sheet。
Google 那端完全在使用者流程之外，所以**不管 Google API 多慢，都不會影響玩測驗的人**。
試算表只會出現「給人看」的欄位，不含資料庫內部欄位或任何金鑰。

---

## 前置：先建好 Supabase 資料表

1. Supabase 主控台 → **SQL Editor** → New query。
2. 貼上 [`../supabase/schema.sql`](../supabase/schema.sql) 全部內容 → **Run**。
3. 應該看到 `quiz_responses`、`bookings` 兩張表建立成功。

> 這一步用主控台就好，不需要任何 API 金鑰。

---

## 步驟 1：建立 Apps Script 網頁應用程式

1. 打開目標試算表 → 選單 **擴充功能 → Apps Script**。
2. 把 [`Code.gs`](./Code.gs) 全部內容貼進去（覆蓋預設的 `myFunction`）。
3. 把最上面的 `SECRET` 改成一段自己的亂數字串（例如 `k7f9-star-9142`）。
   - `SHEET_ID` 已經填好你的試算表；如果換表再改這裡。
4. **部署 → 新增部署作業 → 類型選「網頁應用程式」**：
   - 執行身分：**我**
   - 誰可以存取：**任何人**
   - 按「部署」，授權後**複製網頁應用程式網址**（長得像
     `https://script.google.com/macros/s/AKfy…/exec`）。

---

## 步驟 2：在 Supabase 設定 Webhook（兩張表各一個）

Supabase 主控台 → **Database → Webhooks → Create a new hook**：

| 欄位 | 第一個 | 第二個 |
|---|---|---|
| Name | `sync_quiz_responses` | `sync_bookings` |
| Table | `public.quiz_responses` | `public.bookings` |
| Events | ☑ Insert | ☑ Insert |
| Type | HTTP Request | HTTP Request |
| Method | POST | POST |
| URL | `你的網頁應用程式網址?secret=你的SECRET` | 同左 |

> 網址記得把 `?secret=…` 接在 `/exec` 後面，值要跟 `Code.gs` 裡的 `SECRET` 一模一樣，
> 用來擋掉亂打的請求。Header 用預設的 `Content-Type: application/json` 即可。

---

## 步驟 3：測試

1. 到你的網站完整玩一次測驗（可跳過 Email）→ 送出預約。
2. 幾秒內，試算表的「作答紀錄」「預約名單」分頁應該各多一列。
3. 沒出現的話看下面「疑難排解」。

---

## 疑難排解

- **沒有新列**：多半是 Apps Script 部署時「誰可以存取」沒設成 **任何人**，
  或 Webhook 網址少了 `?secret=`／值不一致。改好後**重新部署**（會產生新網址，記得更新 Webhook）。
- **想看 Supabase 是否有收到**：主控台 → Database → Webhooks → 點該 hook 看 **Logs**（回應碼、錯誤）。
- **只想補歷史資料**：Table Editor 匯出 CSV，或改用「拉取式」版本（見下）。

---

## 替代方案：拉取式（Apps Script 定時去 Supabase 撈）

如果 Webhook 設定不順，也可以改成 Apps Script 每 5 分鐘用 **service_role key**
去 Supabase 讀新資料再寫進表。這個版本會把 service_role 存在 Apps Script 的
Script Properties（伺服器端、不會外露），但仍建議優先用上面的推播式，因為
**推播式完全不需要在 Google 端放任何資料庫金鑰**。需要這個版本再跟我說，我補給你。

---

## ⚠️ 隱私提醒（重要）

「預約名單」會包含**姓名、電話、Email 等個資**。你分享給我的是一個
`.../htmlview` 連結——如果這張試算表被設成「發布到網路」或「知道連結的人都能看」，
這些個資就會**公開外流**。請確認這張表的共用權限是**限定特定人**（只有團隊成員），
不要公開發布。
