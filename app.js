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
  '<svg viewBox="0 0 61 50" aria-hidden="true"><use href="icons.svg#cup"></use></svg>';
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
  '<svg viewBox="0 0 37 41" aria-hidden="true"><use href="icons.svg#glass"></use></svg>';
function details(p) {
  document.title = p.name + " — Кофейня";
  const key = "coffee:" + p.id;
  const item = JSON.parse(localStorage.getItem(key)) || {
    id: p.id,
    variant: [0, 0, 0],
    qty: 1,
  };
  main.innerHTML = `<div class="detail">${p.type === "Капучино" ? '<img class="overhead" alt="" src="photos/overhead.webp">' : photo(p)}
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
for (const item of cart) item.addedAt ??= Date.now();
function save() {
  localStorage.setItem("coffee-order", JSON.stringify(cart));
  $("#count").textContent = cart.reduce((n, x) => n + x.qty, 0);
}
function add(item) {
  const match = cart.find(
    (x) => x.id === item.id && x.variant.join() === item.variant.join(),
  );
  if (match) {
    match.qty += item.qty;
    match.addedAt = Date.now();
  } else cart.push({ ...structuredClone(item), addedAt: Date.now() });
  save();
  showCart();
}
function totals() {
  const amount = cart.reduce((sum, x) => sum + cost(x), 0);
  $("#total").innerHTML =
    `<div>Сумма · чашек: ${$("#count").textContent}<span>${money(amount)}</span></div><div>Скидка 10%<span>${money(-amount / 10 || 0)}</span></div><div>Итого<strong>${money(amount * 0.9)}</strong></div>`;
}
const stages = ["Заказано", "Готовится", "Почти готово", "Подано"];
function renderItems() {
  const items = $("#items");
  const now = Date.now();
  const groups = stages.map(() => []);
  cart.forEach((item, index) => {
    const minutes = Math.max(0, Math.floor((now - item.addedAt) / 60000));
    const step = minutes < 1 ? 0 : minutes < 15 ? 1 : minutes < 20 ? 2 : 3;
    groups[step].push({ item, index, minutes });
  });
  if (!cart.length) {
    items.innerHTML = "<p>В заказе пока нет напитков.</p>";
    return;
  }
  stages.forEach((name, step) => {
    const group = groups[step];
    const block = document.createElement("section");
    block.className = "stage";
    if (group.length || groups.slice(step + 1).some((g) => g.length))
      block.classList.add("current");
    const age = group.length ? Math.min(...group.map((x) => x.minutes)) : 0;
    const time =
      age === 0
        ? "Только что"
        : age < 60
          ? age + " мин назад"
          : age < 1440
            ? Math.floor(age / 60) + " ч назад"
            : "Более суток";
    block.innerHTML = `<h3>${name}${group.length ? "<small>" + time + "</small>" : ""}</h3>`;
    items.append(block);
    for (const { item, index } of group) {
      const p = product(item);
      const choices = options(p).map((field, k) => field[item.variant[k] + 1]);
      const line = document.createElement("details");
      line.className = "line";
      line.innerHTML = `<summary>${photo(p)}<span>${p.name}</span><b>${item.qty}</b></summary><p>${choices.join(" · ")}</p><div class="row"><strong>${money(cost(item))}</strong></div>`;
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
      block.append(line);
    }
  });
}
function showCart() {
  if (!dialog.open) {
    dialog.innerHTML =
      '<div class="heading"><h2>Статус заказа</h2></div><div id="items"></div><div id="summary"><div id="total"></div><div class="slide"><span>Сдвиньте, чтобы закрыть</span><i aria-hidden="true">✓</i><input id="slide" type="range" min="0" max="100" value="0" aria-label="Сдвиньте вправо, чтобы закрыть панель"></div></div>';
    $(".heading").append(bag);
    bag.setAttribute("aria-expanded", true);
    bag.setAttribute("aria-label", "Скрыть заказ");
    dialog.showModal();
    bag.focus();
    const slider = $("#slide");
    slider.oninput = () => {
      slider.parentElement.style.setProperty("--progress", slider.value + "%");
    };
    slider.onchange = () => {
      if (slider.valueAsNumber >= 95) dialog.close();
      else {
        slider.value = 0;
        slider.oninput();
      }
    };
  }
  $("#items").replaceChildren();
  renderItems();
  totals();
}
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
    dialog.close();
};
dialog.onclose = () => {
  $("header").append(bag);
  bag.setAttribute("aria-expanded", false);
  bag.setAttribute("aria-label", "Мой заказ");
  bag.focus({ preventScroll: true });
};
bag.onclick = () => (dialog.open ? dialog.close() : showCart());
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
  scrollTo(0, 0);
}
window.onhashchange = route;
save();
route();
