// Giỏ hàng dùng chung cho mọi trang, lưu trong localStorage
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const Cart = {
  KEY: 'product-shop-cart',

  items() {
    try {
      const items = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  },

  save(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
    this.renderCount();
  },

  // Trả về false nếu trong giỏ đã có đủ số lượng còn trong kho
  add({ id, title, price, thumbnail, stock }) {
    const items = this.items();
    const existing = items.find((item) => item.id === id);
    if ((existing?.quantity ?? 0) >= stock) return false;
    if (existing) {
      Object.assign(existing, { price, stock, quantity: existing.quantity + 1 });
    } else {
      items.push({ id, title, price, thumbnail, stock, quantity: 1 });
    }
    this.save(items);
    return true;
  },

  setQuantity(id, quantity) {
    const items = this.items();
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    item.quantity = Math.min(Math.max(1, quantity), item.stock);
    this.save(items);
  },

  remove(id) {
    this.save(this.items().filter((item) => item.id !== id));
  },

  clear() {
    this.save([]);
  },

  count(items = this.items()) {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  },

  // Tính theo cent để tránh sai số của số thập phân
  total(items = this.items()) {
    return items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100;
  },

  renderCount() {
    document.getElementById('cart-count').textContent = this.count();
  },
};

Cart.renderCount();

// Cập nhật khi giỏ hàng thay đổi ở tab khác hoặc khi bấm Back
window.addEventListener('storage', () => Cart.renderCount());
window.addEventListener('pageshow', () => Cart.renderCount());
