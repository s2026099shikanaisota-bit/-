// ToDoの追加・完了・削除
// 保存先は、このブラウザ内のlocalStorageです。

const STORAGE_KEY = 'class-todo-items-v1';
const STUDY_STORAGE_KEY = 'study-plan-items-v1';
const SCHEDULE_STORAGE_KEY = 'daily-schedule-items-v1';

// =========================
// HTML要素の取得
// =========================

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

const calendarMonth = document.getElementById('calendar-month');
const calendarDays = document.getElementById('calendar-days');

const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');
const todayButton = document.getElementById('today-button');

const selectedDateText = document.getElementById('selected-date-text');

// 勉強計画
const studyForm = document.getElementById('study-form');
const studySubject = document.getElementById('study-subject');
const studyContent = document.getElementById('study-content');
const studyList = document.getElementById('study-list');
const studyEmpty = document.getElementById('study-empty');
const planCount = document.getElementById('plan-count');

// スケジュール
const scheduleForm = document.getElementById('schedule-form');
const scheduleType = document.getElementById('schedule-type');
const scheduleTitle = document.getElementById('schedule-title');
const scheduleStart = document.getElementById('schedule-start');
const scheduleEnd = document.getElementById('schedule-end');
const scheduleList = document.getElementById('schedule-list');
const scheduleEmpty = document.getElementById('schedule-empty');
const scheduleCount = document.getElementById('schedule-count');

// =========================
// 日付の設定
// =========================

const today = new Date();

let displayedYear = today.getFullYear();
let displayedMonth = today.getMonth();

let selectedDate = formatDate(today);

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatJapaneseDate(dateString) {
  const date = parseDate(dateString);
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];

  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekdays[date.getDay()]}）`;
}

// =========================
// データの読み込み
// =========================

function loadData(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

// 既存のToDo
let todos = loadData(STORAGE_KEY);

// 勉強計画
let studyPlans = loadData(STUDY_STORAGE_KEY);

// 日々のスケジュール
let schedules = loadData(SCHEDULE_STORAGE_KEY);

// IDの作成
function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }

  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// =========================
// 保存処理
// =========================

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  renderTodos();
}

function saveStudyPlans() {
  localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(studyPlans));
  renderCalendar();
  renderStudyPlans();
}

function saveSchedules() {
  localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedules));
  renderCalendar();
  renderSchedules();
}

// =========================
// カレンダーの表示
// =========================

function renderCalendar() {
  calendarMonth.textContent =
    `${displayedYear}年 ${displayedMonth + 1}月`;

  calendarDays.replaceChildren();

  const firstDay = new Date(displayedYear, displayedMonth, 1);
  const startDay = firstDay.getDay();

  // 6週間分の日付を表示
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
    button.dataset.date = dateString;

    const number = document.createElement('span');
    number.textContent = date.getDate();

    button.append(number);

    // 今月以外の日付
    if (date.getMonth() !== displayedMonth) {
      button.classList.add('other-month');
    }

    // 今日
    if (dateString === formatDate(today)) {
      button.classList.add('today');
    }

    // 選択中の日付
    if (dateString === selectedDate) {
      button.classList.add('selected');
    }

    // 勉強計画またはスケジュールがある日
    const hasStudy = studyPlans.some(
      plan => plan.date === dateString
    );

    const hasSchedule = schedules.some(
      schedule => schedule.date === dateString
    );

    if (hasStudy || hasSchedule) {
      const dot = document.createElement('span');
      dot.className = 'day-dot';
      button.append(dot);
    }

    calendarDays.append(button);
  }
}

// =========================
// 日付の選択
// =========================

calendarDays.addEventListener('click', (event) => {
  const button = event.target.closest('.calendar-day');

  if (!button) return;

  selectedDate = button.dataset.date;

  const date = parseDate(selectedDate);

  displayedYear = date.getFullYear();
  displayedMonth = date.getMonth();

  renderCalendar();
  renderSelectedDate();
  renderSchedules();
  renderStudyPlans();
});

// 前の月
prevMonthButton.addEventListener('click', () => {
  displayedMonth--;

  if (displayedMonth < 0) {
    displayedMonth = 11;
    displayedYear--;
  }

  renderCalendar();
});

// 次の月
nextMonthButton.addEventListener('click', () => {
  displayedMonth++;

  if (displayedMonth > 11) {
    displayedMonth = 0;
    displayedYear++;
  }

  renderCalendar();
});

// 今日に戻る
todayButton.addEventListener('click', () => {
  selectedDate = formatDate(today);
  displayedYear = today.getFullYear();
  displayedMonth = today.getMonth();

  renderCalendar();
  renderSelectedDate();
  renderSchedules();
  renderStudyPlans();
});

// 選択日付の表示
function renderSelectedDate() {
  selectedDateText.textContent = formatJapaneseDate(selectedDate);
}

// =========================
// スケジュールの追加
// =========================

scheduleForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const type = scheduleType.value;
  const title = scheduleTitle.value.trim();
  const start = scheduleStart.value;
  const end = scheduleEnd.value;

  if (!type || !title || !start || !end) return;

  // 開始時刻と終了時刻の確認
  if (start >= end) {
    alert('終了時刻は開始時刻より後にしてください。');
    return;
  }

  schedules.push({
    id: createId(),
    date: selectedDate,
    type: type,
    title: title,
    start: start,
    end: end
  });

  // 入力欄をリセット
  scheduleTitle.value = '';
  scheduleType.value = '';
  scheduleStart.value = '';
  scheduleEnd.value = '';

  saveSchedules();

  scheduleTitle.focus();
});

// =========================
// スケジュールの表示
// =========================

function renderSchedules() {
  scheduleList.replaceChildren();

  const dailySchedules = schedules
    .filter(schedule => schedule.date === selectedDate)
    .sort((a, b) => a.start.localeCompare(b.start));

  scheduleCount.textContent = `${dailySchedules.length}件`;

  scheduleEmpty.hidden = dailySchedules.length > 0;

  for (const schedule of dailySchedules) {
    const item = document.createElement('li');

    item.className = `schedule-item type-${schedule.type}`;

    // 時刻
    const time = document.createElement('span');
    time.className = 'schedule-time';
    time.textContent = `${schedule.start}〜${schedule.end}`;

    // 種類ごとの色分け用
    const color = document.createElement('span');
    color.className = 'schedule-color';

    // 予定の情報
    const info = document.createElement('div');
    info.className = 'schedule-info';

    const type = document.createElement('span');
    type.className = 'schedule-type';
    type.textContent = schedule.type;

    const title = document.createElement('span');
    title.className = 'schedule-title';
    title.textContent = schedule.title;

    info.append(type, title);

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-schedule-button';
    deleteButton.textContent = '削除';
    deleteButton.dataset.id = schedule.id;

    deleteButton.setAttribute(
      'aria-label',
      schedule.title + 'を削除'
    );

    item.append(time, color, info, deleteButton);

    scheduleList.append(item);
  }
}

// =========================
// スケジュールの削除
// =========================

scheduleList.addEventListener('click', (event) => {
  const button = event.target.closest('.delete-schedule-button');

  if (!button) return;

  schedules = schedules.filter(
    schedule => schedule.id !== button.dataset.id
  );

  saveSchedules();
});

// =========================
// 勉強計画の追加
// =========================

studyForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const subject = studySubject.value;
  const content = studyContent.value.trim();

  if (!subject || !content) return;

  studyPlans.push({
    id: createId(),
    date: selectedDate,
    subject: subject,
    content: content,
    completed: false
  });

  studyContent.value = '';

  saveStudyPlans();

  studyContent.focus();
});

// =========================
// 勉強計画の表示
// =========================

function renderStudyPlans() {
  studyList.replaceChildren();

  const plans = studyPlans.filter(
    plan => plan.date === selectedDate
  );

  planCount.textContent = `${plans.length}件`;

  studyEmpty.hidden = plans.length > 0;

  for (const plan of plans) {
    const item = document.createElement('li');

    item.className =
      'study-item' + (plan.completed ? ' completed' : '');

    // 完了チェック
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.className = 'study-check';
    check.checked = Boolean(plan.completed);
    check.dataset.id = plan.id;

    check.setAttribute(
      'aria-label',
      plan.content + 'を完了にする'
    );

    // 教科と勉強内容
    const info = document.createElement('div');
    info.className = 'study-info';

    const subject = document.createElement('span');
    subject.className = 'study-subject';
    subject.textContent = plan.subject;

    const content = document.createElement('span');
    content.className = 'study-content';
    content.textContent = plan.content;

    info.append(subject, content);

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-study-button';
    deleteButton.textContent = '削除';
    deleteButton.dataset.id = plan.id;

    deleteButton.setAttribute(
      'aria-label',
      plan.content + 'を削除'
    );

    item.append(check, info, deleteButton);

    studyList.append(item);
  }
}

// =========================
// 勉強計画の完了・削除
// =========================

studyList.addEventListener('change', (event) => {
  if (!event.target.matches('.study-check')) return;

  const plan = studyPlans.find(
    item => item.id === event.target.dataset.id
  );

  if (!plan) return;

  plan.completed = event.target.checked;

  saveStudyPlans();
});

studyList.addEventListener('click', (event) => {
  const button = event.target.closest('.delete-study-button');

  if (!button) return;

  studyPlans = studyPlans.filter(
    plan => plan.id !== button.dataset.id
  );

  saveStudyPlans();
});

// =========================
// ToDoの追加
// =========================

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  todos.push({
    id: createId(),
    text: text,
    completed: false
  });

  input.value = '';

  saveTodos();

  input.focus();
});

// =========================
// ToDoの表示
// =========================

function renderTodos() {
  list.replaceChildren();

  for (const todo of todos) {
    const item = document.createElement('li');

    item.className =
      'todo-item' + (todo.completed ? ' completed' : '');

    // チェックボックス
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);

    check.setAttribute(
      'aria-label',
      todo.text + 'を完了にする'
    );

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveTodos();
    });

    // ToDoの内容
    const text = document.createElement('span');

    text.className = 'todo-text';
    text.textContent = todo.text;

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      todo.text + 'を削除'
    );

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveTodos();
    });

    item.append(check, text, deleteButton);

    list.append(item);
  }

  emptyMessage.hidden = todos.length > 0;
}

// =========================
// 初期表示
// =========================

renderCalendar();
renderSelectedDate();
renderSchedules();
renderStudyPlans();
renderTodos();