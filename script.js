// ToDoの追加・完了・削除
// 保存先は、このブラウザ内のlocalStorageです。
const STORAGE_KEY = 'class-todo-items-v1';
const STUDY_STORAGE_KEY = 'study-plan-items-v1';
const SCHEDULE_STORAGE_KEY = 'daily-schedule-items-v1';
const ENTRY_STORAGE_KEY = 'calendar-entry-items-v1';

// ========================================
// データ読み込み・保存
// ========================================

function loadData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

let todos = loadData(STORAGE_KEY);
let studyPlans = loadData(STUDY_STORAGE_KEY);
let schedules = loadData(SCHEDULE_STORAGE_KEY);
let calendarEntries = loadData(ENTRY_STORAGE_KEY);

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(studyPlans));
  localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedules));
  localStorage.setItem(ENTRY_STORAGE_KEY, JSON.stringify(calendarEntries));
}

function createId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ========================================
// 日付関連
// ========================================

const today = new Date();

let displayedYear = today.getFullYear();
let displayedMonth = today.getMonth();
let selectedDate = formatDate(today);

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDate(value) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatJapaneseDate(value) {
  const date = parseDate(value);
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];

  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekdays[date.getDay()]}）`;
}

function getDaysUntilDeadline(deadline) {
  if (!deadline) return null;

  const now = parseDate(formatDate(new Date()));
  const target = parseDate(deadline);

  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const b = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());

  return Math.round((b - a) / 86400000);
}

function isUrgent(deadline, completed) {
  if (!deadline || completed) return false;
  return getDaysUntilDeadline(deadline) <= 2;
}

function getDeadlineMessage(deadline, completed) {
  if (!deadline) return '';

  if (completed) return '提出完了';

  const days = getDaysUntilDeadline(deadline);

  if (days < 0) return `期限超過（${Math.abs(days)}日）`;
  if (days === 0) return '本日が提出期限！';
  if (days <= 2) return `あと${days}日！`;

  return `あと${days}日`;
}

// ========================================
// HTML要素
// ========================================

const calendarMonth = document.getElementById('calendar-month');
const calendarDays = document.getElementById('calendar-days');

const selectedDateText = document.getElementById('selected-date-text');
const headerDate = document.getElementById('header-date');

const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');
const todayButton = document.getElementById('today-button');
const addEventButton = document.getElementById('add-event-button');

const studyList = document.getElementById('study-list');
const studyEmpty = document.getElementById('study-empty');

const scheduleList = document.getElementById('schedule-list');
const scheduleEmpty = document.getElementById('schedule-empty');

const entryList = document.getElementById('entry-list');
const entryEmpty = document.getElementById('entry-empty');

const dailySummary = document.getElementById('daily-summary');

const modal = document.getElementById('event-modal');
const modalDate = document.getElementById('modal-date');
const closeModalButton = document.getElementById('close-modal');
const cancelModalButton = document.getElementById('cancel-modal');

const eventForm = document.getElementById('event-form');
const eventType = document.getElementById('event-type');
const eventSubject = document.getElementById('event-subject');
const eventTitle = document.getElementById('event-title');
const eventDetail = document.getElementById('event-detail');
const eventStart = document.getElementById('event-start');
const eventEnd = document.getElementById('event-end');
const eventDeadline = document.getElementById('event-deadline');

const subjectArea = document.getElementById('subject-area');
const deadlineArea = document.getElementById('deadline-area');

// ========================================
// カレンダーの予定取得
// ========================================

function getDayEvents(dateString) {
  const study = studyPlans
    .filter(item => item.date === dateString)
    .map(item => ({
      type: 'study',
      title: `${item.subject || '勉強'}：${item.content}`,
      completed: item.completed
    }));

  const schedule = schedules
    .filter(item => item.date === dateString)
    .map(item => ({
      type: 'schedule',
      title: `${item.type}：${item.title}`,
      completed: false
    }));

  const entries = calendarEntries
    .filter(item => item.date === dateString)
    .map(item => ({
      type: 'task',
      title: `課題：${item.title}`,
      completed: item.completed,
      urgent: isUrgent(item.deadline, item.completed)
    }));

  return [...study, ...schedule, ...entries];
}

// ========================================
// カレンダー表示
// ========================================

function renderCalendar() {
  calendarMonth.textContent =
    `${displayedYear}年 ${displayedMonth + 1}月`;

  calendarDays.replaceChildren();

  const firstDay = new Date(displayedYear, displayedMonth, 1);
  const startDay = firstDay.getDay();

  const todayString = formatDate(new Date());

  for (let i = 0; i < 42; i++) {
    const date = new Date(
      displayedYear,
      displayedMonth,
      1 - startDay + i
    );

    const dateString = formatDate(date);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';

    const number = document.createElement('span');
    number.className = 'day-number';
    number.textContent = date.getDate();

    button.append(number);

    if (date.getMonth() !== displayedMonth) {
      button.classList.add('other-month');
    }

    if (dateString === todayString) {
      button.classList.add('today');
    }

    if (dateString === selectedDate) {
      button.classList.add('selected');
    }

    // 予定を文字で表示する
    const events = getDayEvents(dateString);

    if (events.length > 0) {
      const eventList = document.createElement('div');
      eventList.className = 'day-event-list';

      events.slice(0, 3).forEach(event => {
        const eventText = document.createElement('span');
        eventText.className = 'day-event-text';
        eventText.textContent = event.title;
        eventText.title = event.title;

        // 予定の種類ごとに色を変更
        if (event.urgent) {
          eventText.style.backgroundColor = '#fde5e7';
          eventText.style.color = '#d94b5b';
        } else if (event.type === 'study') {
          eventText.style.backgroundColor = '#e4f1fc';
          eventText.style.color = '#397eae';
        } else if (event.type === 'schedule') {
          eventText.style.backgroundColor = '#e3f3eb';
          eventText.style.color = '#39876a';
        } else if (event.type === 'task') {
          eventText.style.backgroundColor = '#fff0df';
          eventText.style.color = '#b8752c';
        }

        if (event.completed) {
          eventText.style.textDecoration = 'line-through';
          eventText.style.opacity = '0.6';
        }

        eventText.style.display = 'block';
        eventText.style.fontSize = '11px';
        eventText.style.padding = '3px 5px';
        eventText.style.marginTop = '4px';
        eventText.style.borderRadius = '4px';
        eventText.style.textAlign = 'left';
        eventText.style.overflow = 'hidden';
        eventText.style.textOverflow = 'ellipsis';
        eventText.style.whiteSpace = 'nowrap';

        eventList.append(eventText);
      });

      button.append(eventList);

      if (events.length > 3) {
        const more = document.createElement('span');
        more.className = 'day-more';
        more.textContent = `ほか${events.length - 3}件`;
        more.style.display = 'block';
        more.style.fontSize = '10px';
        more.style.marginTop = '3px';
        more.style.color = '#888';
        button.append(more);
      }
    }

    button.setAttribute('aria-label', formatJapaneseDate(dateString));
    button.dataset.date = dateString;

    calendarDays.append(button);
  }
}

// ========================================
// 日付選択
// ========================================

function selectDate(dateString) {
  selectedDate = dateString;

  const date = parseDate(dateString);
  displayedYear = date.getFullYear();
  displayedMonth = date.getMonth();

  renderAll();
}

calendarDays.addEventListener('click', event => {
  const button = event.target.closest('.calendar-day');
  if (!button) return;

  selectDate(button.dataset.date);
  openModal();
});

prevMonthButton.addEventListener('click', () => {
  displayedMonth--;

  if (displayedMonth < 0) {
    displayedMonth = 11;
    displayedYear--;
  }

  renderCalendar();
});

nextMonthButton.addEventListener('click', () => {
  displayedMonth++;

  if (displayedMonth > 11) {
    displayedMonth = 0;
    displayedYear++;
  }

  renderCalendar();
});

todayButton.addEventListener('click', () => {
  selectDate(formatDate(new Date()));
});

// ========================================
// 登録画面
// ========================================

function openModal() {
  eventForm.reset();

  subjectArea.classList.add('hidden');
  deadlineArea.classList.add('hidden');

  eventDate = selectedDate;
  modalDate.textContent = formatJapaneseDate(selectedDate);

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');

  eventTitle.focus();
}

function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

addEventButton.addEventListener('click', openModal);
closeModalButton.addEventListener('click', closeModal);
cancelModalButton.addEventListener('click', closeModal);

modal.addEventListener('click', event => {
  if (event.target === modal) closeModal();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeModal();
});

// 種類によって入力欄を変更
eventType.addEventListener('change', () => {
  subjectArea.classList.toggle(
    'hidden',
    eventType.value !== '勉強計画'
  );

  deadlineArea.classList.toggle(
    'hidden',
    eventType.value !== '課題'
  );

  eventDeadline.required = eventType.value === '課題';
});

// ========================================
// 予定登録
// ========================================

eventForm.addEventListener('submit', event => {
  event.preventDefault();

  const type = eventType.value;
  const title = eventTitle.value.trim();
  const detail = eventDetail.value.trim();
  const subject = eventSubject.value;
  const start = eventStart.value;
  const end = eventEnd.value;
  const deadline = eventDeadline.value;

  if (!type || !title) return;

  if (Boolean(start) !== Boolean(end)) {
    alert('開始時刻と終了時刻は両方入力してください。');
    return;
  }

  if (start && end && start >= end) {
    alert('終了時刻は開始時刻より後にしてください。');
    return;
  }

  if (type === '課題' && deadline && deadline < selectedDate) {
    if (!confirm('提出期限が登録日より前です。このまま登録しますか？')) {
      return;
    }
  }

  const id = createId();

  if (type === '勉強計画') {
    studyPlans.push({
      id,
      date: selectedDate,
      subject: subject || 'その他',
      content: title,
      detail,
      start,
      end,
      completed: false
    });

  } else if (type === '課題') {
    calendarEntries.push({
      id,
      date: selectedDate,
      type: '課題',
      subject: '',
      title,
      detail,
      deadline,
      start,
      end,
      completed: false
    });

  } else {
    schedules.push({
      id,
      date: selectedDate,
      type,
      title,
      detail,
      start,
      end
    });
  }

  saveData();
  closeModal();
  renderAll();
});

// ========================================
// 共通表示部品
// ========================================

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function createDeleteButton(callback) {
  const button = createElement('button', 'delete-button', '削除');
  button.type = 'button';

  button.addEventListener('click', callback);

  return button;
}

function createCheckbox(completed, callback) {
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'item-check';
  checkbox.checked = Boolean(completed);

  checkbox.addEventListener('change', () => {
    callback(checkbox.checked);
  });

  return checkbox;
}

function createInfo(tagText, titleText, detailText) {
  const info = createElement('div', 'item-info');

  if (tagText) {
    info.append(createElement('span', 'item-tag', tagText));
  }

  info.append(createElement('span', 'item-title', titleText));

  if (detailText) {
    info.append(createElement('span', 'item-subtitle', detailText));
  }

  return info;
}

function getTimeText(item) {
  if (item.start && item.end) {
    return `${item.start}〜${item.end}`;
  }

  return '';
}

// ========================================
// 勉強計画表示
// ========================================

function renderStudyPlans() {
  studyList.replaceChildren();

  const plans = studyPlans
    .filter(item => item.date === selectedDate)
    .sort((a, b) => (a.start || '').localeCompare(b.start || ''));

  studyEmpty.hidden = plans.length > 0;

  plans.forEach(plan => {
    const item = createElement(
      'li',
      'study-item' + (plan.completed ? ' completed' : '')
    );

    const checkbox = createCheckbox(plan.completed, checked => {
      plan.completed = checked;
      saveData();
      renderAll();
    });

    const info = createInfo(
      plan.subject,
      plan.content,
      plan.detail
    );

    if (plan.completed) {
      info.classList.add('completed');
    }

    item.append(checkbox);

    const timeText = getTimeText(plan);

    if (timeText) {
      item.append(createElement('span', 'item-time', timeText));
    }

    item.append(info);

    item.append(createDeleteButton(() => {
      if (!confirm('この勉強計画を削除しますか？')) return;

      studyPlans = studyPlans.filter(x => x.id !== plan.id);
      saveData();
      renderAll();
    }));

    studyList.append(item);
  });
}

// ========================================
// 学校・部活動・その他表示
// ========================================

function renderSchedules() {
  scheduleList.replaceChildren();

  const items = schedules
    .filter(item => item.date === selectedDate)
    .sort((a, b) => (a.start || '').localeCompare(b.start || ''));

  scheduleEmpty.hidden = items.length > 0;

  items.forEach(schedule => {
    const item = createElement('li', 'schedule-item');

    const info = createInfo(
      schedule.type,
      schedule.title,
      schedule.detail
    );

    const timeText = getTimeText(schedule);

    if (timeText) {
      item.append(createElement('span', 'item-time', timeText));
    }

    item.append(info);

    item.append(createDeleteButton(() => {
      if (!confirm('この予定を削除しますか？')) return;

      schedules = schedules.filter(x => x.id !== schedule.id);
      saveData();
      renderAll();
    }));

    scheduleList.append(item);
  });
}

// ========================================
// 課題・提出物表示
// ========================================

function renderEntries() {
  entryList.replaceChildren();

  const entries = calendarEntries
    .filter(item => item.date === selectedDate)
    .sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''));

  entryEmpty.hidden = entries.length > 0;

  entries.forEach(entry => {
    const item = createElement(
      'li',
      'schedule-item' + (entry.completed ? ' completed' : '')
    );

    const checkbox = createCheckbox(entry.completed, checked => {
      entry.completed = checked;
      saveData();
      renderAll();
    });

    const info = createInfo(
      '課題・提出物',
      entry.title,
      entry.detail
    );

    if (entry.deadline) {
      const message = getDeadlineMessage(
        entry.deadline,
        entry.completed
      );

      const deadlineText =
        `提出期限：${formatJapaneseDate(entry.deadline)}（${message}）`;

      const deadline = createElement(
        'span',
        'item-subtitle',
        deadlineText
      );

      if (isUrgent(entry.deadline, entry.completed)) {
        deadline.classList.add('urgent-text');
      }

      if (entry.completed) {
        deadline.style.color = '#71a98d';
      }

      info.append(deadline);
    }

    if (isUrgent(entry.deadline, entry.completed)) {
      info.querySelector('.item-title').classList.add('urgent-text');
    }

    const timeText = getTimeText(entry);

    item.append(checkbox);

    if (timeText) {
      item.append(createElement('span', 'item-time', timeText));
    }

    item.append(info);

    item.append(createDeleteButton(() => {
      if (!confirm('この課題を削除しますか？')) return;

      calendarEntries = calendarEntries.filter(x => x.id !== entry.id);
      saveData();
      renderAll();
    }));

    entryList.append(item);
  });
}

// ========================================
// 1日の予定の集計
// ========================================

function renderSummary() {
  const studyCount = studyPlans.filter(
    x => x.date === selectedDate
  ).length;

  const scheduleCount = schedules.filter(
    x => x.date === selectedDate
  ).length;

  const entryCount = calendarEntries.filter(
    x => x.date === selectedDate
  ).length;

  const urgentCount = calendarEntries.filter(
    x => x.date === selectedDate &&
    isUrgent(x.deadline, x.completed)
  ).length;

  dailySummary.replaceChildren();

  const values = [
    `📚 勉強 ${studyCount}件`,
    `📅 予定 ${scheduleCount}件`,
    `📝 課題 ${entryCount}件`
  ];

  values.forEach(value => {
    dailySummary.append(createElement('span', 'summary-chip', value));
  });

  if (urgentCount > 0) {
    const chip = createElement(
      'span',
      'summary-chip urgent-text',
      `⚠ 期限間近 ${urgentCount}件`
    );

    dailySummary.append(chip);
  }
}

// ========================================
// ToDoリスト
// ========================================

const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

todoForm.addEventListener('submit', event => {
  event.preventDefault();

  const text = todoInput.value.trim();

  if (!text) return;

  todos.push({
    id: createId(),
    text,
    completed: false
  });

  todoInput.value = '';

  saveData();
  renderTodos();
});

function renderTodos() {
  todoList.replaceChildren();

  todos.forEach(todo => {
    const item = createElement(
      'li',
      'todo-item' + (todo.completed ? ' completed' : '')
    );

    const checkbox = createCheckbox(todo.completed, checked => {
      todo.completed = checked;
      saveData();
      renderTodos();
    });

    const info = createInfo('', todo.text, '');

    item.append(checkbox, info);

    item.append(createDeleteButton(() => {
      if (!confirm('このToDoを削除しますか？')) return;

      todos = todos.filter(x => x.id !== todo.id);
      saveData();
      renderTodos();
    }));

    todoList.append(item);
  });

  emptyMessage.hidden = todos.length > 0;
}

// ========================================
// 全体更新
// ========================================

function renderAll() {
  renderCalendar();

  selectedDateText.textContent =
    formatJapaneseDate(selectedDate);

  renderStudyPlans();
  renderSchedules();
  renderEntries();
  renderSummary();
  renderTodos();
}

// 最初の表示
renderAll();
