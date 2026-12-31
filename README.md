# Product Shop

Trang bán hàng gồm danh sách sản phẩm, giỏ hàng và các bước thanh toán. Dùng HTML, CSS, JavaScript thuần và Bootstrap 5, dữ liệu từ [DummyJSON](https://dummyjson.com/products).

## Chức năng

- **Sản phẩm** (`index.html`): phân trang 12 sản phẩm mỗi trang; sắp xếp mặc định, giá thấp đến cao, giá cao đến thấp, giảm giá nhiều.
- **Giỏ hàng** (`cart.html`): thêm, xóa, đổi số lượng trong giới hạn tồn kho, tính tổng tiền. Giỏ hàng vẫn còn sau khi tải lại trang.
- **Thanh toán** (`checkout.html`): giao hàng → phương thức thanh toán → xác nhận → hoàn tất. Có kiểm tra dữ liệu và không cho bỏ qua bước.

## Cấu trúc

```
js/products.js     Gọi API, phân trang, sắp xếp, nút thêm vào giỏ
js/cart-store.js   Dữ liệu giỏ hàng (localStorage), dùng chung cho mọi trang
js/cart.js         Trang giỏ hàng
js/checkout.js     Các bước thanh toán
css/style.css      Giao diện
```

## Lưu ý

- Thanh toán chỉ là mô phỏng: đơn hàng được tạo trên trình duyệt, không gửi đi đâu và không có giao dịch thật.
- `price` từ API được coi là giá bán. Giá gốc (gạch ngang) được tính từ `price` và `discountPercentage`.

## Chạy thử

Mở `index.html` bằng trình duyệt. Cần có kết nối mạng.
