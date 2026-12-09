const albums = [
  {name:'Дом на 6 гостей', frames:[[66,'Зимой у дома'],[71,'Гостиная'],[73,'Спальня'],[45,'Общая комната'],[75,'Вид из окна'],[56,'Дом вечером'],[40,'Дом в лесу']]},
  {name:'Дом на 8 гостей', frames:[[92,'Фасад'],[82,'Кухня и общий стол'],[89,'Спальня'],[83,'Гостиная'],[84,'Кухня'],[109,'Летом у дома']]},
  {name:'Баня на дровах', frames:[['bath-rest-area','Предбанник'],[32,'Полки в парной'],[37,'Чан на террасе'],[0,'Дровяная печь'],[23,'Вид из парной'],[26,'Веники']]}
];
const sequence = albums.flatMap(album => album.frames.slice(0,3).map(([id,label]) => ({src:'assets/'+(album===albums[2]?'':'hero-')+id+'.webp', caption:album.name+' · '+label})));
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
  document.querySelectorAll('.photo-tabs button').forEach((tab,i) => tab.setAttribute('aria-pressed',String(i===index)));
  const wall = $('.photo-wall');
  wall.replaceChildren();
  albums[index].frames.forEach(([id,label],i) => {
    const button = document.createElement('button');
    const img = new Image();
    img.loading = 'lazy';
    img.src = 'assets/'+id+'.webp';
    img.alt = '';
    const caption = document.createElement('span');
    caption.textContent = label;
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
reviewArrows.forEach((button,index) => {
  button.onclick = () => {
    const distance = reviewRail.children[1].offsetLeft - reviewRail.children[0].offsetLeft;
    reviewRail.scrollBy({left:(index ? 1 : -1)*distance,behavior:reduced.matches ? 'instant' : 'smooth'});
  };
});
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
  if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a,button')) return;
  reviewDrag = {id:e.pointerId,x:e.clientX,offset:reviewRail.scrollLeft};
  reviewRail.setPointerCapture(e.pointerId);
  reviewRail.classList.add('dragging');
});
reviewRail.addEventListener('pointermove', e => {
  if (reviewDrag?.id === e.pointerId) reviewRail.scrollLeft = reviewDrag.offset + reviewDrag.x - e.clientX;
});
reviewRail.addEventListener('lostpointercapture', () => {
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
