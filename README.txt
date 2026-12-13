StemFlow trên Vercel: bật bộ đếm lượt đồng tình

Thư mục gồm:
  index.html        trang web
  api/endorse.js    hàm đếm (Vercel tự nhận, không cần cài gì thêm)

Các bước (làm một lần):
1. Đưa cả thư mục này lên Vercel (kéo thả, hoặc đẩy lên GitHub rồi Import).
2. Vào project trên Vercel > tab Storage > Create Database > chọn Upstash (Redis) > gói Free > Connect với project này.
   Vercel tự thêm KV_REST_API_URL và KV_REST_API_TOKEN vào Environment Variables.
3. Vào tab Deployments > Redeploy bản mới nhất để hàm đọc được biến môi trường.
4. Mở trang, kéo xuống phần "Nguyên tắc tôi đề nghị": con số sẽ hiện dưới nút.

Ghi chú
- Chỉ lưu một con số tổng (khóa stemflow:endorse). Không lưu tên, email hay IP.
  IP được băm và giữ 10 giây để chặn bấm liên tục, sau đó tự xóa.
- Mở file trực tiếp trên máy (file://) thì con số không hiện; chỉ hiện khi chạy trên Vercel.
- Muốn đặt lại về 0: Upstash console > Data Browser > xóa khóa stemflow:endorse.
