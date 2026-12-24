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
- Xem chi tiết tin, ảnh và vị trí trên bản đồ nếu có. Giao diện che một phần thông tin liên hệ khi chưa đăng nhập.
- Xem trang giới thiệu và hướng dẫn sử dụng.
- Đăng ký tài khoản và đăng nhập bằng email hoặc tên đăng nhập.

### Người dùng đã đăng nhập

- Chọn đăng tin nhặt được đồ hoặc đồ thất lạc. Nhãn tên đồ vật, địa điểm, ngày và ảnh thay đổi theo loại tin.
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
thesis/
├── html/                Các trang chủ, danh sách, chi tiết, đăng tin và tài khoản
├── css/                 Kiểu giao diện chung và riêng từng trang
├── js/
│   ├── supabase-config.js  Cấu hình kết nối Supabase
│   ├── storage.js          Hàm xác thực, truy cập dữ liệu và lưu ảnh
│   └── app.js              Xử lý giao diện và tương tác
└── assets/              Logo, biểu tượng, poster và ảnh mặc định
```

## Giới hạn và hướng phát triển

- Bản đồ sử dụng máy chủ tile công cộng của OpenStreetMap và cần tuân thủ [chính sách sử dụng tile](https://operations.osmfoundation.org/policies/tiles/).
- Có thể bổ sung chức năng báo cáo tin sai, kiểm duyệt, liên hệ trong website và gợi ý các tin có khả năng khớp nhau.
