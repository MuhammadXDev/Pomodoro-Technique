// Timer State
let timerInstance = null;
let timeLeft = 25 * 60; // Default 25 mins
let currentMode = 'pomodoro';
let isRunning = false;
let totalTime = 25 * 60;

// Settings
let settings = {
    pomodoro: 25,
    'short-break': 5,
    'long-break': 15,
    sound: true
};

// Tasks
let tasks = [];

// DOM Elements
const timeDisplay = document.querySelector('.time-text');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const modeBtns = document.querySelectorAll('.mode-btn');
const progressRing = document.querySelector('.progress-ring__circle');
const alarmSound = document.getElementById('alarm-sound');

// Modals
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const taskBtn = document.getElementById('add-task-btn');
const taskModal = document.getElementById('task-modal');
const closeBtns = document.querySelectorAll('.close-modal');

// Task Elements
const taskList = document.getElementById('task-list');
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-name');

// Theme Elements
const themeToggle = document.getElementById('theme-toggle');
const sunIcon = document.querySelector('.sun-icon');
const moonIcon = document.querySelector('.moon-icon');

// Initialize Progress Ring
const radius = progressRing.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
progressRing.style.strokeDasharray = `${circumference} ${circumference}`;
progressRing.style.strokeDashoffset = circumference;

// Functions
function updateDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    timeDisplay.textContent = timeString;
    document.title = `${timeString} - ZenFocus`;

    // Update Progress Ring
    const offset = circumference - (timeLeft / totalTime) * circumference;
    progressRing.style.strokeDashoffset = offset;
}

function setMode(mode) {
    currentMode = mode;
    isRunning = false;
    clearInterval(timerInstance);
    startBtn.textContent = 'START';

    // Update active UI
    modeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    // Set colors
    const colors = {
        'pomodoro': '#ff6b6b',
        'short-break': '#20c997',
        'long-break': '#339af0'
    };
    document.documentElement.style.setProperty('--current-accent', colors[mode]);

    // Update time
    timeLeft = settings[mode] * 60;
    totalTime = timeLeft;
    updateDisplay();
}

function toggleTimer() {
    if (isRunning) {
        clearInterval(timerInstance);
        startBtn.textContent = 'START';
    } else {
        startBtn.textContent = 'PAUSE';
        timerInstance = setInterval(() => {
            timeLeft--;
            updateDisplay();

            if (timeLeft <= 0) {
                clearInterval(timerInstance);
                completeSession();
            }
        }, 1000);
    }
    isRunning = !isRunning;
}

function completeSession() {
    if (settings.sound) {
        alarmSound.play().catch(e => console.log("Sound play error:", e));
    }

    // Show notification if possible
    if (Notification.permission === 'granted') {
        new Notification('ZenFocus', { body: 'Time is up!' });
    }

    isRunning = false;
    startBtn.textContent = 'START';

    // Auto switch modes? (Optional feature)
    // For now, just stop.
}

function resetTimer() {
    clearInterval(timerInstance);
    isRunning = false;
    startBtn.textContent = 'START';
    timeLeft = settings[currentMode] * 60;
    updateDisplay();
}

// Modal Handlers
function openModal(modal) {
    modal.classList.add('active');
}

function closeModal() {
    document.querySelectorAll('.modal').forEach(m => m.classList.remove('active'));
}

// Theme Management
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('zenfocus-theme', newTheme);
    updateThemeIcons(newTheme);
}

function updateThemeIcons(theme) {
    if (theme === 'light') {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
    } else {
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('zenfocus-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcons(savedTheme);
}

// Task Management
function renderTasks() {
    if (tasks.length === 0) {
        taskList.innerHTML = '<div class="empty-state">No tasks for now. Time to focus!</div>';
        updateTaskCount();
        return;
    }

    taskList.innerHTML = tasks.map((task, index) => `
        <div class="task-item ${task.completed ? 'completed' : ''}" data-index="${index}">
            <div class="task-info">
                <div class="task-checkbox" onclick="toggleTask(${index})">
                    ${task.completed ? '✓' : ''}
                </div>
                <span class="task-name">${task.text}</span>
            </div>
            <button class="delete-task" onclick="deleteTask(${index})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
            </button>
        </div>
    `).join('');
    updateTaskCount();
}

window.toggleTask = function (index) {
    tasks[index].completed = !tasks[index].completed;
    saveTasks();
    renderTasks();
};

window.deleteTask = function (index) {
    tasks.splice(index, 1);
    saveTasks();
    renderTasks();
};

function updateTaskCount() {
    const active = tasks.filter(task => !task.completed).length;

    document.getElementById('tasks-count').textContent =
        `${active} active task${active !== 1 ? 's' : ''} remaining`;
}

function saveTasks() {
    localStorage.setItem('zenfocus-tasks', JSON.stringify(tasks));
}

function loadTasks() {
    const saved = localStorage.getItem('zenfocus-tasks');
    if (saved) tasks = JSON.parse(saved);
}

// Settings Persistence
function saveSettings() {
    settings.pomodoro = parseInt(document.getElementById('pomodoro-time').value);
    settings['short-break'] = parseInt(document.getElementById('short-time').value);
    settings['long-break'] = parseInt(document.getElementById('long-time').value);
    settings.sound = document.getElementById('sound-toggle').checked;

    localStorage.setItem('zenfocus-settings', JSON.stringify(settings));
    setMode(currentMode);
    closeModal();
}

function loadSettings() {
    const saved = localStorage.getItem('zenfocus-settings');
    if (saved) {
        settings = JSON.parse(saved);
        document.getElementById('pomodoro-time').value = settings.pomodoro;
        document.getElementById('short-time').value = settings['short-break'];
        document.getElementById('long-time').value = settings['long-break'];
        document.getElementById('sound-toggle').checked = settings.sound;
    }
}

// Event Listeners
startBtn.addEventListener('click', toggleTimer);
resetBtn.addEventListener('click', resetTimer);

modeBtns.forEach(btn => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

themeToggle.addEventListener('click', toggleTheme);
settingsBtn.addEventListener('click', () => openModal(settingsModal));
taskBtn.addEventListener('click', () => {
    openModal(taskModal);
    setTimeout(() => taskInput.focus(), 10);
});

closeBtns.forEach(btn => {
    btn.addEventListener('click', closeModal);
});

window.onclick = function (event) {
    if (event.target.classList.contains('modal')) {
        closeModal();
    }
};

taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (text) {
        tasks.push({
            text,
            completed: false,
            createdAt: Date.now()
        }); saveTasks();
        renderTasks();
        taskInput.value = '';
        closeModal();
    }
});

document.getElementById('save-settings').addEventListener('click', saveSettings);

document.getElementById('toggle-all-btn')
    .addEventListener('click', () => {

        const allCompleted = tasks.every(task => task.completed);

        tasks.forEach(task => {
            task.completed = !allCompleted;
        });

        saveTasks();
        renderTasks();
    });

document.getElementById('clear-completed-btn')
    .addEventListener('click', () => {

        tasks = tasks.filter(task => !task.completed);

        saveTasks();
        renderTasks();
    });

document.getElementById('sort-tasks')
    .addEventListener('change', (e) => {

        switch (e.target.value) {

            case 'newest':
                tasks.sort((a, b) => b.createdAt - a.createdAt);
                break;

            case 'oldest':
                tasks.sort((a, b) => a.createdAt - b.createdAt);
                break;

            case 'completed':
                tasks.sort((a, b) => b.completed - a.completed);
                break;

            case 'active':
                tasks.sort((a, b) => a.completed - b.completed);
                break;
        }

        renderTasks();
    });

// Init
loadTheme();
loadSettings();
loadTasks();
renderTasks();
setMode('pomodoro');

// Request Notification Permission
if (Notification.permission === 'default') {
    Notification.requestPermission();
}
