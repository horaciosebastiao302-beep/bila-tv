 /* =================================
   BILA TV - JAVASCRIPT

   PREMIUM VIDEO PLATFORM
================================= */

const DB_NAME = "BilaTVDatabase";
const DB_VERSION = 1;

let db;
let videos = [];
let likedVideos = JSON.parse(
    localStorage.getItem("bilaLikes") || "[]"
);

let history = JSON.parse(
    localStorage.getItem("bilaHistory") || "[]"
);

let currentFilter = "Todos";
let adminSession = false;
let currentObjectURL = null;


/* =================================
   DATABASE - INDEXEDDB

================================= */
   // CONEXÃO SUPABASE

const SUPABASE_URL = "https://grscuifgsdxguoambkrq.supabase.co";

const SUPABASE_KEY = "sb_publishable_1RxvxuxhB5x-xgI1YDtkgg_KnKVoT6j";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = event => {

            const database = event.target.result;

            if (!database.objectStoreNames.contains("videos")) {

                database.createObjectStore("videos", {
                    keyPath: "id"
                });

            }

        };

        request.onsuccess = event => {
            resolve(event.target.result);
        };

        request.onerror = () => reject(request.error);

    });

}


function getAllVideos() {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction("videos", "readonly");

        const request = transaction.objectStore("videos").getAll();

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);

    });

}


function saveVideo(video) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction("videos", "readwrite");

        transaction.objectStore("videos").put(video);

        transaction.oncomplete = () => resolve();

        transaction.onerror = () => reject(transaction.error);

    });

}


function deleteVideo(id) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction("videos", "readwrite");

        transaction.objectStore("videos").delete(id);

        transaction.oncomplete = () => resolve();

        transaction.onerror = () => reject(transaction.error);

    });

}


/* =================================
   INITIALIZATION
================================= */

async function initializeApp() {

    try {

        db = await openDatabase();

        await refreshVideos();

    } catch (error) {

        console.error(error);

        alert("Não foi possível iniciar o armazenamento de vídeos.");

    }

}


async function refreshVideos() {

    videos = await getAllVideos();

    videos.sort((a, b) => b.date - a.date);

    renderVideos(videos);

    renderPopular();

}


/* =================================
   ADMINISTRATION
================================= */

function openAdmin() {

    if (adminSession) {

        document.getElementById("publishModal").style.display = "flex";

    } else {

        document.getElementById("adminModal").style.display = "flex";

    }

}


function closeAdmin() {

    document.getElementById("adminModal").style.display = "none";

}


function closePublish() {

    document.getElementById("publishModal").style.display = "none";

}


/*
   MODO DE DEMONSTRAÇÃO.

   A autenticação verdadeira será implementada
   através do Supabase.

   Este acesso local NÃO protege publicações online.
*/

document.getElementById("adminLoginForm").addEventListener(
    "submit",
    function(event) {

        event.preventDefault();

        const email = document.getElementById("adminEmail").value.trim();

        const password = document.getElementById("adminPassword").value;

        if (!email || password.length < 6) {

            alert("Introduz um e-mail válido e uma palavra-passe com pelo menos 6 caracteres.");

            return;

        }

        adminSession = true;

        closeAdmin();

        document.getElementById("adminLoginForm").reset();

        document.getElementById("publishModal").style.display = "flex";

        alert(
            "Modo de demonstração ativado. " +
            "A autenticação segura será configurada no Supabase."
        );

    }
);


/* =================================
   PUBLISH VIDEO
================================= */

document.getElementById("publishForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        if (!adminSession) {

            alert("Acesso administrativo necessário.");

            return;

        }

        const title = document.getElementById("videoTitle").value.trim();

        const description = document.getElementById("videoDescription").value.trim();

        const category = document.getElementById("videoCategory").value;

        const file = document.getElementById("videoFile").files[0];

        if (!title || !file) {

            alert("Preenche o título e seleciona um vídeo.");

            return;

        }

        if (!file.type.startsWith("video/")) {

            alert("Seleciona um ficheiro de vídeo válido.");

            return;

        }

        const button = this.querySelector("button[type='submit']");

        button.disabled = true;

        button.textContent = "A guardar vídeo...";

        try {

            const video = {

                id: Date.now(),

                title: title,

                description: description,

                category: category,

                file: file,

                likes: 0,

                views: 0,

                date: Date.now()

            };

            await saveVideo(video);

            document.getElementById("publishForm").reset();

            closePublish();

            await refreshVideos();

            alert("Vídeo adicionado com sucesso ao BILA TV!");

        } catch (error) {

            console.error(error);

            alert(
                "Não foi possível guardar o vídeo. " +
                "Verifica o espaço disponível no dispositivo."
            );

        } finally {

            button.disabled = false;

            button.textContent = "Publicar vídeo";

        }

    }
);


/* =================================
   VIDEO RENDERING
================================= */

function createVideoCard(video) {

    const card = document.createElement("article");

    card.className = "video-card";

    const player = document.createElement("video");

    const url = URL.createObjectURL(video.file);

    player.src = url;

    player.preload = "metadata";

    player.playsInline = true;

    player.muted = true;

    player.addEventListener("click", () => {

        openPlayer(video.id);

    });

    const info = document.createElement("div");

    info.className = "video-info";

    const title = document.createElement("h3");

    title.textContent = video.title;

    const description = document.createElement("p");

    description.textContent = video.description || video.category;

    const details = document.createElement("p");

    details.textContent =
        video.views + " visualizações · " +
        new Date(video.date).toLocaleDateString("pt-PT");

    const actions = document.createElement("div");

    actions.className = "video-actions";

    const likeButton = document.createElement("button");

    const liked = likedVideos.includes(video.id);

    likeButton.textContent =
        (liked ? "♥" : "♡") + " " + video.likes;

    likeButton.onclick = () => toggleLike(video.id);

    const watchButton = document.createElement("button");

    watchButton.textContent = "▶ Assistir";

    watchButton.onclick = () => openPlayer(video.id);

    actions.append(likeButton, watchButton);

    info.append(title, description, details, actions);

    card.append(player, info);

    if (adminSession) {

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Eliminar vídeo";

        deleteButton.className = "delete-video";

        deleteButton.onclick = () => removeVideo(video.id);

        info.appendChild(deleteButton);

    }

    return card;

}


function renderVideos(list = videos) {

    const grid = document.getElementById("videoGrid");

    const empty = document.getElementById("emptyState");

    grid.innerHTML = "";

    document.getElementById("videoCount").textContent =
        list.length + (list.length === 1 ? " vídeo" : " vídeos");

    empty.style.display = list.length ? "none" : "block";

    list.forEach(video => {

        grid.appendChild(createVideoCard(video));

    });

}


function renderPopular() {

    const grid = document.getElementById("popularGrid");

    grid.innerHTML = "";

    const popular = [...videos]
        .sort((a, b) => b.views - a.views)
        .slice(0, 3);

    popular.forEach(video => {

        grid.appendChild(createVideoCard(video));

    });

}


/* =================================
   VIDEO PLAYER
================================= */

async function openPlayer(id) {

    const video = videos.find(v => v.id === id);

    if (!video) return;

    const modal = document.getElementById("playerModal");

    const player = document.getElementById("mainPlayer");

    if (currentObjectURL) {

        URL.revokeObjectURL(currentObjectURL);

    }

    currentObjectURL = URL.createObjectURL(video.file);

    player.pause();

    player.src = currentObjectURL;

    document.getElementById("playerTitle").textContent = video.title;

    document.getElementById("playerDescription").textContent =
        video.description || video.category;

    modal.style.display = "flex";

    if (!history.includes(id)) {

        history.unshift(id);

        history = history.slice(0, 100);

        localStorage.setItem(
            "bilaHistory",
            JSON.stringify(history)
        );

    }

    video.views++;

    await saveVideo(video);

    await refreshVideos();

    player.play().catch(() => {});

}


function closePlayer() {

    const modal = document.getElementById("playerModal");

    const player = document.getElementById("mainPlayer");

    player.pause();

    player.removeAttribute("src");

    player.load();

    modal.style.display = "none";

    if (currentObjectURL) {

        URL.revokeObjectURL(currentObjectURL);

        currentObjectURL = null;

    }

}


/* =================================
   LIKES
================================= */

async function toggleLike(id) {

    const video = videos.find(v => v.id === id);

    if (!video) return;

    if (likedVideos.includes(id)) {

        likedVideos = likedVideos.filter(item => item !== id);

        video.likes = Math.max(0, video.likes - 1);

    } else {

        likedVideos.push(id);

        video.likes++;

    }

    localStorage.setItem(
        "bilaLikes",
        JSON.stringify(likedVideos)
    );

    await saveVideo(video);

    await refreshVideos();

}


/* =================================
   DELETE VIDEOS
================================= */

async function removeVideo(id) {

    if (!adminSession) return;

    const confirmation = confirm(
        "Tens a certeza de que queres eliminar este vídeo?"
    );

    if (!confirmation) return;

    await deleteVideo(id);

    likedVideos = likedVideos.filter(item => item !== id);

    history = history.filter(item => item !== id);

    localStorage.setItem("bilaLikes", JSON.stringify(likedVideos));

    localStorage.setItem("bilaHistory", JSON.stringify(history));

    await refreshVideos();

    alert("Vídeo eliminado.");

}


/* =================================
   CATEGORIES
================================= */

function filterCategory(category) {

    currentFilter = category;

    showSection("home");

    const result = videos.filter(video =>
        video.category === category
    );

    renderVideos(result);

    scrollToVideos();

}


function showAllVideos() {

    currentFilter = "Todos";

    showSection("home");

    renderVideos(videos);

}


function showLiked() {

    showSection("home");

    const liked = videos.filter(video =>
        likedVideos.includes(video.id)
    );

    renderVideos(liked);

}


function showHistory() {

    showSection("home");

    const watched = history
        .map(id => videos.find(video => video.id === id))
        .filter(Boolean);

    renderVideos(watched);

}


/* =================================
   SEARCH
================================= */

function searchVideos() {

    const query = document.getElementById("searchInput")
        .value.trim().toLowerCase();

    showSection("home");

    const result = videos.filter(video =>

        video.title.toLowerCase().includes(query) ||

        video.description.toLowerCase().includes(query) ||

        video.category.toLowerCase().includes(query)

    );

    renderVideos(result);

    scrollToVideos();

}


document.getElementById("searchButton").onclick = searchVideos;

document.getElementById("searchInput").addEventListener(
    "keydown",
    event => {

        if (event.key === "Enter") {

            searchVideos();

        }

    }
);


/* =================================
   NAVIGATION
================================= */

function showSection(section) {

    const home = document.getElementById("homeSection");

    const explore = document.getElementById("exploreSection");

    home.style.display = section === "home" ? "block" : "none";

    explore.style.display = section === "explore" ? "block" : "none";

    if (section === "explore") {

        document.getElementById("exploreGrid").innerHTML = "";

        videos.forEach(video => {

            document.getElementById("exploreGrid")
                .appendChild(createVideoCard(video));

        });

    }

    document.querySelectorAll(".menu-item").forEach(button => {

        button.classList.remove("active");

    });

    document.querySelectorAll(".mobile-nav-item").forEach(button => {

        button.classList.remove("active");

    });

}


function scrollToVideos() {

    document.getElementById("videosSection").scrollIntoView({

        behavior: "smooth"

    });

}


/* =================================
   CLOSE MODALS
================================= */

window.addEventListener("click", event => {

    if (event.target.id === "adminModal") {

        closeAdmin();

    }

    if (event.target.id === "publishModal") {

        closePublish();

    }

    if (event.target.id === "playerModal") {

        closePlayer();

    }

});


/* =================================
   START
================================= */

initializeApp();