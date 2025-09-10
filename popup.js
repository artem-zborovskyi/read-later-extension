let list = document.getElementById('list');
let currentSpan = document.getElementById('currentUrl');
let currentTitleP = document.getElementById('currentTitle')
let addBtn = document.getElementById('add');
let deleteAllBtn = document.getElementById('deleteAll')
let warning = document.getElementById('warning')

let bookmarksStorage = [];
let currentUrl;
let currentTitle;

chrome.storage.sync.get(["bookmarks"]).then((res) => {
    if(Array.isArray(res.bookmarks)) {
        bookmarksStorage = res.bookmarks;
        renderBookmarks();
    }
})

chrome.tabs.query({active: true, lastFocusedWindow: true}, (tabs) => {
    currentUrl = tabs[0].url;
    currentTitle = tabs[0].title;
    currentSpan.innerHTML = currentUrl;
    currentTitleP.innerHTML = currentTitle;
});

async function addBookmark() {
    let existAlready = bookmarksStorage.filter(bookmark => {
        return bookmark.url === currentUrl;
    })
    if(existAlready.length > 0) {
        warning.classList.remove('hidden');
        return;
    }

    const BOOKMARK = {
        id: generateId(),
        url: currentUrl,
        title: currentTitle
    }
    bookmarksStorage = [...bookmarksStorage, BOOKMARK];
    await chrome.storage.sync.set({
        bookmarks: bookmarksStorage
    });

    renderBookmarks();
}

async function deleteAllBookmarks() {
    bookmarksStorage = []
    await chrome.storage.sync.clear();

    list.innerHTML = '';
    warning.classList.add('hidden');
}

function renderBookmark(id, url, title) {
    let img = `<img src="https://s2.googleusercontent.com/s2/favicons?domain=${url}" alt="icon" width="20" height="20">`;

    let btn = document.createElement('button');
    btn.classList.add('deleteBtn');
    btn.innerText = 'Delete';

    let a = `<a class="link threeLines" href="${url}" target="_blank">${img}${title}</a>`;

    let li = document.createElement('li');
    li.classList.add('bookmark');
    li.innerHTML += a;
    li.append(btn);

    btn.addEventListener('click', () => deleteBookmark(id));

    list.prepend(li);
}

async function deleteBookmark(id) {
    bookmarksStorage = bookmarksStorage.filter((bookmark) => bookmark.id !== id);
    await chrome.storage.sync.set({
        bookmarks: bookmarksStorage
    });

    renderBookmarks();
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

addBtn.addEventListener('click', () => addBookmark());
deleteAllBtn.addEventListener('click', () => deleteAllBookmarks())

function renderBookmarks() {
    list.innerHTML = '';
    bookmarksStorage.forEach(({id, url, title}) => {
        renderBookmark(id, url, title);
    })
}