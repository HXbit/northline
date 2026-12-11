const KEY = "northline-order-v1";

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  paintCount();
}

function paintCount() {
  const count = load().reduce((sum, item) => sum + Number(item.qty || 0), 0);
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = String(count);
  });
}

function money(value) {
  return `$${Number(value).toFixed(2)}`;
}

document.addEventListener("click", (event) => {
  const add = event.target.closest("[data-add]");
  if (add) {
    const card = add.closest("[data-product]");
    const qtyInput = card.querySelector("[data-qty]");
    const qty = Math.max(1, Math.min(99, Number(qtyInput?.value || 1)));
    const item = {
      id: card.dataset.id,
      name: card.dataset.name,
      nameEn: card.dataset.nameEn,
      price: Number(card.dataset.price),
      unit: card.dataset.unit,
      qty,
    };
    const cart = load();
    const found = cart.find((row) => row.id === item.id);
    if (found) found.qty = Math.min(99, found.qty + qty);
    else cart.push(item);
    save(cart);
    const previous = add.textContent;
    add.textContent = "已加入订单";
    window.setTimeout(() => {
      add.textContent = previous;
    }, 900);
    return;
  }

  const remove = event.target.closest("[data-remove]");
  if (remove) {
    save(load().filter((row) => row.id !== remove.dataset.remove));
    renderOrder();
  }
});

function renderOrder() {
  const root = document.querySelector("[data-order-root]");
  if (!root) return;
  const cart = load();
  if (!cart.length) {
    root.innerHTML = '<p class="empty">订单是空的。先从<a href="index.html">出口清单</a>里选一件。</p>';
    return;
  }
  const goods = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  root.innerHTML = cart
    .map(
      (item) => `
      <div class="cart-line">
        <div>
          <strong>${item.name}</strong>
          <span class="cat-en">${item.nameEn}</span>
        </div>
        <div>${item.qty} ${item.unit} · ${money(item.price * item.qty)}</div>
        <button class="ghost" type="button" data-remove="${item.id}">移除</button>
      </div>`,
    )
    .join("") + `<div class="total"><span>货价合计</span><span>${money(goods)}</span></div>
    <p class="note">运费还没算。确认国家和包裹重量后再加。这是下单请求，付款在卖家确认库存之后。</p>`;
}

function slipText(cart, fields) {
  const goods = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const lines = cart.map(
    (item) => `- ${item.name} / ${item.nameEn} × ${item.qty} ${item.unit} = ${money(item.price * item.qty)}`,
  );
  const ref = `NL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  return [
    `Northline 订单条 ${ref}`,
    `收货人: ${fields.name}`,
    `邮箱: ${fields.email}`,
    `国家或地区: ${fields.country}`,
    `城市: ${fields.city || "未填"}`,
    `备注: ${fields.note || "无"}`,
    "商品:",
    ...lines,
    `货价合计: ${money(goods)}`,
    "运费: 待按目的地确认",
    "状态: 待卖家确认库存。确认前不用付款。",
  ].join("\n");
}

const form = document.querySelector("#order-form");
if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("[data-form-error]");
    const cart = load();
    const fields = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      country: form.country.value.trim(),
      city: form.city.value.trim(),
      note: form.note.value.trim(),
    };
    if (!cart.length) {
      error.textContent = "订单是空的。";
      return;
    }
    if (!fields.name || !fields.country || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      error.textContent = "请填写收货人、有效邮箱和国家或地区。";
      return;
    }
    error.textContent = "";
    const text = slipText(cart, fields);
    const slip = document.querySelector("[data-slip]");
    slip.hidden = false;
    slip.textContent = text;
    slip.scrollIntoView({ block: "nearest" });
    const mail = document.querySelector("[data-mail]");
    const seller = document.body.dataset.seller || "";
    if (mail && seller) {
      mail.hidden = false;
      mail.href = `mailto:${seller}?subject=${encodeURIComponent("Northline order")}&body=${encodeURIComponent(text)}`;
    }
  });
}

paintCount();
renderOrder();
