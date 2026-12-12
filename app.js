const $ = selector => document.querySelector(selector);
const booking = $('#booking');
const formats = {
  tomsk: 'Дом под Томском · до 5 гостей',
  house: 'Дом в Шерегеше',
  both: 'Дом и баня в Шерегеше',
  bath: 'Только баня в Шерегеше'
};
const trip = { format: '', house: '', start: '', end: '', guests: 1 };
let step = 1;
const galleries = [
  { title: 'Баня на дровах', format: 'bath', pictures: [[37,'Купель на открытой террасе'],[32,'Полки в парной'],[0,'Дровяная печь'],[34,'Окно с видом на лес'],[26,'Банные веники'],[21,'Деревянная парная']] },
  { title: 'Дом на 6 гостей', size: '6', pictures: [[71,'Гостиная с высокими окнами'],[66,'Дом зимой'],[73,'Спальное место'],[55,'Вид из окна'],[58,'Горы на закате']] },
  { title: 'Дом на 8 гостей', size: '8', pictures: [[82,'Кухня и обеденная зона'],[89,'Кровать в спальне'],[84,'Кухонный гарнитур'],[92,'Дом снаружи'],[108,'Заснеженные ели']] }
];
galleries.push({title:'Дом под Томском',format:'tomsk',pictures:[["tomsk/2", "Дом среди сосен"], ["tomsk/9", "Гостиная"], ["tomsk/13", "Обеденный стол"], ["tomsk/30", "Зимой у дома"]]});
for (const item of galleries) {
  let index = 0;
  const card = document.querySelector('[data-place="' + (item.size || item.format) + '"]');
  card.insertAdjacentHTML('afterbegin', `<div class="pict"><div class="frames"></div><span class="count"></span><div class="pict-controls"><button class="round" aria-label="Предыдущее фото: ${item.title}">←</button><button class="round" aria-label="Следующее фото: ${item.title}">→</button></div></div>`);
  const frames = card.querySelector('.frames');
  const photos = item.pictures.map(([file, description]) => {
    const photo = new Image();
    photo.loading = 'lazy';
    photo.src = 'assets/' + file + '.webp';
    photo.alt = description + ', ' + item.title;
    frames.append(photo);
    return photo;
  });
  function showPhoto() {
    photos.forEach((photo, position) => {
      photo.classList.toggle('visible', position === index);
      photo.setAttribute('aria-hidden', String(position !== index));
    });
    card.querySelector('.count').textContent = (index + 1) + ' / ' + photos.length;
  }
  function move(direction) {
    index = (index + direction + photos.length) % photos.length;
    showPhoto();
  }
  card.querySelectorAll('.round').forEach((button, direction) => {
    button.onclick = () => move(direction ? 1 : -1);
  });
  let touchStart;
  frames.onpointerdown = event => {
    if (!event.isPrimary) return;
    touchStart = [event.clientX, event.clientY];
    frames.setPointerCapture(event.pointerId);
  };
  frames.onpointercancel = () => { touchStart = null; };
  frames.onpointerup = event => {
    if (!touchStart || !event.isPrimary) return;
    const dx = event.clientX - touchStart[0];
    const dy = event.clientY - touchStart[1];
    touchStart = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  };
  card.querySelector('.text-btn').onclick = () => {
    trip.format = item.format || 'house';
    if (item.size) trip.house = item.size;
    startQuiz();
  };
  showPhoto();
}
function options(data, selected) {
  return data.map(([value, name, photo]) => `<div class="option"><input type="radio" name="answer" id="q-${value}" value="${value}" ${value === selected ? 'checked' : ''}><label for="q-${value}"><img src="assets/${photo}.webp" alt=""><strong>${name}</strong></label></div>`).join('');
}
function drawQuiz() {
  const panel = $('#step');
  const first = step === 1;
  const choices = [
    ['tomsk', formats.tomsk, 'tomsk/2'],
    ['house', formats.house, 82],
    ['both', formats.both, 37],
    ['bath', formats.bath, 32]
  ].filter(([value]) => value === 'bath' || trip.guests <= (value === 'tomsk' ? 5 : 8));
  const sizeChoices = ['6', '8'].filter(size => Number(size) >= trip.guests);
  const houseField = `<fieldset class="quiz-house"><legend>В каком доме?</legend>${sizeChoices.map(size =>
    `<label><input type="radio" name="quiz-house" value="${size}" ${size === trip.house ? 'checked' : ''}> На ${size} гостей</label>`
  ).join('')}</fieldset>`;
  const guestButtons = Array.from({length:9}, (_,i) => {
    const n = i + 1;
    return `<button type="button" class="guest-number" data-size="${n}" aria-pressed="${n === trip.guests}">${n === 9 ? '9+' : n}</button>`;
  }).join('');
  const guestField = `<div class="guest-choice"><img src="assets/82.webp" alt="Общий стол в гостевом доме"><div class="guest-buttons" role="group" aria-label="Число гостей">${guestButtons}</div></div>`;
  const formatField = `<div class="options">${options(choices, trip.format)}</div>${sizeChoices.length ? houseField : '<p class="note">Вместимость бани в Шерегеше уточнит администратор</p>'}`;
  $('.progress span').style.width = first ? '50%' : '100%';
  panel.innerHTML = `<span class="meta">Вопрос ${step} из 2</span><h3>${first ? 'Сколько человек вас будет?' : 'Где хотите отдохнуть?'}</h3>${first ? guestField : formatField}<div class="actions"><button id="back" ${first ? 'disabled' : ''}>Назад</button><button id="next" class="next tagged"><small class="btn-badge">${first ? '2 вопроса' : 'к календарю'}</small>${first ? 'Подобрать отдых' : 'Выбрать даты'}</button></div>`;
  function updateChoice() {
    const field = panel.querySelector('.quiz-house');
    if (field) field.hidden = !trip.format || ['bath','tomsk'].includes(trip.format);
    $('#next').disabled = first ? false : !choices.some(([key]) => key === trip.format);
  }
  panel.oninput = event => {
    const input = event.target;
    if (input.name === 'answer') trip.format = input.value;
    if (input.name === 'quiz-house') trip.house = input.value;
    updateChoice();
  };
  panel.querySelectorAll('.guest-number').forEach(button => {
    button.onclick = () => {
      trip.guests = Number(button.dataset.size);
      panel.querySelectorAll('.guest-number').forEach(item => item.setAttribute('aria-pressed',String(item === button)));
    };
  });
  $('#back').onclick = () => { step = 1; drawQuiz(); };
  $('#next').onclick = () => {
    if (!first) { openBooking(); return; }
    if (trip.guests > 8 && !['bath','tomsk'].includes(trip.format)) trip.format = '';
    if (!trip.house || Number(trip.house) < trip.guests) trip.house = trip.guests <= 6 ? '6' : '8';
    step = 2;
    drawQuiz();
  };
  updateChoice();
}

function startQuiz() {
  trip.guests ||= 1;
  booking.hidden = true;
  $('#step').hidden = false;
  step = 1;
  drawQuiz();
  $('.guest-number[aria-pressed=true]').focus({preventScroll:true});
  $('#quiz').scrollIntoView({behavior:'smooth'});
}
function today() {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Novokuznetsk'}).format(new Date());
}
function followingDay(day) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0,10);
}
function trackAlbum(event, place) {
  (window.dataLayer ||= []).push({event, place});
}
function openBooking(selectedPlace) {
  trip.format ||= 'both';
  trip.house ||= trip.guests > 6 ? '8' : '6';
  if (trip.format === 'tomsk' && trip.guests > 5) {
    trip.guests = 0;
  } else if (selectedPlace === '6' || selectedPlace === '8') {
    if (trip.guests > Number(selectedPlace)) trip.guests = 0;
  } else {
    if (trip.guests > 8 && trip.format !== 'tomsk') trip.format = 'bath';
    if (trip.guests > Number(trip.house) && trip.guests <= 8) trip.house = '8';
  }
  renderBooking();
  $('#step').hidden = true;
  booking.hidden = false;
  $('.progress span').style.width = '100%';
  booking.focus({preventScroll:true});
  booking.scrollIntoView({block:'center', behavior:'smooth'});
}
function renderBooking() {
  const bath = trip.format === 'bath';

  const tomsk = trip.format === 'tomsk';
  const available = galleries.filter(item => item.format === 'bath' || trip.guests <= (item.format === 'tomsk' ? 5 : Number(item.size)));
  const objectOptions = available.map(item => {
    const value = item.size || item.format;
    const selected = value === (['tomsk','bath'].includes(trip.format) ? trip.format : trip.house);
    const title = item.size ? 'Шерегеш · ' + item.title : item.title;
    return `<label><input type="radio" name="booking-object" value="${value}" ${selected ? 'checked' : ''}> ${title}</label>`;
  }).join('');
  $('#book-content').innerHTML = `<fieldset class="quiz-house booking-objects"><legend>Куда хотите поехать?</legend>${objectOptions}</fieldset><div class="trip-summary"><strong>${formats[trip.format]}</strong><label>Число гостей <select name="guests" form="booking-form" required><option value="" disabled ${trip.guests ? '' : 'selected'}>Укажите число</option>${Array.from({length: bath ? 9 : tomsk ? 5 : Number(trip.house)}, (_,i) => `<option value="${i+1}" ${trip.guests === i+1 ? 'selected' : ''}>${i===8?'9+':i+1}</option>`).join('')}</select></label><button id="change-trip" class="text-btn">Изменить выбор</button></div><form class="fields" id="booking-form">
  <label>${bath?'День посещения':'Заезд'}<input name="start" type="date" min="${today()}" value="${trip.start}" required></label>
  ${bath?'':`<label>Выезд<input name="end" type="date" min="${followingDay(trip.start || today())}" value="${trip.end}" required></label>`}
  <div class="month-picker"></div><p class="note">В WhatsApp администратор уточнит доступность на ваши даты и итоговую стоимость</p><button class="dark">Проверить текст запроса</button></form>`;
  document.querySelector('[name=guests]').onchange = event => {
    trip.guests = Number(event.target.value);
    renderBooking();
    document.querySelector('[name=guests]').focus({preventScroll:true});
  };
  $('.booking-objects').onchange = event => {
    const value = event.target.value;
    if (['tomsk','bath'].includes(value)) trip.format = value;
    else {
      trip.house = value;
      if (trip.format !== 'both') trip.format = 'house';
    }
    renderBooking();
    document.querySelector('.booking-objects input:checked').focus({preventScroll:true});
  };
  $('#change-trip').onclick = startQuiz;
  const form = $('#book-content form');
  const syncCalendar = mountCalendar(form);
  form.oninput = e => {
    const field = e.target;
    trip[field.name] = field.value;
    if (field.name === 'format' || field.name === 'house') { renderBooking(); return; }
    if (field.name === 'start' && !bath) {
      form.elements.end.min = followingDay(field.value || today());
      if (trip.end <= field.value) { trip.end = ''; form.elements.end.value = ''; }
    }
    syncCalendar(field);
  };
  form.onsubmit = e => {
    e.preventDefault();
    const date = value => value.split('-').reverse().join('.');
    const stay = bath ? 'баню в Шерегеше на ' + date(trip.start) : (tomsk ? 'дом под Томском' : 'дом в Шерегеше на ' + trip.house + ' гостей') + ' с ' + date(trip.start) + ' по ' + date(trip.end);
    const extra = trip.format === 'both' ? ' Хотим также баню с купанием.' : '';
    const nights = (Date.parse(trip.end) - Date.parse(trip.start)) / 86400000;
    const discount = !bath && nights >= (tomsk ? 2 : 5) ? ' Просим учесть скидку 10% на проживание.' : '';
    const msg = `Здравствуйте! Хотим забронировать ${stay}. Нас будет ${trip.guests > 8 ? '9 или больше' : trip.guests}.${extra}${discount} Подскажите, свободны ли даты, какая полная стоимость и нужен ли залог?`;
    $('#book-content').innerHTML = '<p>Проверьте запрос и отправьте его администратору</p><textarea class="summary" aria-label="Текст запроса" readonly></textarea><div class="actions"><button id="edit">Изменить</button><a class="dark" id="send" target="_blank" rel="noopener">Запросить цену в WhatsApp</a></div><button id="copy" class="text-btn">Скопировать текст</button><p class="note" role="status"></p>';
    $('.summary').value = msg;
    $('#send').href = 'https://wa.me/' + (bath ? '79039557213' : tomsk ? '79521791491' : '79069472950') + '?text=' + encodeURIComponent(msg);
    $('#send').onclick = () => trackAlbum('booking_whatsapp', bath || tomsk ? trip.format : trip.house);
    $('#edit').onclick = renderBooking;
    $('#copy').onclick = async () => {
      try { await navigator.clipboard.writeText(msg); $('#book-content [role=status]').textContent = 'Текст скопирован'; }
      catch { $('.summary').select(); $('#book-content [role=status]').textContent = 'Текст выделен для копирования'; }
    };
  };
}
document.querySelectorAll('[data-book]').forEach(button => button.onclick = () => openBooking());
document.querySelectorAll('a[href^="#"]').forEach(link => link.onclick = event => {
  event.preventDefault();
  $(link.getAttribute('href')).scrollIntoView({behavior:'smooth'});
});
drawQuiz();

const menu = $('#menu');
menu.onclick = () => menu.setAttribute('aria-expanded', String($('#sections').classList.toggle('open')));
function closeMenu() {
  $('#sections').classList.remove('open');
  menu.setAttribute('aria-expanded','false');
}
document.addEventListener('click', event => {
  if (!event.target.closest('header') || event.target.closest('header a, header [data-book]')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
function mountCalendar(form) {
  const box = form.querySelector('.month-picker');
  const start = form.elements.start;
  const end = form.elements.end;
  let target = end && start.value && !end.value ? end : start;
  function monthOf(value) { return new Date((value || today()).slice(0,7) + '-01T12:00:00Z'); }
  let month = monthOf(target.value || target.min);
  const title = new Intl.DateTimeFormat('ru', {month:'long',year:'numeric',timeZone:'UTC'});
  const full = new Intl.DateTimeFormat('ru', {dateStyle:'long',timeZone:'UTC'});
  function draw() {
    const year = month.getUTCFullYear(), m = month.getUTCMonth();
    const length = new Date(Date.UTC(year,m+1,0)).getUTCDate();
    const grid = [];
    for (let i=0;i<(month.getUTCDay()+6)%7;i++) grid.push('<span></span>');
    for (let i=1;i<=length;i++) {
      const dt = new Date(Date.UTC(year,m,i,12));
      const iso = dt.toISOString().slice(0,10);
      const chosen = iso === start.value || iso === end?.value;
      const middle = end && iso > start.value && iso < end.value;
      grid.push(`<button type="button" data-day="${iso}" aria-label="${full.format(dt)}" aria-pressed="${chosen}" class="${middle ? 'range' : ''}" ${iso < target.min ? 'disabled' : ''}>${i}</button>`);
    }
    const label = end ? (target === end ? 'Дата выезда' : 'Дата заезда') : 'День посещения';
    box.innerHTML = `<div class="month-nav"><button type="button" data-month="-1" aria-label="Предыдущий месяц" ${month <= monthOf(target.min) ? 'disabled' : ''}>‹</button><div aria-live="polite"><small>${label}</small><strong>${title.format(month)}</strong></div><button type="button" data-month="1" aria-label="Следующий месяц">›</button></div><div class="month-grid">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>'<small>'+d+'</small>').join('')}${grid.join('')}</div>`;
  }
  box.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.month) {
      month.setUTCMonth(month.getUTCMonth()+Number(button.dataset.month));
      draw();
      box.querySelector('[data-month="'+button.dataset.month+'"]:not(:disabled)')?.focus({preventScroll:true});
      return;
    }
    const day = button.dataset.day;
    const field = target;
    field.value = day;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    target = end && field === start ? end : start;
    month = monthOf(target.min > day ? target.min : day);
    draw();
    (box.querySelector('[data-day="'+day+'"]:not(:disabled)') || box.querySelector('[data-day]:not(:disabled)'))?.focus({preventScroll:true});
  };
  function sync(field) {
    target = field;
    month = monthOf(field.value || field.min);
    draw();
  }
  for (const field of [start,end].filter(Boolean)) field.onfocus = () => sync(field);
  draw();
  return sync;
}
