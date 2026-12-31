const API_URL = 'https://dummyjson.com/products';
const PAGE_SIZE = 12;

// Mỗi kiểu sắp xếp ứng với tham số sortBy và order của API
const SORTS = {
  'default': {},
  'price-asc': { sortBy: 'price', order: 'asc' },
  'price-desc': { sortBy: 'price', order: 'desc' },
  'discount': { sortBy: 'discountPercentage', order: 'desc' },
};

const productList = document.getElementById('products');
const pagination = document.getElementById('pagination');
const sortSelect = document.getElementById('sort');
const summary = document.getElementById('summary');
const errorBox = document.getElementById('error');
const productTemplate = document.getElementById('product-template');
const skeletonTemplate = document.getElementById('skeleton-template');

const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

const addedMessage = document.getElementById('added-message');
const addedToast = new bootstrap.Toast('#added-toast');

let currentRequest;

// Trang và kiểu sắp xếp nằm trên URL, nên tải lại hoặc chia sẻ link vẫn giữ nguyên
function readState() {
  const params = new URLSearchParams(location.search);
  const page = Number(params.get('page'));
  const sort = params.get('sort');
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    sort: Object.hasOwn(SORTS, sort) ? sort : 'default',
  };
}

function buildUrl({ page, sort }) {
  const params = new URLSearchParams();
  if (page > 1) params.set('page', page);
  if (sort !== 'default') params.set('sort', sort);
  const query = params.toString();
  return location.pathname + (query ? `?${query}` : '');
}

function goTo(state) {
  history.pushState(null, '', buildUrl(state));
  load();
}

async function load() {
  // Hủy yêu cầu cũ để kết quả về muộn không ghi đè kết quả mới
  currentRequest?.abort();
  const request = new AbortController();
  currentRequest = request;

  const { page, sort } = readState();
  sortSelect.value = sort;
  errorBox.hidden = true;
  summary.textContent = 'Đang tải sản phẩm…';
  productList.setAttribute('aria-busy', 'true');
  productList.replaceChildren(
    ...Array.from({ length: PAGE_SIZE }, () => skeletonTemplate.content.cloneNode(true)),
  );

  const params = new URLSearchParams({
    limit: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
    select: 'title,price,discountPercentage,rating,brand,category,thumbnail,stock',
    ...SORTS[sort],
  });

  try {
    const response = await fetch(`${API_URL}?${params}`, { signal: request.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { products, total } = await response.json();
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    // Số trang trên URL vượt quá giới hạn: chuyển về trang cuối
    if (page > totalPages) {
      history.replaceState(null, '', buildUrl({ page: totalPages, sort }));
      load();
      return;
    }

    const first = (page - 1) * PAGE_SIZE + 1;
    summary.textContent = total
      ? `Hiển thị ${first}–${first + products.length - 1} trong ${total} sản phẩm`
      : 'Chưa có sản phẩm nào';
    productList.replaceChildren(...products.map(createProduct));
    renderPagination(page, totalPages, sort);
  } catch (error) {
    if (request.signal.aborted) return;
    console.error(error);
    summary.textContent = '';
    productList.replaceChildren();
    pagination.replaceChildren();
    errorBox.hidden = false;
  }
  productList.removeAttribute('aria-busy');
}

function createProduct(product) {
  const node = productTemplate.content.cloneNode(true);
  const find = (selector) => node.querySelector(selector);

  find('img').src = product.thumbnail;
  find('.brand').textContent = product.brand || product.category;
  find('.title').textContent = product.title;
  find('.rating').textContent = `★ ${decimal.format(product.rating)}/5`;
  find('.price').textContent = money.format(product.price);

  // Coi price là giá bán, từ đó tính ngược ra giá gốc.
  // Nhờ vậy giá đang hiển thị luôn khớp với thứ tự sắp xếp của API.
  const discount = product.discountPercentage;
  // Dưới 0,05% sẽ làm tròn thành "-0%" nên không hiển thị
  if (discount >= 0.05 && discount < 100) {
    find('.discount').textContent = `-${decimal.format(discount)}%`;
    find('.old-price').textContent = money.format(product.price / (1 - discount / 100));
  } else {
    find('.discount').remove();
    find('.old-price').remove();
  }

  const button = find('.add');
  if (product.stock > 0) {
    button.setAttribute('aria-label', `Thêm vào giỏ: ${product.title}`);
    button.addEventListener('click', () => addToCart(product));
  } else {
    button.disabled = true;
    button.textContent = 'Hết hàng';
  }
  return node;
}

function addToCart(product) {
  const added = Cart.add(product);
  addedMessage.textContent = added
    ? `Đã thêm ${product.title} vào giỏ hàng.`
    : `Giỏ hàng đã có tối đa ${product.stock} sản phẩm ${product.title} còn trong kho.`;
  addedToast.show();
}

function renderPagination(page, totalPages, sort) {
  const items = [createPageItem('‹', page - 1, { label: 'Trang trước', disabled: page === 1 })];

  let previous = 0;
  for (let number = 1; number <= totalPages; number++) {
    const isEdge = number === 1 || number === totalPages;
    if (!isEdge && Math.abs(number - page) > 1) continue;
    if (number - previous > 1) items.push(createPageItem('…', null, { disabled: true }));
    items.push(createPageItem(number, number, {
      label: `Trang ${number}`,
      active: number === page,
      // Màn hình nhỏ chỉ giữ trang đầu, trang hiện tại và trang cuối
      hideOnMobile: !isEdge && number !== page,
    }));
    previous = number;
  }

  items.push(createPageItem('›', page + 1, { label: 'Trang sau', disabled: page === totalPages }));
  pagination.replaceChildren(...items);

  function createPageItem(text, target, { label, active, disabled, hideOnMobile } = {}) {
    const item = document.createElement('li');
    item.className = 'page-item';
    item.classList.toggle('active', Boolean(active));
    item.classList.toggle('disabled', Boolean(disabled));
    if (hideOnMobile) item.classList.add('d-none', 'd-sm-block');

    const link = document.createElement(disabled ? 'span' : 'a');
    link.className = 'page-link';
    link.textContent = text;
    if (label) link.setAttribute('aria-label', label);
    if (active) link.setAttribute('aria-current', 'page');
    if (!disabled) {
      link.href = buildUrl({ page: target, sort });
      link.dataset.page = target;
    }
    item.append(link);
    return item;
  }
}

sortSelect.addEventListener('change', () => goTo({ page: 1, sort: sortSelect.value }));

pagination.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-page]');
  // Để trình duyệt tự xử lý khi người dùng mở link trong tab mới
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  goTo({ page: Number(link.dataset.page), sort: readState().sort });
  document.getElementById('top').scrollIntoView();
});

document.getElementById('retry').addEventListener('click', load);
window.addEventListener('popstate', load);

load();
