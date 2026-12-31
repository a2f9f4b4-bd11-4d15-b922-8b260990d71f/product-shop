const DRAFT_KEY = 'product-shop-checkout';
const ORDER_KEY = 'product-shop-order';
const STEPS = ['shipping', 'payment', 'review', 'done'];
const PAYMENTS = {
  cod: 'Thanh toán khi nhận hàng',
  bank: 'Chuyển khoản ngân hàng',
};

const byId = (id) => document.getElementById(id);
const shippingForm = byId('shipping-form');
const paymentForm = byId('payment-form');

// Thông tin đang nhập chỉ giữ trong phiên hiện tại của trình duyệt
function read(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

function write(key, value) {
  sessionStorage.setItem(key, JSON.stringify(value));
}

function saveDraft(changes) {
  write(DRAFT_KEY, { ...read(DRAFT_KEY), ...changes });
}

function restoreForms() {
  const draft = read(DRAFT_KEY) ?? {};
  for (const [name, value] of Object.entries(draft.shipping ?? {})) {
    const input = shippingForm.elements[name];
    if (input) input.value = value;
  }
  if (PAYMENTS[draft.payment]) paymentForm.elements.payment.value = draft.payment;
}

// Bước hiện tại nằm trên URL (#payment, #review...) nên nút Back hoạt động.
// Không cho bỏ qua bước chưa hoàn thành.
function allowedStep() {
  const requested = location.hash.slice(1);
  const draft = read(DRAFT_KEY) ?? {};
  if (requested === 'done' && read(ORDER_KEY)) return 'done';
  if (!STEPS.includes(requested) || requested === 'shipping') return 'shipping';
  if (!draft.shipping || !shippingForm.checkValidity()) return 'shipping';
  if (requested !== 'payment' && !PAYMENTS[draft.payment]) return 'payment';
  return requested === 'done' ? 'review' : requested;
}

function render({ moveFocus = false } = {}) {
  const step = allowedStep();
  const items = Cart.items();
  const isDone = step === 'done';
  const isEmpty = !isDone && items.length === 0;

  byId('empty').hidden = !isEmpty;
  byId('steps').hidden = isEmpty;
  byId('checkout').hidden = isDone || isEmpty;
  byId('done').hidden = !isDone;

  document.querySelectorAll('[data-step]').forEach((section) => {
    section.hidden = section.dataset.step !== step;
  });
  byId('steps').querySelectorAll('li').forEach((item, index) => {
    const current = STEPS.indexOf(step);
    item.classList.toggle('complete', index < current || isDone);
    if (index === current) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });

  if (isDone) {
    renderDone(read(ORDER_KEY));
  } else {
    byId('order-items').replaceChildren(...items.map(createLine));
    byId('order-total').textContent = money.format(Cart.total(items));
  }
  if (step === 'review') renderReview(read(DRAFT_KEY));

  if (moveFocus && !isEmpty) {
    window.scrollTo(0, 0);
    document.querySelector(isDone ? '#done h2' : `[data-step="${step}"] h2`).focus({ preventScroll: true });
  }
}

function createLine(item) {
  const line = document.createElement('li');
  line.className = 'line';
  const name = document.createElement('span');
  name.textContent = `${item.title} × ${item.quantity}`;
  const price = document.createElement('span');
  price.textContent = money.format(Cart.total([item]));
  line.append(name, price);
  return line;
}

function renderReview({ shipping, payment }) {
  const lines = [
    shipping.name,
    `${shipping.phone}, ${shipping.email}`,
    `${shipping.address}, ${shipping.city}`,
  ];
  if (shipping.note) lines.push(`Ghi chú: ${shipping.note}`);
  byId('review-shipping').textContent = lines.join('\n');
  byId('review-payment').textContent = PAYMENTS[payment];
}

function renderDone(order) {
  byId('done-name').textContent = order.name;
  byId('done-id').textContent = order.id;
  byId('done-payment').textContent = PAYMENTS[order.payment];
  byId('done-total').textContent = money.format(Cart.total(order.items));
  byId('done-items').replaceChildren(...order.items.map(createLine));
}

shippingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!shippingForm.checkValidity()) {
    shippingForm.classList.add('was-validated');
    shippingForm.querySelector(':invalid').focus();
    return;
  }
  const shipping = Object.fromEntries(
    [...new FormData(shippingForm)].map(([name, value]) => [name, value.trim()]),
  );
  saveDraft({ shipping });
  location.hash = 'payment';
});

paymentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  saveDraft({ payment: new FormData(paymentForm).get('payment') });
  location.hash = 'review';
});

byId('place-order').addEventListener('click', () => {
  const items = Cart.items();
  const draft = read(DRAFT_KEY);
  // Giỏ hàng có thể vừa bị xóa ở tab khác
  if (!items.length || !draft?.shipping) {
    render();
    return;
  }
  write(ORDER_KEY, {
    id: `DH${Date.now().toString().slice(-8)}`,
    name: draft.shipping.name,
    payment: draft.payment,
    items,
  });
  Cart.clear();
  sessionStorage.removeItem(DRAFT_KEY);
  shippingForm.reset();
  shippingForm.classList.remove('was-validated');
  paymentForm.reset();
  location.replace('#done');
});

window.addEventListener('hashchange', () => render({ moveFocus: true }));
window.addEventListener('storage', () => render());
window.addEventListener('pageshow', () => render());

restoreForms();
render();
