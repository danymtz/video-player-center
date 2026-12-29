// ==============================
// ELEMENTOS BASE
// ==============================

const video = document.getElementById("player");
const topOverlay = document.getElementById("topOverlay");
const overlay = document.getElementById("logoOverlay");
const logoImg = document.getElementById("logoImg");
const controls = document.getElementById("controls");
const refreshButton = document.getElementById("refreshBtn");

const container = document.querySelector(".player-container");
const progressBar = document.getElementById("progressBar");
const fullscreenBtn = document.getElementById("fullscreenBtn");

const currentTimeEl = document.getElementById("currentTime");
const remainingTimeEl = document.getElementById("remainingTime");

// ==============================
// LOGO
// ==============================

const logo = localStorage.getItem("currentLogo");

if (logo) {
logoImg.src = logo;
} else {
console.warn("No hay logo cargado");
}

// ==============================
// USUARIO
// ==============================

const currentUser = JSON.parse(
localStorage.getItem("currentUser")
);

const userId = currentUser?.id;

// ==============================
// VIDEO
// ==============================

const src = localStorage.getItem("video");
const contentId = localStorage.getItem("currentVideoId");

if (!src || !contentId || !userId) {


alert("No hay información suficiente");

window.location.href = "../home/home.html";


}

video.src = src;

// ==============================
// PROGRESO
// ==============================

const progress =
JSON.parse(localStorage.getItem("progress")) || {};

if (!progress[userId]) {
progress[userId] = {};
}

const startedVideos =
JSON.parse(localStorage.getItem("startedVideos")) || {};

if (!startedVideos[userId]) {
startedVideos[userId] = {};
}

let startRecorded = false;

video.addEventListener("playing", () => {
    if (startRecorded) {
        return;
    }

    startRecorded = true;
    delete startedVideos[userId][contentId];
    startedVideos[userId][contentId] = Date.now();

    localStorage.setItem(
        "startedVideos",
        JSON.stringify(startedVideos)
    );
});

// ==============================
// CARGAR PROGRESO + AUTOPLAY
// ==============================

video.addEventListener(
"canplay",
() => {


    const savedTime =
        progress[userId][contentId];

    if (typeof savedTime === "number") {
        video.currentTime = savedTime;
    }

    video.play().catch(() => {
        console.log("Autoplay bloqueado");
    });

    // Las pistas pueden terminar de aparecer
    // después de canplay.
    renderTracks();

},
{ once: true }


);

// ==============================
// PLAY / PAUSE
// ==============================

const playBtn =
document.getElementById("playPause");

playBtn.addEventListener("click", () => {


if (video.paused) {
    video.play();
} else {
    video.pause();
}


});

// ==============================
// PAUSA
// ==============================

video.addEventListener("pause", () => {


playBtn.textContent = "▶";

/*
 * El estado paused fuerza la visualización
 * del logo, título y controles.
 *
 * Esto evita que algunos dispositivos oculten
 * el overlay al pausar.
 */

if (
    video.currentTime > 0 &&
    !video.ended
) {
    overlay.classList.remove("hidden");
}

container.classList.add("paused");

clearTimeout(timeout);

showControls();


});

// ==============================
// REPRODUCCIÓN
// ==============================

video.addEventListener("play", () => {


playBtn.textContent = "❚❚";

overlay.classList.add("hidden");

container.classList.remove("paused");

hideControls();


});

// ==============================
// BOTÓN VOLVER
// ==============================

document
.getElementById("backBtn")
.addEventListener("click", () => {


    window.history.back();

});


// ==============================
// BOTÓN REINICIAR
// ==============================

refreshButton.addEventListener("click", () => {


video.currentTime = 0;

if (progress[userId]) {

    delete progress[userId][contentId];

    localStorage.setItem(
        "progress",
        JSON.stringify(progress)
    );

}

video.play();


});

// ==============================
// BOTÓN SIGUIENTE
// ==============================

document
.getElementById("skipBtn")
.addEventListener("click", () => {


    const next = getNextEpisode();

    if (next) {
        playEpisode(next);
    }

});


// ==============================
// TIEMPO Y PROGRESO
// ==============================

video.addEventListener("timeupdate", () => {


const current = video.currentTime;
const duration = video.duration;

if (!duration) {
    return;
}

const percent =
    (current / duration) * 100;

progressBar.value = percent;

progressBar.style.setProperty(
    "--progress",
    percent + "%"
);

currentTimeEl.textContent =
    formatTime(current);

remainingTimeEl.textContent =
    "-" + formatTime(duration - current);


// ==========================
// GUARDADO
// ==========================

if (duration - current > 10) {

    progress[userId][contentId] =
        Math.floor(current);

    localStorage.setItem(
        "progress",
        JSON.stringify(progress)
    );

}

showSkipIntroButton();


});

// ==============================
// CAMBIAR POSICIÓN MANUAL
// ==============================

progressBar.addEventListener("input", () => {


const time =
    (progressBar.value / 100) *
    video.duration;

video.currentTime = time;


});

// ==============================
// FULLSCREEN
// ==============================

fullscreenBtn.addEventListener("click", () => {


if (!document.fullscreenElement) {

    if (container.requestFullscreen) {
        container.requestFullscreen();
    }

} else {

    document.exitFullscreen();

}


});

// ==============================
// FORMATO DE TIEMPO
// ==============================

function formatTime(sec) {


if (!Number.isFinite(sec) || sec <= 0) {
    return "00:00";
}

const m = Math.floor(sec / 60);
const s = Math.floor(sec % 60);

return `${m}:${s
    .toString()
    .padStart(2, "0")}`;


}

// ==============================
// VISIBILIDAD DE CONTROLES
// ==============================

let timeout;

container.addEventListener("mousemove", () => {


showControls();

clearTimeout(timeout);

if (!video.paused) {

    timeout = setTimeout(() => {
        hideControls();
    }, 2000);

}


});

function showControls() {


controls.style.opacity = "1";
topOverlay.style.opacity = "1";


}

function hideControls() {


if (!video.paused) {

    controls.style.opacity = "0";
    topOverlay.style.opacity = "0";

}


}

// ==============================
// METADATA DEL EPISODIO
// ==============================

const meta =
JSON.parse(
localStorage.getItem("currentMeta")
) || {};

const episodeInfo =
document.getElementById("episodeInfo");

const episodeTitle =
document.getElementById("episodeTitle");

if (meta.title) {


episodeTitle.textContent =
    meta.title;


}

if (meta.season != null && meta.episode != null) {


episodeInfo.textContent =
    `T${meta.season} • E${meta.episode}`;


}

// ==============================
// SIGUIENTE EPISODIO
// ==============================

function getNextEpisode() {


const id =
    localStorage.getItem("selectedContent");

const content =
    DATA.catalog.find(
        c => c.id === id
    );

if (
    !content ||
    content.type !== "series"
) {
    return null;
}

const currentId =
    localStorage.getItem(
        "currentVideoId"
    );

for (
    let s = 0;
    s < content.seasons.length;
    s++
) {

    const season =
        content.seasons[s];

    for (
        let e = 0;
        e < season.episodes.length;
        e++
    ) {

        const ep =
            season.episodes[e];

        if (ep.id === currentId) {

            // Siguiente episodio
            // de la misma temporada.

            if (season.episodes[e + 1]) {

                return season.episodes[e + 1];

            }

            // Siguiente temporada.

            if (content.seasons[s + 1]) {

                return content
                    .seasons[s + 1]
                    .episodes[0];

            }

        }

    }

}

return null;


}

// ==============================
// REPRODUCIR EPISODIO
// ==============================

function playEpisode(ep) {


// Mantener la lógica existente:
// el siguiente episodio comienza
// desde su recommendedStart.

if (progress[userId]) {

    delete progress[userId][ep.id];

    progress[userId][ep.id] =
        ep?.timestamps?.recommendedStart || 0;

    localStorage.setItem(
        "progress",
        JSON.stringify(progress)
    );

}

localStorage.setItem(
    "video",
    ep.video
);

localStorage.setItem(
    "currentVideoId",
    ep.id
);

const meta = {
    title: ep.title,
    season: ep.seasonNumber,
    episode: ep.episodeNumber
};

localStorage.setItem(
    "currentMeta",
    JSON.stringify(meta)
);

window.location.reload();


}

// ==============================
// VIDEO TERMINADO
// ==============================

video.addEventListener("ended", () => {


const next = getNextEpisode();

if (next) {
    playEpisode(next);
}


});

// ==============================
// EPISODIO ACTUAL
// ==============================

const selectedContentId =
localStorage.getItem(
"selectedContent"
);

const content =
DATA.catalog.find(
c => c.id === selectedContentId
);

let currentEpisode = null;

if (content?.seasons) {


for (const season of content.seasons) {

    const found =
        season.episodes.find(
            ep => ep.id === contentId
        );

    if (found) {

        currentEpisode = found;

        break;

    }

}


}

// ==============================
// SALTAR INTRO
// ==============================

const skipIntroBtn =
document.getElementById(
"skipIntroBtn"
);

skipIntroBtn.addEventListener(
"click",
() => {


    const introStart =
        currentEpisode
            ?.timestamps
            ?.introStart;

    const introEnd =
        currentEpisode
            ?.timestamps
            ?.introEnd;

    if (
        introStart == null ||
        introEnd == null
    ) {
        return;
    }

    video.currentTime = introEnd;

}


);

function showSkipIntroButton() {


const introStart =
    currentEpisode
        ?.timestamps
        ?.introStart;

const introEnd =
    currentEpisode
        ?.timestamps
        ?.introEnd;

if (
    introStart == null ||
    introEnd == null
) {
    skipIntroBtn.classList.add("hidden");
    return;
}

const currentTime =
    video.currentTime;

if (
    currentTime >= introStart &&
    currentTime <= introEnd
) {

    skipIntroBtn.classList.remove(
        "hidden"
    );

} else {

    skipIntroBtn.classList.add(
        "hidden"
    );

}


}

// ============================================================
// AUDIO / SUBTÍTULOS
// ============================================================

const tracksBtn =
document.getElementById("tracksBtn");

const tracksPanel =
document.getElementById("tracksPanel");

const closeTracksBtn =
document.getElementById("closeTracksBtn");

const tracksContent =
document.getElementById("tracksContent");

// ==============================
// ABRIR / CERRAR PANEL
// ==============================

tracksBtn.addEventListener("click", (event) => {


event.stopPropagation();

const isOpen =
    tracksPanel.classList.contains("open");

if (isOpen) {

    closeTracksPanel();

} else {

    openTracksPanel();

}


});

closeTracksBtn.addEventListener(
"click",
() => {
closeTracksPanel();
}
);

function openTracksPanel() {


renderTracks();

tracksPanel.classList.add("open");

tracksPanel.setAttribute(
    "aria-hidden",
    "false"
);

tracksBtn.setAttribute(
    "aria-expanded",
    "true"
);


}

function closeTracksPanel() {


tracksPanel.classList.remove(
    "open"
);

tracksPanel.setAttribute(
    "aria-hidden",
    "true"
);

tracksBtn.setAttribute(
    "aria-expanded",
    "false"
);


}

// ==============================
// CERRAR AL HACER CLICK AFUERA
// ==============================

document.addEventListener("click", (event) => {


if (
    !tracksPanel.contains(event.target) &&
    !tracksBtn.contains(event.target)
) {

    closeTracksPanel();

}


});

// ==============================
// ESC PARA CERRAR
// ==============================

document.addEventListener("keydown", (event) => {


if (event.key === "Escape") {
    closeTracksPanel();
}


});

// ==============================
// ACTUALIZAR PISTAS
// ==============================

video.addEventListener(
"loadedmetadata",
() => {


    /*
     * Algunos navegadores no tienen
     * audioTracks/textTracks disponibles
     * inmediatamente al asignar src.
     */

    setTimeout(() => {
        renderTracks();
    }, 100);

}


);

video.addEventListener(
"loadeddata",
() => {
renderTracks();
}
);

// ==============================
// RENDER AUDIO / SUBTÍTULOS
// ==============================

function renderTracks() {


if (!tracksContent) {
    return;
}

const audioTracks =
    getAudioTracks();

const subtitleTracks =
    getSubtitleTracks();

let html = "";


// ==========================
// AUDIO
// ==========================

html += `
    <div class="track-section">

        <h3 class="track-section-title">
            Audio
        </h3>
`;

if (audioTracks.length) {

    audioTracks.forEach(
        (track, index) => {

            const label =
                getTrackLabel(
                    track,
                    "Audio",
                    index + 1
                );

            const active =
                isAudioTrackActive(
                    track,
                    index
                );

            html += `
                <button
                    type="button"
                    class="track-option ${active ? "active" : ""}"
                    data-track-type="audio"
                    data-track-index="${index}">

                    <span class="track-option-icon">
                        ${active ? "✓" : "♪"}
                    </span>

                    <span>
                        ${escapeHtml(label)}
                    </span>

                </button>
            `;

        }
    );

} else {

    html += `
        <div class="tracks-empty">
            El navegador no expone pistas de audio
            adicionales para este video.
        </div>
    `;

}

html += `
    </div>
`;


// ==========================
// SUBTÍTULOS
// ==========================

html += `
    <div class="track-section">

        <h3 class="track-section-title">
            Subtítulos
        </h3>
`;

if (subtitleTracks.length) {

    html += `
        <button
            type="button"
            class="track-option ${isSubtitlesOff() ? "active" : ""}"
            data-track-type="subtitle"
            data-track-index="-1">

            <span class="track-option-icon">
                ${isSubtitlesOff() ? "✓" : "○"}
            </span>

            <span>
                Desactivados
            </span>

        </button>
    `;

    subtitleTracks.forEach(
        (track, index) => {

            const label =
                getTrackLabel(
                    track,
                    "Subtítulos",
                    index + 1
                );

            const active =
                track.mode === "showing";

            html += `
                <button
                    type="button"
                    class="track-option ${active ? "active" : ""}"
                    data-track-type="subtitle"
                    data-track-index="${index}">

                    <span class="track-option-icon">
                        ${active ? "✓" : "CC"}
                    </span>

                    <span>
                        ${escapeHtml(label)}
                    </span>

                </button>
            `;

        }
    );

} else {

    html += `
        <div class="tracks-empty">
            El navegador no expone pistas de
            subtítulos para este video.
        </div>
    `;

}

html += `
    </div>
`;


// ==========================
// AVISO
// ==========================

if (
    !audioTracks.length &&
    !subtitleTracks.length
) {

    html += `
        <div class="tracks-note">
            Este navegador no está exponiendo
            pistas adicionales para este video.
            Esto puede ocurrir especialmente
            con pistas internas de archivos MKV.
        </div>
    `;

}


tracksContent.innerHTML = html;


// ==========================
// EVENTOS
// ==========================

tracksContent
    .querySelectorAll(".track-option")
    .forEach(button => {

        button.addEventListener(
            "click",
            () => {

                const type =
                    button.dataset.trackType;

                const index =
                    Number(
                        button.dataset.trackIndex
                    );

                if (type === "audio") {

                    selectAudioTrack(index);

                }

                if (type === "subtitle") {

                    selectSubtitleTrack(index);

                }

                renderTracks();

            }
        );

    });


}

// ==============================
// OBTENER AUDIO
// ==============================

function getAudioTracks() {


/*
 * audioTracks no está implementado
 * de forma consistente en todos los
 * navegadores Chromium.
 */

if (!video.audioTracks) {
    return [];
}

const tracks = [];

for (
    let i = 0;
    i < video.audioTracks.length;
    i++
) {

    tracks.push(
        video.audioTracks[i]
    );

}

return tracks;


}

// ==============================
// OBTENER SUBTÍTULOS
// ==============================

function getSubtitleTracks() {


const tracks = [];

if (!video.textTracks) {
    return tracks;
}

for (
    let i = 0;
    i < video.textTracks.length;
    i++
) {

    const track =
        video.textTracks[i];

    /*
     * Ignoramos metadata / chapters.
     */

    if (
        track.kind === "subtitles" ||
        track.kind === "captions"
    ) {

        tracks.push(track);

    }

}

return tracks;


}

// ==============================
// SELECCIONAR AUDIO
// ==============================

function selectAudioTrack(index) {


const tracks =
    getAudioTracks();

if (!tracks[index]) {
    return;
}

for (
    let i = 0;
    i < tracks.length;
    i++
) {

    tracks[i].enabled =
        i === index;

}


}

// ==============================
// SELECCIONAR SUBTÍTULOS
// ==============================

function selectSubtitleTrack(index) {


const tracks =
    getSubtitleTracks();

for (
    let i = 0;
    i < tracks.length;
    i++
) {

    tracks[i].mode =
        i === index
            ? "showing"
            : "disabled";

}


}

// ==============================
// COMPROBAR SUBTÍTULOS
// ==============================

function isSubtitlesOff() {


const tracks =
    getSubtitleTracks();

if (!tracks.length) {
    return true;
}

return !tracks.some(
    track => track.mode === "showing"
);


}

// ==============================
// AUDIO ACTIVO
// ==============================

function isAudioTrackActive(
track,
index
) {


if (
    typeof track.enabled === "boolean"
) {

    return track.enabled;

}

/*
 * Si el navegador no proporciona
 * información sobre enabled,
 * asumimos que la primera pista
 * es la activa.
 */

return index === 0;


}

// ==============================
// NOMBRE DE PISTA
// ==============================

function getTrackLabel(
track,
fallback,
number
) {


if (track.label) {
    return track.label;
}

if (track.language) {

    return `${fallback} (${track.language})`;

}

return `${fallback} ${number}`;


}

// ==============================
// ESCAPAR HTML
// ==============================

function escapeHtml(value) {


return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");


}
