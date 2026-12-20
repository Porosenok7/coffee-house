const $=s=>document.querySelector(s)
const main=$('main'), search=$('input')
const photo=p=>'<img alt="" src="photos/'+p.id+'.webp">'
const link=p=>'#'+p.id
const money=n=>n+' ₽'
const categories=['Всё меню',...new Set(menu.map(p=>p.type))]
let category=categories[0], slide=0
function catalog(){
document.title='Coffee House — меню'
main.innerHTML=`
<div class="hero">
<div id="featured"></div>
<div class="controls"><button aria-label="Назад">←</button><span></span><button aria-label="Вперёд">→</button></div>
</div>
<div class="toolbar"><h1>Меню кофе</h1>
<button id="burger" aria-expanded="false" aria-controls="filters">☰ Категории</button>
<nav id="filters" aria-label="Категории кофе">${categories.map(c=>'<button>'+c+'</button>').join('')}</nav></div>
<div class="grid"></div>`
function change(step){
 const featured=[menu[1],menu[4],menu[0]]
 slide=(slide+step+featured.length)%featured.length
 const p=featured[slide]
 $('#featured').innerHTML=`${photo(p)}<div class="copy"><small>✦ &nbsp; Выбор бариста</small><strong>${p.name}</strong><a href="${link(p)}">Выбрать за ${money(p.price)} &nbsp; ↗</a></div>`
 $('.controls span').textContent='0'+(slide+1)+' / 03'
}
change(0)
$('.controls button').onclick=()=>change(-1)
$('.controls button:last-child').onclick=()=>change(1)
const nav=$('nav'),burger=$('#burger')
burger.onclick=()=>burger.setAttribute('aria-expanded',nav.classList.toggle('open'))
for(const btn of nav.children)btn.onclick=()=>{
category=btn.textContent
nav.classList.remove('open')
burger.setAttribute('aria-expanded','false')
renderCards()
}
renderCards()
}
function renderCards(){
for(const btn of $('nav').children)btn.setAttribute('aria-pressed',btn.textContent===category)
$('#burger').textContent='☰ '+category
const normalize=s=>s.toLowerCase().replace(/[-\s]/g,'').replaceAll('ё','е')
const list=menu.filter(p=>(category===categories[0]||p.type===category)&&normalize(p.name).includes(normalize(search.value)))
$('.hero').hidden=!!search.value.trim()
$('.grid').innerHTML=list.map(p=>`<article><a href="${link(p)}" aria-label="Добавить кофе — ${p.name}">${photo(p)}<div><h2>${p.name}</h2><span>от ${money(p.price)}</span><b>+</b></div></a></article>`).join('')||'<p>Ничего не найдено. <button id="reset">Сбросить фильтры</button></p>'
if($('#reset'))$('#reset').onclick=()=>{category=categories[0];search.value='';renderCards()}
}
search.oninput=()=>{if(location.hash)location.hash='';else renderCards()}
catalog()
