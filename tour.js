const albums = [
  {place:'6', name:'Дом на 6 гостей', frames:[[66,'Зимой у дома'],[71,'Гостиная'],[73,'Спальня'],[45,'Общая комната'],[75,'Вид из окна'],[56,'Дом вечером'],[40,'Дом в лесу']]},
  {place:'8', name:'Дом на 8 гостей', frames:[[92,'Фасад'],[82,'Кухня и общий стол'],[89,'Спальня'],[83,'Гостиная'],[84,'Кухня'],[109,'Летом у дома']]},
  {place:'bath', name:'Баня на дровах', frames:[['bath-rest-area','Предбанник'],[32,'Полки в парной'],[37,'Чан на террасе'],[0,'Дровяная печь'],[23,'Вид из парной'],[26,'Веники']]}
];
albums.push({place:'tomsk', name:'Дом под Томском', frames:[["tomsk/2", "Дом среди сосен"], ["tomsk/9", "Гостиная"], ["tomsk/13", "Обеденный стол"], ["tomsk/30", "Зимой у дома"], ["tomsk/31", "Летом у дома"], ["tomsk/22", "Спальное место"], ["tomsk/1", "Душевая"], ["tomsk/3", "У окна"], ["tomsk/4", "Вид с участка"], ["tomsk/5", "В прихожей"], ["tomsk/6", "Завтрак в доме"], ["tomsk/7", "Детали дома"], ["tomsk/8", "Чай на кухне"], ["tomsk/10", "На участке"], ["tomsk/11", "В ванной"], ["tomsk/12", "Вечерний свет"], ["tomsk/14", "Кухня"], ["tomsk/15", "Сервировка"], ["tomsk/16", "Вход на участок"], ["tomsk/17", "У дивана"], ["tomsk/18", "У окна зимой"], ["tomsk/19", "В столовой"], ["tomsk/20", "На кухне вечером"], ["tomsk/21", "Окно гостиной"], ["tomsk/23", "На втором уровне"], ["tomsk/24", "Вечером у окна"], ["tomsk/25", "Гостиная вечером"], ["tomsk/26", "Вид из коридора"], ["tomsk/27", "Ванная"], ["tomsk/28", "Полотенца"], ["tomsk/29", "Столовая"], ["tomsk/32", "Сосны зимой"]]});
const sequence = albums.flatMap(album => album.frames.slice(0,3).map(([id,label]) => ({src:'assets/'+(album===albums[2] || album===albums[3]?'':'hero-')+id+'.webp', caption:(album===albums[3]?'':'Шерегеш · ')+album.name+' · '+label})));
const layers = Array.from(document.querySelectorAll('.tour-background img'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let slide = 0, visibleLayer = 0, request = 0, timer;
function advance(delta) {
  slide = (slide + delta + sequence.length) % sequence.length;
  const frame = sequence[slide];
  const pending = ++request;
  const next = 1-visibleLayer;
  const layer = layers[next];
  layer.src = frame.src;
  layer.decode().then(() => {
    if (pending !== request) return;
    layer.classList.add('active');
    layers[visibleLayer].classList.remove('active');
    visibleLayer = next;
    $('#tour-caption').textContent = frame.caption;
  }).catch(() => {});
}
function playback(on) {
  clearInterval(timer);
  timer = on ? setInterval(() => { if (!document.hidden && !$('#photo-view').open) advance(1); },6500) : null;
}
function manual(delta) { playback(false); advance(delta); }
playback(!reduced.matches);
reduced.addEventListener('change',() => playback(!reduced.matches));
let origin;
$('.hero').addEventListener('touchstart', e => { origin = e.touches[0]; },{passive:true});
$('.hero').addEventListener('touchend', e => {
  if (!origin) return;
  const dx = e.changedTouches[0].clientX-origin.clientX;
  if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-origin.clientY)) manual(dx<0?1:-1);
  origin = null;
},{passive:true});

const viewer = $('#photo-view');
let currentAlbum = 0, currentPhoto = 0;
function viewPhoto(index) {
  const {name,frames} = albums[currentAlbum];
  currentPhoto = (index+frames.length)%frames.length;
  const [id,label] = frames[currentPhoto];
  const img = viewer.querySelector('img');
  img.src = 'assets/'+id+'.webp';
  img.alt = name+' · '+label;
  viewer.querySelector('p').textContent = img.alt+' · '+(currentPhoto+1)+' / '+frames.length;
  if (!viewer.open) viewer.showModal();
}
viewer.querySelector('.photo-close').onclick = () => viewer.close();
const arrows = viewer.querySelectorAll('div button');
arrows[0].onclick = () => viewPhoto(currentPhoto-1);
arrows[1].onclick = () => viewPhoto(currentPhoto+1);
viewer.onkeydown = e => {
  if (e.key === 'ArrowLeft') viewPhoto(currentPhoto-1);
  if (e.key === 'ArrowRight') viewPhoto(currentPhoto+1);
};
function selectAlbum(index) {
  currentAlbum = index;
  const {place} = albums[index];
  const rate = document.querySelector(`[data-place="${place}"] .price`);
  $('.album-rate').replaceChildren(...Array.from(rate.children, node => node.cloneNode(true)));
  const datesButton = $('#album-dates');
  datesButton.textContent = place === 'bath' ? 'Проверить даты для бани' : 'Проверить даты для этого дома';
  datesButton.onclick = () => {
    trackAlbum('gallery_dates', place);
    trip.format = ['tomsk','bath'].includes(place) ? place : 'house';
    if (trip.format === 'house') trip.house = place;
    openBooking(place);
  };
  if (galleryOnScreen) trackAlbum('gallery_view', place);
  document.querySelectorAll('.photo-tabs button').forEach((tab,i) => tab.setAttribute('aria-pressed',String(i===index)));
  const wall = $('.photo-wall');
  const more = $('.more-photos');
  more.hidden = index !== 3;
  wall.replaceChildren();
  albums[index].frames.forEach(([id,label],i) => {
    const button = document.createElement('button');
    const img = new Image();
    img.loading = 'lazy';
    img.src = 'assets/'+id+'.webp';
    img.alt = '';
    const caption = document.createElement('span');
    caption.textContent = label;
    button.hidden = index === 3 && i >= 7;
    button.append(img,caption);
    button.onclick = () => viewPhoto(i);
    wall.append(button);
  });
}
albums.forEach(({name},i) => {
  const button = document.createElement('button');
  button.textContent = name;
  button.onclick = () => selectAlbum(i);
  $('.photo-tabs').append(button);
});
$('.more-photos').onclick = () => {
  const hidden = document.querySelectorAll('.photo-wall button[hidden]');
  hidden.forEach(button => button.hidden = false);
  hidden[0]?.focus({preventScroll:true});
  $('.more-photos').hidden = true;
};
let galleryOnScreen = false;
new IntersectionObserver(([entry]) => {
  galleryOnScreen = entry.isIntersecting;
  if (galleryOnScreen) trackAlbum('gallery_view', albums[currentAlbum].place);
}).observe($('.photo-tabs'));
selectAlbum(0);
const quickContact = document.querySelector('.quick');
new IntersectionObserver(([entry]) => {
  quickContact.hidden = entry.isIntersecting;
}).observe(document.querySelector('.hero'));
const reviewRail = document.querySelector('#guest-reviews');
const reviewArrows = document.querySelectorAll('.review-arrows button');
function updateReviewArrows() {
  reviewArrows[0].disabled = reviewRail.scrollLeft < 2;
  reviewArrows[1].disabled = reviewRail.scrollLeft + reviewRail.clientWidth >= reviewRail.scrollWidth - 2;
}
let reviewFrame;
let reviewTarget;
function reviewStops() {
  const max = reviewRail.scrollWidth - reviewRail.clientWidth;
  const first = reviewRail.firstElementChild.getBoundingClientRect().left;
  return Array.from(reviewRail.children, card =>
    Math.min(max, card.getBoundingClientRect().left - first)
  );
}
function stopReviewMotion() {
  cancelAnimationFrame(reviewFrame);
  reviewTarget = null;
  reviewRail.classList.remove('settling');
}
function slideReviewsTo(target) {
  const start = reviewRail.scrollLeft;
  const distance = target - start;
  const duration = reduced.matches ? 0 : Math.min(420, 180 + Math.abs(distance) * 0.45);
  const started = performance.now();
  cancelAnimationFrame(reviewFrame);
  reviewTarget = target;
  reviewRail.classList.add('settling');
  function move(now) {
    const progress = duration ? Math.min(1, Math.max(0, now - started) / duration) : 1;
    reviewRail.scrollLeft = start + distance * (1 - (1 - progress) ** 3);
    if (progress < 1) reviewFrame = requestAnimationFrame(move);
    else stopReviewMotion();
  }
  reviewFrame = requestAnimationFrame(move);
}
reviewArrows.forEach((button,index) => {
  button.onclick = () => {
    const current = reviewTarget ?? reviewRail.scrollLeft;
    const stops = reviewStops();
    const next = index ? stops.find(x => x > current + 1) : stops.reverse().find(x => x < current - 1);
    if (next != null) slideReviewsTo(next);
  };
});
reviewRail.addEventListener('wheel', stopReviewMotion, {passive:true});
reviewRail.addEventListener('keydown', stopReviewMotion);
reviewRail.addEventListener('scroll',updateReviewArrows,{passive:true});
new ResizeObserver(updateReviewArrows).observe(reviewRail);
reviewRail.querySelectorAll('blockquote').forEach(quote => {
  quote.classList.add('folded');
  const more = document.createElement('button');
  more.className = 'review-expand';
  more.textContent = 'Читать полностью';
  more.setAttribute('aria-expanded','false');
  quote.after(more);
  new ResizeObserver(() => {
    if (quote.classList.contains('folded')) more.hidden = quote.scrollHeight <= quote.clientHeight + 1;
  }).observe(quote);
  more.onclick = () => {
    const folded = quote.classList.toggle('folded');
    more.textContent = folded ? 'Читать полностью' : 'Свернуть';
    more.setAttribute('aria-expanded',String(!folded));
  };
});
let reviewDrag;
reviewRail.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') return stopReviewMotion();
  if (e.button !== 0 || e.target.closest('a,button')) return;
  reviewRail.classList.add('dragging');
  stopReviewMotion();
  reviewDrag = {id:e.pointerId,x:e.clientX,offset:reviewRail.scrollLeft,lastX:e.clientX,time:e.timeStamp,speed:0};
  reviewRail.setPointerCapture(e.pointerId);
});
reviewRail.addEventListener('pointermove', e => {
  if (reviewDrag?.id !== e.pointerId) return;
  const elapsed = e.timeStamp - reviewDrag.time;
  if (elapsed >= 12) {
    reviewDrag.speed = (reviewDrag.lastX - e.clientX) / elapsed;
    reviewDrag.lastX = e.clientX;
    reviewDrag.time = e.timeStamp;
  }
  reviewRail.scrollLeft = reviewDrag.offset + reviewDrag.x - e.clientX;
});
reviewRail.addEventListener('lostpointercapture', e => {
  if (reviewDrag?.id !== e.pointerId) return;
  const speed = e.timeStamp - reviewDrag.time < 80 ? reviewDrag.speed : 0;
  const projected = reviewRail.scrollLeft + Math.max(-180, Math.min(180, speed * 110));
  const nearest = reviewStops().reduce((a,b) => Math.abs(b - projected) < Math.abs(a - projected) ? b : a);
  slideReviewsTo(nearest);
  reviewDrag = null;
  reviewRail.classList.remove('dragging');
});

function initScrollReveal() {
  if (reduced.matches || !('IntersectionObserver' in window)) return;

  const blocks = document.querySelectorAll(`
    .ribbon-divider,
    .photo-section > *, .films > *, #quiz > *,
    .trip-image, .trip-path > h2, .trip-path li, .trip-cta,
    .stay-benefits h2, .stay-benefits dl > div,
    .places > .section-head, .gallery-grid > article, .price-note,
    .contact-section > *, .reviews > *, .faq > *, .end > *,
    .site-footer > *
  `);
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting || entry.boundingClientRect.bottom <= 0) {
        reveal(entry.target);
      }
    }
  });

  function reveal(block) {
    block.classList.remove('scroll-reveal-pending');
    observer.unobserve(block);
  }

  const viewportBottom = document.documentElement.clientHeight;
  for (const block of blocks) {
    if (block.getBoundingClientRect().top < viewportBottom) continue;
    block.classList.add('scroll-reveal', 'scroll-reveal-pending');
    observer.observe(block);
  }

  document.addEventListener('focusin', event => {
    const block = event.target.closest('.scroll-reveal-pending');
    if (block) reveal(block);
  });
}

initScrollReveal();
