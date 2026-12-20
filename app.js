const $ = (s) => document.querySelector(s);
const main = $("main"),
  search = $("input"),
  dialog = $("dialog"),
  bag = $("#bag");
const categories = [...new Set(menu.map((p) => p.type)), "Все"];
let category = categories[0];
const photo = (p) => '<img alt="" src="photos/' + p.image + '.webp">';
const money = (n) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " ₽";
const cup =
  '<svg viewBox="0 0 42 36"><path fill="currentColor" d="M3 11q16 6 31 0Q31 31 18 31T3 11"/><path d="M34 14Q46 12 32 24M5 33h28M9 8q9 3 19 0M15 5q-5-3 3-4M22 5q-5-3 3-4"/></svg>';
function expand(open) {
  $("#types")?.classList.toggle("open", open);
  $("#burger").setAttribute("aria-expanded", open);
}
$("#burger").onclick = () => expand(!$("#types").classList.contains("open"));
function catalog() {
  document.title = "Кофейня — меню";
  main.innerHTML = `<h1 class="sr">Меню кофейни</h1>
 <nav id="types" aria-label="Категории кофе"><button class="prev" aria-label="Предыдущая категория"></button><div id="list"></div><button class="next" aria-label="Следующая категория"></button></nav>
 <div class="grid"></div>`;
  $(".prev").onclick = () => selectCategory(-1);
  $(".next").onclick = () => selectCategory(1);
  expand(false);
  renderCards();
}
function selectCategory(step) {
  category =
    categories[
      (categories.indexOf(category) + step + categories.length) %
        categories.length
    ];
  search.value = "";
  expand(false);
  renderCards();
}
function renderCards() {
  const start = categories.indexOf(category);
  $("#list").innerHTML = categories
    .map(
      (_, i) =>
        `<button aria-pressed="${i === 0}">${i === 0 ? cup : ""}${categories[(i + start) % categories.length]}</button>`,
    )
    .join("");
  Array.from($("#list").children).forEach(
    (btn, i) => (btn.onclick = () => selectCategory(i)),
  );
  const normalize = (s) =>
    s.toLowerCase().replace(/[-\s]/g, "").replaceAll("ё", "е");
  const q = normalize(search.value);
  const items = menu.filter((p) =>
    q
      ? normalize(p.name + " " + p.type).includes(q)
      : category === "Все" || p.type === category,
  );
  $(".grid").innerHTML =
    items
      .map(
        (p) =>
          `<article><a href="#${p.id}" aria-label="Добавить кофе — ${p.name}">${photo(p)}<span>+</span><b>${money(p.price)}</b><h2>${p.name}</h2></a></article>`,
      )
      .join("") ||
    '<p>Ничего не найдено. <button id="reset">Сбросить поиск</button></p>';
  if ($("#reset")) $("#reset").onclick = () => selectCategory(0);
}
search.oninput = () => {
  expand(false);
  renderCards();
};
function options(p) {
  return [
    [
      "Объём",
      ...(p.id === "espresso"
        ? ["30 мл", "60 мл", "90 мл", "120 мл"]
        : ["200 мл", "300 мл", "400 мл", "500 мл"]),
    ],
    [
      "Молоко",
      ["black", "espresso"].includes(p.id) ? "Без молока" : "Обычное",
      "Овсяное",
      "Кокосовое",
      "Безлактозное",
      "Соевое",
      "Миндальное",
    ],
    ["Сахар", "Без сахара", "1 ложка", "2 ложки", "3 ложки"],
  ];
}
const product = (item) => menu.find((p) => p.id === item.id);
const cost = (item) =>
  (product(item).price + item.variant[0] * 50 + (item.variant[1] ? 40 : 0)) *
  item.qty;
function counter(item, refresh) {
  const box = document.createElement("div");
  box.className = "row counter";
  box.innerHTML =
    '<button aria-label="Уменьшить">−</button><output></output><button aria-label="Увеличить">+</button>';
  function step(n) {
    item.qty = Math.max(1, item.qty + n);
    box.children[1].value = item.qty;
    box.firstChild.disabled = item.qty === 1;
    if (n) refresh();
  }
  box.firstChild.onclick = () => step(-1);
  box.lastChild.onclick = () => step(1);
  step(0);
  return box;
}
const glass =
  '<svg viewBox="0 0 32 36"><path d="M5 9h22l-3 24H8zM3 9l2-5h22l2 5zM8 4V1h16v3"/><path fill="currentColor" d="M6 14h20l-1 10H7z"/></svg>';
function details(p) {
  document.title = p.name + " — Кофейня";
  const key = "coffee:" + p.id;
  const item = JSON.parse(localStorage.getItem(key)) || {
    id: p.id,
    variant: [0, 0, 0],
    qty: 1,
  };
  main.innerHTML = `<div class="detail">${photo(p)}
 <section><h1>${p.name}</h1><p>${p.description}</p>
 ${options(p)
   .map(
     ([title, ...values], i) =>
       `<fieldset><legend>${title}</legend><div class="choices">${values.map((v, j) => `<button>${i === 0 ? glass : ""}${v}</button>`).join("")}</div></fieldset>`,
   )
   .join("")}
 <div id="qty"><b></b></div><button class="primary">Добавить в заказ</button></section></div>`;
  const groups = document.querySelectorAll(".choices");
  function update() {
    localStorage.setItem(key, JSON.stringify(item));
    $("#qty b").textContent = money(cost(item));
    groups.forEach((g, i) =>
      Array.from(g.children).forEach((btn, j) =>
        btn.setAttribute("aria-pressed", j === item.variant[i]),
      ),
    );
  }
  groups.forEach((g, i) =>
    Array.from(g.children).forEach(
      (btn, j) =>
        (btn.onclick = () => {
          item.variant[i] = j;
          update();
        }),
    ),
  );
  $("#qty").append(counter(item, update));
  $(".primary").onclick = () => add(item);
  update();
}
const cart = JSON.parse(localStorage.getItem("coffee-order")) || [];
let placed = Number(localStorage.getItem("coffee-time"));
const stages = ["В заказе", "Принят", "Готовится", "Готов к выдаче", "Выдан"];
function stage() {
  return placed
    ? Math.min(3, 1 + Math.floor(Math.max(0, Date.now() - placed) / 10000))
    : 0;
}
function save() {
  localStorage.setItem("coffee-order", JSON.stringify(cart));
  localStorage.setItem("coffee-time", placed);
  $("#count").textContent = cart.reduce((n, x) => n + x.qty, 0);
}
function add(item) {
  if (placed) {
    showCart();
    return;
  }
  const match = cart.find(
    (x) => x.id === item.id && x.variant.join() === item.variant.join(),
  );
  if (match) match.qty += item.qty;
  else cart.push(structuredClone(item));
  save();
  showCart();
}
function totals() {
  const amount = cart.reduce((sum, x) => sum + cost(x), 0);
  $("#total").innerHTML =
    `<div>Чашек: ${$("#count").textContent}<span>${money(amount)}</span></div><div>Скидка 10%<span>−${money(amount / 10)}</span></div><div>Итого<strong>${money(amount * 0.9)}</strong></div>`;
}
function showCart(done = false) {
  const current = done ? 4 : stage();
  dialog.dataset.stage = current;
  dialog.innerHTML =
    '<div class="heading"><h2>Мой заказ</h2><button id="close">Скрыть →</button></div><div id="items"></div><div id="summary"></div>';
  $("#close").onclick = () => dialog.close();
  const items = $("#items");
  if (!cart.length)
    items.innerHTML = done
      ? "<h3>Заказ выдан</h3><p>Спасибо! Приятного кофе.</p>"
      : "<p>В заказе пока нет напитков.</p>";
  else {
    for (let i = placed ? 1 : 0; i < stages.length; i++) {
      const h = document.createElement("h3");
      h.textContent = stages[i];
      items.append(h);
      if (i !== current) continue;
      h.className = "active";
      for (const [index, item] of cart.entries()) {
        const p = product(item);
        const choices = options(p).map(
          (field, k) => field[item.variant[k] + 1],
        );
        const line = document.createElement("div");
        line.className = "line";
        line.innerHTML = `${photo(p)}<div>${p.name}<p>${choices.join(" · ")}</p><div class="row"><strong>${money(cost(item))}</strong></div></div><b>${item.qty}</b>`;
        if (!placed) {
          const row = line.querySelector(".row");
          row.prepend(
            counter(item, () => {
              save();
              line.querySelector("b").textContent = item.qty;
              row.querySelector("strong").textContent = money(cost(item));
              totals();
            }),
          );
          const remove = document.createElement("button");
          remove.className = "remove";
          remove.setAttribute("aria-label", "Удалить " + p.name);
          remove.textContent = "×";
          remove.onclick = () => {
            cart.splice(index, 1);
            save();
            showCart();
          };
          row.append(remove);
        }
        items.append(line);
      }
    }
  }
  const summary = $("#summary");
  summary.innerHTML = '<div id="total"></div><button class="primary"></button>';
  if (cart.length) totals();
  const action = $("#summary button");
  action.textContent = !cart.length
    ? "В меню"
    : !placed
      ? "Оформить заказ"
      : current === 3
        ? "Забрать заказ"
        : "Заказ оформлен";
  action.disabled = placed > 0 && current < 3;
  action.onclick = () => {
    if (!cart.length) {
      dialog.close();
      location.hash = "";
      return;
    }
    if (!placed) {
      placed = Date.now();
      save();
      showCart();
    } else if (stage() === 3) {
      cart.length = 0;
      placed = 0;
      save();
      showCart(true);
      syncButton();
    }
  };
  syncButton();
  if (!dialog.open) {
    dialog.show();
    main.inert = true;
    $("#shade").hidden = false;
    bag.setAttribute("aria-expanded", true);
    $("#close").focus();
  }
}
function syncButton() {
  const button = $("main .primary");
  if (button)
    button.textContent = placed ? "Статус заказа" : "Добавить в заказ";
}
setInterval(() => {
  if (dialog.open && placed && stage() !== Number(dialog.dataset.stage))
    showCart();
}, 500);
bag.onclick = () => (dialog.open ? dialog.close() : showCart());
$("#shade").onclick = () => dialog.close();
dialog.onclose = () => {
  main.inert = false;
  $("#shade").hidden = true;
  bag.setAttribute("aria-expanded", false);
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    dialog.close();
    expand(false);
  }
});
function route() {
  dialog.close();
  const p = menu.find((x) => "#" + x.id === location.hash);
  document.body.classList.toggle("selected", !!p);
  if (p) details(p);
  else catalog();
  syncButton();
  scrollTo(0, 0);
}
window.onhashchange = route;
save();
route();
