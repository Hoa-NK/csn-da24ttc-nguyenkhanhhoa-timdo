# ReFind – Website quản lý và tra cứu đồ thất lạc trong trường đại học

Đồ án cơ sở ngành, lớp DA24TTC, Khoa Công nghệ Thông tin, Trường Kỹ thuật và Công nghệ, Trường Đại học Trà Vinh.

- Sinh viên thực hiện Nguyễn Khánh Hòa (MSSV 110124066)
- Giảng viên hướng dẫn ThS. Dương Ngọc Vân Khanh
- Website [ReFind trên GitHub Pages](https://hoa-nk.github.io/csn-da24ttc-nguyenkhanhhoa-timdo/)

## Giới thiệu

ReFind hỗ trợ sinh viên Trường Đại học Trà Vinh đăng tin đồ thất lạc, đăng tin đồ nhặt được và tra cứu bài đăng. Giao diện sử dụng HTML, CSS và JavaScript thuần. Supabase cung cấp dịch vụ xác thực, cơ sở dữ liệu và lưu trữ ảnh. GitHub Pages phục vụ các tệp giao diện tĩnh.

## Mục tiêu

- Giúp sinh viên đăng và tìm các tin liên quan đến đồ thất lạc.
- Hỗ trợ tra cứu theo từ khóa, loại tin và ngày xảy ra.
- Cho phép cung cấp địa điểm, ảnh và thông tin liên hệ để người xem tìm và nhận lại đồ.
- Hỗ trợ quản lý bài đăng và sử dụng trên máy tính, điện thoại.

## Chức năng

### Khách

- Xem ba bài đăng mới nhất trên trang chủ và mở danh sách tất cả bài đăng.
- Lọc tin theo đồ nhặt được hoặc đồ thất lạc. Tìm theo tên đồ vật, mô tả, địa điểm và ngày.
- Lọc theo năm nhóm đồ vật gồm Vật dụng cá nhân, Thiết bị điện tử, Đồ dùng học tập, Thẻ và Đồ vật khác. Chọn Tất cả loại đồ để xem mọi nhóm.
- Xem chi tiết tin, ảnh và vị trí trên bản đồ nếu có. Giao diện yêu cầu đăng nhập để xem thông tin liên hệ.
- Xem trang giới thiệu và hướng dẫn sử dụng.
- Đăng ký tài khoản và đăng nhập bằng email hoặc tên đăng nhập.

### Người dùng đã đăng nhập

- Chọn đăng tin nhặt được đồ hoặc đồ thất lạc. Nhãn tên đồ vật, địa điểm, ngày và ảnh thay đổi theo loại tin.
- Chọn một trong năm nhóm đồ vật khi đăng hoặc chỉnh sửa tin.
- Nhập địa điểm cụ thể và ghim vị trí trên bản đồ nếu biết vị trí.
- Nhập mô tả, thông tin liên hệ và chọn ảnh. Ảnh được thu nhỏ với cạnh dài tối đa 1200 px trước khi tải lên.
- Ghim vị trí trên bản đồ, kéo ghim hoặc dùng vị trí hiện tại nếu trình duyệt cho phép. Có thể bỏ qua việc ghim khi không biết vị trí.
- Xem thông tin liên hệ của bài đăng và quản lý bài đăng của mình.
- Chỉnh sửa, xóa và cập nhật trạng thái tin. Tin thất lạc chuyển từ Đang tìm sang Đã tìm thấy, tin nhặt được chuyển từ Đang giữ sang Đã trả lại.
- Cập nhật họ tên, tên đăng nhập, email và mật khẩu.

### Quản trị viên

Giao diện quản trị cho phép xem, chỉnh sửa, xóa và cập nhật trạng thái bài đăng của các tài khoản. Quyền truy cập dữ liệu cần được bảo vệ bằng chính sách Supabase.

## Công nghệ

| Công nghệ | Vai trò |
| --- | --- |
| HTML5, CSS3 | Cấu trúc, biểu mẫu và giao diện thích ứng |
| JavaScript | Tìm kiếm, lọc, xử lý biểu mẫu và hiển thị dữ liệu |
| Supabase Auth | Đăng ký, đăng nhập và quản lý phiên |
| Supabase Database | Lưu hồ sơ và bài đăng |
| Supabase Storage | Lưu ảnh bài đăng trong bucket `post-images` |
| Leaflet 1.9.4, OpenStreetMap | Hiển thị và ghim vị trí trên bản đồ |
| Geolocation API | Lấy vị trí thiết bị khi người dùng yêu cầu |
| FileReader, Canvas | Đọc và thu nhỏ ảnh |
| GitHub Pages | Triển khai giao diện tĩnh |

## Cấu trúc thư mục

```text
index.html               Trang chủ gốc, dùng đường dẫn cơ sở thesis/html/
progress-report/         Ba báo cáo tiến độ định dạng .doc
supabase/migrations/     Tập lệnh cập nhật cơ sở dữ liệu
thesis/
├── html/                Các trang chủ, danh sách, chi tiết, đăng tin và tài khoản
├── css/                 Kiểu giao diện chung và riêng từng trang
├── js/
│   ├── supabase-config.js  Cấu hình kết nối Supabase
│   ├── storage.js          Hàm xác thực, truy cập dữ liệu và lưu ảnh
│   └── app.js              Xử lý giao diện và tương tác
└── assets/              Logo, biểu tượng, poster và ảnh mặc định
```

## Cập nhật loại đồ vật trong Supabase

Chạy `supabase/migrations/20261225_add_study_category.sql` trong SQL Editor của dự án Supabase để hỗ trợ năm nhóm đồ vật. Tập lệnh thêm cột `item_category` nếu chưa có và giữ khả năng đọc các loại đã lưu trước đây.

Với tin cũ chưa có loại đồ, giao diện thử nhận diện theo tên đồ vật và xếp vào Khác nếu không nhận diện được. Khi chưa chạy tập lệnh, chỉ có thể lưu tin nếu loại đã chọn khớp với loại nhận diện từ tên.

## Chạy và kiểm tra trên máy

Tại thư mục dự án, chạy `python -m http.server 8000 --bind 127.0.0.1` rồi mở [trang chủ](http://127.0.0.1:8000/). Website cần kết nối mạng để tải Supabase, Leaflet và bản đồ.

Chạy `node --test tests/*.test.cjs` để kiểm tra các hàm xử lý và liên kết tĩnh.

## Quyền truy cập dữ liệu

Trước khi triển khai cho người dùng thật, kiểm tra Row Level Security (RLS) và quyền trên bảng `posts`, `profiles` và bucket `post-images`. Người dùng chỉ được sửa hoặc xóa tin của mình. Quyền quản trị cần được kiểm tra ở máy chủ.

Việc che thông tin liên hệ trong giao diện không ngăn người khác đọc dữ liệu qua API nếu bảng vẫn cấp quyền đọc cột `contact`. Cần giới hạn quyền đọc ở cơ sở dữ liệu và cung cấp dữ liệu công khai đã che qua view hoặc RPC phù hợp. Các tệp migration hiện có chỉ cập nhật danh mục, chưa thiết lập các chính sách này.

## Giới hạn và hướng phát triển

- Bản đồ sử dụng máy chủ tile công cộng của OpenStreetMap và cần tuân thủ [chính sách sử dụng tile](https://operations.osmfoundation.org/policies/tiles/).
- Có thể bổ sung chức năng báo cáo tin sai, kiểm duyệt, liên hệ trong website và gợi ý các tin có khả năng khớp nhau.
