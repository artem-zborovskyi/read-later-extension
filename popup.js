const PREFIX = 'bm_';

const list = document.getElementById('list');
const currentSpan = document.getElementById('currentUrl');
const currentTitleP = document.getElementById('currentTitle');
const addBtn = document.getElementById('add');
const deleteAllBtn = document.getElementById('deleteAll');
const exportBtn = document.getElementById('export');
const settingsBtn = document.getElementById('settings');
const warning = document.getElementById('warning');

let bookmarksStorage = [];
let currentUrl;
let currentTitle;

async function loadBookmarks() {
    const all = await chrome.storage.sync.get(null);

    if (Array.isArray(all.bookmarks)) {
        const migrated = {};
        for (const bookmark of all.bookmarks) {
            migrated[PREFIX + bookmark.id] = bookmark;
        }
        await chrome.storage.sync.set(migrated);
        await chrome.storage.sync.remove('bookmarks');
        Object.assign(all, migrated);
    }

    bookmarksStorage = Object.keys(all)
        .filter(key => key.startsWith(PREFIX))
        .map(key => all[key])
        .sort((a, b) => a.id.localeCompare(b.id));

    renderBookmarks();
}

async function addBookmark() {
    if (!currentUrl) {
        return;
    }

    if (bookmarksStorage.some(bookmark => bookmark.url === currentUrl)) {
        warning.classList.remove('hidden');
        return;
    }

    const bookmark = {
        id: generateId(),
        url: currentUrl,
        title: currentTitle
    };

    try {
        await chrome.storage.sync.set({ [PREFIX + bookmark.id]: bookmark });
        warning.classList.add('hidden');
    } catch (error) {
        console.error('Could not save bookmark:', error);
    }
}

async function deleteBookmark(id) {
    await chrome.storage.sync.remove(PREFIX + id);
}

async function deleteAllBookmarks() {
    const keys = bookmarksStorage.map(bookmark => PREFIX + bookmark.id);
    await chrome.storage.sync.remove(keys);
    warning.classList.add('hidden');
}

function exportBookmarks() {
    const json = JSON.stringify(bookmarksStorage, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderBookmark({ id, url, title }) {
    const img = document.createElement('img');
    img.src = `https://s2.googleusercontent.com/s2/favicons?domain=${encodeURIComponent(url)}`;
    img.alt = 'icon';
    img.width = 20;
    img.height = 20;

    const a = document.createElement('a');
    a.className = 'link threeLines';
    a.href = url;
    a.target = '_blank';
    a.append(img, title);

    const btn = document.createElement('button');
    btn.classList.add('deleteBtn');
    btn.textContent = 'Delete';
    btn.addEventListener('click', () => deleteBookmark(id));

    const li = document.createElement('li');
    li.classList.add('bookmark');
    li.append(a, btn);

    list.prepend(li);
}

function renderBookmarks() {
    list.innerHTML = '';
    bookmarksStorage.forEach(renderBookmark);
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    currentUrl = tabs[0].url;
    currentTitle = tabs[0].title;
    currentSpan.textContent = currentUrl;
    currentTitleP.textContent = currentTitle;
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') {
        loadBookmarks();
    }
});

addBtn.addEventListener('click', addBookmark);
deleteAllBtn.addEventListener('click', deleteAllBookmarks);
exportBtn.addEventListener('click', exportBookmarks);
settingsBtn?.addEventListener('click', () => chrome.runtime.openOptionsPage());

loadBookmarks();