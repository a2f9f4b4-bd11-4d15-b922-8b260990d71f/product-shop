const cartItems = document.getElementById('cart-items');
const itemTemplate = document.getElementById('item-template');
const cartStatus = document.getElementById('cart-status');

function render() {
  const items = Cart.items();
  document.getElementById('empty').hidden = items.length > 0;
  document.getElementById('cart').hidden = items.length === 0;
  document.getElementById('cart-quantity').textContent = Cart.count(items);
  document.getElementById('cart-total').textContent = money.format(Cart.total(items));
  cartItems.replaceChildren(...items.map(createItem));
}

function createItem(item) {
  const node = itemTemplate.content.cloneNode(true);
  const find = (selector) => node.querySelector(selector);

  find('.cart-item').dataset.id = item.id;
  find('img').src = item.thumbnail;
  find('.title').textContent = item.title;
  find('.unit-price').textContent = `${money.format(item.price)} / sản phẩm`;
  find('.quantity').textContent = item.quantity;
  find('.line-total').textContent = money.format(Cart.total([item]));
  find('.decrease').disabled = item.quantity <= 1;
  find('.increase').disabled = item.quantity >= item.stock;
  find('.decrease').setAttribute('aria-label', `Giảm số lượng ${item.title}`);
  find('.increase').setAttribute('aria-label', `Tăng số lượng ${item.title}`);
  find('.remove').setAttribute('aria-label', `Xóa ${item.title}`);

  if (item.quantity >= item.stock) {
    find('.stock-note').hidden = false;
    find('.stock-note').textContent = `Chỉ còn ${item.stock} sản phẩm`;
  }
  return node;
}

cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const id = Number(button.closest('.cart-item').dataset.id);
  const item = Cart.items().find((entry) => entry.id === id);

  if (!item || button.classList.contains('remove')) {
    Cart.remove(id);
    render();
    cartStatus.textContent = item ? `Đã xóa ${item.title}` : '';
    return;
  }

  const action = button.classList.contains('increase') ? 'increase' : 'decrease';
  Cart.setQuantity(id, item.quantity + (action === 'increase' ? 1 : -1));
  render();

  // Danh sách được vẽ lại nên cần trả con trỏ bàn phím về đúng nút
  const row = cartItems.querySelector(`[data-id="${id}"]`);
  const target = row.querySelector(`.${action}`);
  (target.disabled ? row.querySelector('.stepper button:enabled') : target)?.focus();
  cartStatus.textContent = `${item.title}: số lượng ${row.querySelector('.quantity').textContent}`;
});

window.addEventListener('storage', render);
window.addEventListener('pageshow', render);
render();
