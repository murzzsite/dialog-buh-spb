const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/NYGT7YK7X4';

// Add the label of the published link, never raw visitor parameters.
function withChecklistSource(lead) {
  if (typeof URLSearchParams !== 'function') return lead;
  const params = new URLSearchParams(location.search);
  const one = key => params.getAll(key).length === 1 ? params.get(key) : '';
  if (one('utm_campaign') !== 'start27') return lead;
  const labels = new Map([
    ["max_1/channel", "MAX · Счёт и отчёт"],
    ["max_2/channel", "MAX · Клуб директоров: бизнес, маркетинг и менеджмент"],
    ["max_3/channel", "MAX · Малое дело"],
    ["max_4/channel", "MAX · «Фонтанка.ру»"],
    ["qr/offline", "QR-код"],
    ["vk/post", "ВКонтакте"],
    ["partner/referral", "Партнёр"],
    ["maps/profile", "Карты"],
    ["message/reply", "Личное сообщение"],
    ["checklist/referral", "Памятка без метки площадки"]
  ]);
  const channel = labels.get(one('utm_source') + '/' + one('utm_medium'));
  return channel ? { ...lead, 'Метка источника': channel } : lead;
}

(() => {
  const $ = s => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = n => n.toLocaleString('ru-RU') + ' ₽';

  // Значения по умолчанию: условный пример из гайда
  const rows = [
    ['Оклад бухгалтера', 60000, '#182036'],
    ['Страховые взносы', 15000, '#c8261f'],
    ['Рабочее место, техника, связь', 5000, '#2743a6'],
    ['1С, отчётность, подпись, ЭДО', 3000, '#0f8b8d'],
    ['Замена на отпуск и больничные', 5000, '#d9822b'],
    ['Обучение и справочные системы', 2000, '#7a5ea8'],
    ['Ваше время на найм и контроль', null, '#c3c9d6']
  ];

  $('#lines').innerHTML = rows.map(([t, v, c]) => `<li style="--c:${c}"><span>${t}</span><b>${v === null ? '? часов' : money(v)}</b></li>`).join('');
  $('#tower').innerHTML = rows.map(r => `<div class="slab" style="--c:${r[2]}"><i></i><i></i><i></i></div>`).join('');
  $('#fields').innerHTML = rows.map(([t, v], i) => v === null ? '' : `<label>${t}<input type="text" inputmode="numeric" data-i="${i}" value="${v.toLocaleString('ru-RU')}"></label>`).join('');

  const lines = [...document.querySelectorAll('#lines li')];
  const slabs = [...document.querySelectorAll('.slab')];
  let shown = 0, price = 6000, from = '';

  function paint() {
    let y = 0;
    const total = rows.reduce((s, r) => s + (r[1] || 0), 0) || 1;
    rows.forEach((r, i) => {
      // высота стопки постоянна по масштабу, доли по суммам
      const h = r[1] === null ? 8 : Math.max(3, r[1] / total * 80);
      slabs[i].style.setProperty('--h', h);
      slabs[i].style.setProperty('--y', y);
      y += h + 1;
      slabs[i].classList.toggle('on', i < shown);
      lines[i].classList.toggle('on', i < shown);
      if (r[1] !== null) lines[i].querySelector('b').textContent = money(r[1]);
    });
    const part = rows.slice(0, shown).reduce((s, r) => s + (r[1] || 0), 0);
    $('#sceneSum').textContent = money(part);
    const own = rows.reduce((s, r) => s + (r[1] || 0), 0);
    $('#own').textContent = money(own);
    $('#ours').textContent = from + money(price);
    $('#diff').textContent = own > price
      ? `Разница ${from ? 'до ' : ''}${money(own - price)} в месяц, и это без вашего времени.`
      : 'По деньгам вариант с сотрудником не дороже. Проверьте, все ли строки учтены.';
  }

  const scene = $('.scene');
  function onScroll() {
    const r = scene.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    const n = reduce ? rows.length : r.top > innerHeight * .4 ? 0 : Math.min(rows.length, 1 + Math.floor(p / .82 * (rows.length - 1)));
    if (n !== shown) { shown = n; paint(); }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  $('#fields').addEventListener('input', e => {
    const v = Math.min(9999999, +e.target.value.replace(/\D/g, '') || 0);
    rows[e.target.dataset.i][1] = v;
    e.target.value = v ? v.toLocaleString('ru-RU') : '';
    paint();
  });
  document.querySelectorAll('[data-price]').forEach(b => b.addEventListener('click', () => {
    price = +b.dataset.price; from = b.dataset.from; paint();
  }));
  paint(); onScroll();

  const seats = [...document.querySelectorAll('#seats button')];
  seats.forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const away = seats.filter(s => s.getAttribute('aria-pressed') === 'true').length;
    $('#state').textContent = [
      'Учёт идёт. Нажмите на любого, чтобы отправить в отпуск.',
      'Один в отпуске. Учёт и отчётность ведут двое других.',
      'Двое отсутствуют. Остаётся человек, который знает ваш учёт.',
      'Так выглядит учёт без замены: именно этот риск есть у одного бухгалтера в офисе.'
    ][away];
  }));

  const form = $('#lead'), status = $('#status');
  // No form values in links or storage. The visitor edits and copies the message locally.
  const direct = form.querySelector('#direct31');
  const intro = direct.querySelector('span');
  const introText = intro.textContent;
  const firstContact = direct.querySelector('a');
  const startUrl = firstContact.getAttribute('href');
  const deliveryNote = document.getElementById('status');
  function clearDraft() {
    const draft = direct.querySelector('.contact-draft');
    if (!draft) return;
    draft.remove();
    firstContact.setAttribute('href', startUrl);
    intro.textContent = introText;
    deliveryNote.textContent = '';
  }
  form.addEventListener('input', e => {
    if (!direct.contains(e.target)) clearDraft();
  });
  form.addEventListener('reset', clearDraft);
  function showDraft() {
    const fields = Object.fromEntries(new FormData(form));
    const box = document.createElement('div');
    box.className = 'contact-draft';
    const editor = document.createElement('textarea');
    editor.setAttribute('aria-label', 'Текст для отправки в Telegram');
    editor.autocomplete = 'off';
    editor.rows = 5;
    editor.value = [
      'Здравствуйте! Меня зовут ' + fields.name.trim() + '.',
      'Хочу обсудить бухгалтерское обслуживание.',
      fields.type === 'Пока выбираю' ? 'Пока выбираю форму бизнеса.' : 'Форма бизнеса: ' + fields.type,
      fields.message.trim(),
      'Для связи со мной: ' + fields.phone.trim()
    ].filter(Boolean).join('\n');
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Скопировать текст';
    const result = document.createElement('div');
    result.setAttribute('role','status');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(editor.value);
        result.textContent = 'Скопировано. Откройте Telegram, вставьте текст и отправьте его.';
      } catch {
        editor.focus();
        editor.select();
        result.textContent = 'Текст выделен. Выберите «Копировать» и вставьте его в Telegram.';
      }
    });
    editor.addEventListener('input', () => { result.textContent = ''; });
    box.append(editor, copy, result);
    firstContact.setAttribute('href', startUrl.split('?')[0]);
    intro.textContent = 'Скопируйте вопрос для бухгалтера и отправьте его в Telegram.';
    intro.after(box);
    deliveryNote.textContent = 'Не удалось подтвердить отправку. Можно написать в Telegram или позвонить в офис.';
    if (form.contains(document.activeElement) || document.activeElement === document.body) {
      direct.scrollIntoView({block:'nearest'});
    }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    {
      const fields = e.currentTarget.elements;
      if (fields._gotcha.value || e.currentTarget.querySelector('button[type="submit"]').disabled) return;
      clearDraft();
      const feedback = document.getElementById('status');
      const contactField = fields.phone;
      const value = contactField.value.trim();
      const digits = value.replace(/\D/g, '');
      const phone = /^\+?[\d\s().–—-]+$/.test(value) && digits.length >= 8 && digits.length <= 15
        && (!/^\+7/.test(value) || digits.length === 11);
      const handle = /[\p{L}]/u.test(value) && value.length >= 3 && !/^(?:https?:\/\/)?t\.me\/?$/i.test(value);
      if (!fields.name.value.trim()) {
        feedback.textContent = 'Укажите, как к вам обращаться.';
        fields.name.focus();
        return;
      }
      if (!phone && !handle) {
        feedback.textContent = 'Укажите полный номер телефона или ник в Telegram.';
        contactField.focus();
        return;
      }
    }
    const d = Object.fromEntries(new FormData(form));
    if (d._gotcha) return;
    if (!d.name.trim() || !d.phone.trim()) { status.textContent = 'Впишите имя и телефон или ник.'; return; }
    if (!form.agree.checked) { status.textContent = 'Отметьте согласие на обработку данных.'; return; }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; status.textContent = 'Отправляем…';
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const source = { law: 'рекомендация юриста', bank: 'рекомендация банковского партнёра', hr: 'рекомендация кадрового специалиста' }[new URLSearchParams(location.search).get('from')];
      const message = `${d.type}. ${d.message.trim()}${source ? `\nИсточник: ${source}` : ''}`;
      const res = await fetch(LEAD_ENDPOINT, {
        signal: ctrl.signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(withChecklistSource({ name: d.name.trim(), phone: d.phone.trim(), message }))
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const receipt = await res.json();
      if (receipt.ok !== true) throw new Error('Unconfirmed delivery');
      form.reset(); status.textContent = 'Заявка отправлена. Свяжемся с вами.';
    } catch {
      showDraft();
    } finally {
      clearTimeout(timer);
      btn.disabled = false;
    }
  });
})();
