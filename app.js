const $ = (s) => document.querySelector(s);
const main = $("main"),
  search = $("input");
const photo = (p) => '<img alt="" src="photos/' + p.id + '.webp">';
const link = (p) => "#" + p.id;
const money = (n) => n + " ₽";
const categories = ["Всё меню", ...new Set(menu.map((p) => p.type))];
let category = categories[0],
  slide = 0;
function catalog() {
  document.title = "Coffee House — меню";
  main.innerHTML = `
<div class="hero">
<div id="featured"></div>
<div class="controls"><button aria-label="Назад">←</button><span></span><button aria-label="Вперёд">→</button></div>
</div>
<div class="toolbar"><h1>Меню кофе</h1>
<button id="burger" aria-expanded="false" aria-controls="filters">Категории</button>
<div class="types"><button class="prev" aria-label="Предыдущая категория">←</button><nav id="filters" aria-label="Категории кофе">${categories.map((c) => "<button>" + c + "</button>").join("")}</nav><button class="next" aria-label="Следующая категория">→</button></div></div>
<div class="grid"></div>`;
  function change(step) {
    const featured = [menu[1], menu[4], menu[0]];
    slide = (slide + step + featured.length) % featured.length;
    const p = featured[slide];
    $("#featured").innerHTML =
      `${photo(p)}<div class="copy"><small>✦ &nbsp; Выбор бариста</small><strong>${p.name}</strong><a href="${link(p)}">Выбрать за ${money(p.price)} &nbsp; →</a></div>`;
    $(".controls span").textContent = "0" + (slide + 1) + " / 03";
  }
  change(0);
  $(".controls button").onclick = () => change(-1);
  $(".controls button:last-child").onclick = () => change(1);
  const nav = $("nav"),
    burger = $("#burger");
  function shift(step) {
    const index =
      (categories.indexOf(category) + step + categories.length) %
      categories.length;
    nav.children[index].click();
  }
  $(".prev").onclick = () => shift(-1);
  $(".next").onclick = () => shift(1);
  burger.onclick = () =>
    burger.setAttribute("aria-expanded", nav.classList.toggle("open"));
  for (const btn of nav.children)
    btn.onclick = () => {
      category = btn.textContent;
      nav.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
      renderCards();
    };
  renderCards();
}
function renderCards() {
  for (const btn of $("nav").children)
    btn.setAttribute("aria-pressed", btn.textContent === category);
  $("#burger").textContent = "" + category;
  const normalize = (s) =>
    s.toLowerCase().replace(/[-\s]/g, "").replaceAll("ё", "е");
  const list = menu.filter(
    (p) =>
      (category === categories[0] || p.type === category) &&
      normalize(p.name).includes(normalize(search.value)),
  );
  $(".hero").hidden = !!search.value.trim();
  $(".grid").innerHTML =
    list
      .map(
        (p) =>
          `<article><a href="${link(p)}" aria-label="Добавить кофе — ${p.name}">${photo(p)}<div><h2>${p.name}</h2><span>от ${money(p.price)}</span><b>+</b></div></a></article>`,
      )
      .join("") ||
    '<p>Ничего не найдено. <button id="reset">Сбросить фильтры</button></p>';
  if ($("#reset"))
    $("#reset").onclick = () => {
      category = categories[0];
      search.value = "";
      renderCards();
    };
}
search.oninput = () => {
  if (location.hash) location.hash = "";
  else renderCards();
};
function options(p) {
  return [
    [
      "Объём",
      ...(p.id === "espresso"
        ? ["30 мл", "60 мл", "90 мл"]
        : ["200 мл", "300 мл", "400 мл"]),
    ],
    [
      "Молоко",
      p.type === "Чёрный" ? "Без молока" : "Обычное",
      "Овсяное",
      "Кокосовое",
      "Безлактозное",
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
function details(p) {
  document.title = p.name + " — Coffee House";
  const key = "coffee:" + p.id;
  const item = JSON.parse(localStorage.getItem(key)) || {
    id: p.id,
    variant: [0, 0, 0],
    qty: 1,
  };
  main.innerHTML = `<a href="#">← В меню</a><div class="detail">${photo(p)}
<section><h1>${p.name}</h1><p>${p.description}</p>
${options(p)
  .map(
    (
      [title, ...values],
      i,
    ) => `<div class="row"><label for="field${i}">${title}</label>
<select id="field${i}">${values.map((v, j) => `<option>${v}${j && i < 2 ? " +" + money(i ? 40 : j * 50) : ""}</option>`).join("")}</select></div>`,
  )
  .join("")}
<div class="row" id="qty">Чашки</div><button class="primary"></button></section></div>`;
  function update() {
    localStorage.setItem(key, JSON.stringify(item));
    $(".primary").textContent = "Добавить в заказ · " + money(cost(item));
  }
  document.querySelectorAll("select").forEach((field, i) => {
    field.selectedIndex = item.variant[i];
    field.onchange = () => {
      item.variant[i] = field.selectedIndex;
      update();
    };
  });
  $("#qty").append(counter(item, update));
  $(".primary").onclick = () => add(item);
  update();
}
function route() {
  const p = menu.find((p) => link(p) === location.hash);
  if (p) details(p);
  else catalog();
  scrollTo(0, 0);
}
window.onhashchange = route;
route();
const cart = JSON.parse(localStorage.getItem("coffee-order")) || [];
const dialog = $("dialog");
function save() {
  localStorage.setItem("coffee-order", JSON.stringify(cart));
  $("#count").textContent = cart.reduce((n, item) => n + item.qty, 0);
}
function add(item) {
  const match = cart.find(
    (x) => x.id === item.id && x.variant.join() === item.variant.join(),
  );
  if (match) match.qty += item.qty;
  else cart.push(structuredClone(item));
  save();
  showCart();
}
function showCart() {
  dialog.innerHTML =
    '<div class="row"><h2>Мой заказ</h2><button id="close" aria-label="Закрыть">×</button></div>';
  $("#close").onclick = () => dialog.close();
  if (!cart.length)
    dialog.insertAdjacentHTML(
      "beforeend",
      "<p>Заказ пока пуст. Выберите напиток в меню.</p>",
    );
  cart.forEach((item, index) => {
    const p = product(item);
    const choices = options(p).map((field, i) => field[item.variant[i] + 1]);
    const line = document.createElement("div");
    line.className = "line";
    line.innerHTML = `<div class="row">${photo(p)}<div><strong>${p.name}</strong><p>${choices.join(" · ")}</p></div><button class="remove" aria-label="Удалить ${p.name}">×</button></div><div class="row"><strong>${money(cost(item))}</strong></div>`;
    line.lastChild.prepend(
      counter(item, () => {
        save();
        line.lastChild.lastChild.textContent = money(cost(item));
        total();
      }),
    );
    line.querySelector(".remove").onclick = () => {
      cart.splice(index, 1);
      save();
      showCart();
    };
    dialog.append(line);
  });
  dialog.insertAdjacentHTML(
    "beforeend",
    '<div class="row" id="total"></div><button class="primary">Вернуться в меню</button>',
  );
  function total() {
    $("#total").innerHTML =
      `<span>Всего чашек: ${$("#count").textContent}</span><strong>Итого: ${money(cart.reduce((sum, x) => sum + cost(x), 0))}</strong>`;
  }
  total();
  $("dialog .primary").onclick = () => {
    dialog.close();
    location.hash = "";
  };
  if (!dialog.open) dialog.show();
  dialog.focus();
}
$("#bag").onclick = () => (dialog.open ? dialog.close() : showCart());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") dialog.close();
});
document.addEventListener("click", (e) => {
  if (
    dialog.open &&
    !e.target.closest("dialog,#bag,.detail .primary") &&
    !e.composedPath().includes(dialog)
  )
    dialog.close();
});
save();
