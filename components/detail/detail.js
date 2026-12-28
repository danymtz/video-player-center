const id = localStorage.getItem("selectedContent");
const item = DATA.catalog.find(c => c.id === id);

if (!item) {
    document.body.innerHTML = "Contenido no encontrado";
    throw new Error("Contenido no encontrado");
}

const app = document.getElementById("app");

const currentUser = JSON.parse(localStorage.getItem("currentUser"));
const userId = currentUser?.id;

const progress = JSON.parse(localStorage.getItem("progress")) || {};
const userProgress = userId ? (progress[userId] || {}) : {};


/* =========================================================
   PROGRESO
========================================================= */

function getEpisodeProgress(ep) {
    if (!userId) {
        return 0;
    }

    const value = userProgress[ep.id];

    if (typeof value !== "number") {
        return 0;
    }

    return value;
}


function getEpisodeProgressPercent(ep) {
    const current = getEpisodeProgress(ep);
    const duration = Number(ep.duration) || 0;

    if (!duration || current <= 0) {
        return 0;
    }

    return Math.min(
        100,
        Math.max(0, (current / duration) * 100)
    );
}


/* =========================================================
   EPISODIOS
========================================================= */

function findEpisodeById(episodeId) {
    if (item.type !== "series") {
        return null;
    }

    for (const season of item.seasons || []) {
        const episode = (season.episodes || []).find(
            ep => ep.id === episodeId
        );

        if (episode) {
            return episode;
        }
    }

    return null;
}


/*
 * Obtiene el episodio con mayor progreso
 * dentro de una temporada.
 */
function getMostAdvancedEpisode(season) {
    if (!season?.episodes?.length) {
        return null;
    }

    let mostAdvanced = null;
    let highestProgress = 0;

    for (const ep of season.episodes) {
        const episodeProgress = getEpisodeProgress(ep);

        if (episodeProgress > highestProgress) {
            highestProgress = episodeProgress;
            mostAdvanced = ep;
        }
    }

    return mostAdvanced;
}


/*
 * Obtiene el capítulo que debe reproducir
 * el botón principal.
 *
 * Prioridad:
 * 1. Temporada más actual con progreso.
 * 2. Capítulo más avanzado dentro de esa temporada.
 * 3. Si no existe progreso, primer capítulo
 *    de la primera temporada.
 */
function getResumeEpisode() {
    if (item.type !== "series") {
        return null;
    }

    if (!item.seasons?.length) {
        return null;
    }

    const seasonsWithProgress = [];

    for (const season of item.seasons) {
        const episode = getMostAdvancedEpisode(season);

        if (episode) {
            seasonsWithProgress.push({
                season,
                episode
            });
        }
    }

    if (seasonsWithProgress.length) {

        seasonsWithProgress.sort((a, b) => {
            return Number(b.season.seasonNumber) -
                   Number(a.season.seasonNumber);
        });

        return seasonsWithProgress[0].episode;
    }

    /*
     * No existe progreso.
     * Comenzar desde el primer capítulo
     * de la primera temporada.
     */
    const firstSeason = [...item.seasons].sort((a, b) => {
        return Number(a.seasonNumber) -
               Number(b.seasonNumber);
    })[0];

    return firstSeason?.episodes?.[0] || null;
}


/* =========================================================
   CAPÍTULO PARA EL BOTÓN PRINCIPAL
========================================================= */

function getPlayButtonInfo() {
    if (item.type === "movie") {
        return {
            type: "movie",
            title: item.title,
            season: null,
            episode: null
        };
    }

    const episode = getResumeEpisode();

    if (!episode) {
        return null;
    }

    return {
        type: "episode",
        title: episode.title,
        season: episode.seasonNumber,
        episode: episode.episodeNumber
    };
}


function renderPlayButtonInfo() {
    const info = getPlayButtonInfo();

    if (!info) {
        return "";
    }

    if (info.type === "movie") {
        return `
            <div class="play-info">
                <span class="play-info-label">Película</span>
                <span class="play-info-title">${info.title}</span>
            </div>
        `;
    }

    return `
        <div class="play-info">
            <span class="play-info-label">
                Temporada ${info.season} · Episodio ${info.episode}
            </span>

            <span class="play-info-title">
                ${info.title}
            </span>
        </div>
    `;
}


/* =========================================================
   INTERFAZ
========================================================= */

app.innerHTML = `
    <div
        class="banner"
        style="background-image: url('${item.banner}')"
    >
        <div class="banner-overlay">
            ${
                item.logo
                    ? `<img
                        src="${item.logo}"
                        class="banner-logo"
                        alt="${item.title}"
                    />`
                    : `<h1 class="banner-title">${item.title}</h1>`
            }
        </div>
    </div>

    <div class="content">

        <p class="description">
            ${item.description}
        </p>

        <div class="play-action">

            <button id="playBtn" class="play-button">
                <span>▶</span>
                <span>Reproducir</span>
            </button>

            ${renderPlayButtonInfo()}

        </div>

        ${
            item.type === "series"
                ? `
                    <section class="series-section">

                        <div class="series-header">
                            <h3 class="series-title">
                                Temporadas
                            </h3>
                        </div>

                        <div class="season-tabs">
                            ${
                                [...item.seasons]
                                    .sort((a, b) =>
                                        Number(a.seasonNumber) -
                                        Number(b.seasonNumber)
                                    )
                                    .map((season, index) => `
                                        <button
                                            class="season-tab ${index === 0 ? "active" : ""}"
                                            data-season="${season.seasonNumber}"
                                        >
                                            Temporada ${season.seasonNumber}
                                        </button>
                                    `)
                                    .join("")
                            }
                        </div>

                        ${
                            [...item.seasons]
                                .sort((a, b) =>
                                    Number(a.seasonNumber) -
                                    Number(b.seasonNumber)
                                )
                                .map((season, index) => `
                                    <div
                                        class="season-panel ${index === 0 ? "active" : ""}"
                                        data-season-panel="${season.seasonNumber}"
                                    >

                                        <p class="season-count">
                                            ${season.episodes.length}
                                            ${
                                                season.episodes.length === 1
                                                    ? "episodio"
                                                    : "episodios"
                                            }
                                        </p>

                                        <div class="episodes-list">

                                            ${
                                                season.episodes
                                                    .map(ep => {

                                                        const percent =
                                                            getEpisodeProgressPercent(ep);

                                                        const hasProgress =
                                                            percent > 0;

                                                        return `
                                                            <div
                                                                class="episode"
                                                                data-video="${ep.video}"
                                                                data-id="${ep.id}"
                                                                data-title="${ep.title}"
                                                                data-season="${season.seasonNumber}"
                                                                data-episode="${ep.episodeNumber}"
                                                            >

                                                                <div class="thumb-container">

                                                                    <img
                                                                        src="${ep.thumbnail}"
                                                                        class="thumb"
                                                                        alt="${ep.title}"
                                                                    />

                                                                    <span class="episode-number">
                                                                        Ep. ${ep.episodeNumber}
                                                                    </span>

                                                                </div>

                                                                <div class="episode-info">

                                                                    <span class="episode-title">
                                                                        ${ep.title}
                                                                    </span>

                                                                    <span class="episode-meta">
                                                                        Episodio ${ep.episodeNumber}
                                                                    </span>

                                                                </div>

                                                                <div class="episode-play">
                                                                    ▶
                                                                </div>

                                                                ${
                                                                    hasProgress
                                                                        ? `
                                                                            <div
                                                                                class="episode-progress"
                                                                                style="width: ${percent}%"
                                                                            ></div>
                                                                        `
                                                                        : ""
                                                                }

                                                            </div>
                                                        `;
                                                    })
                                                    .join("")
                                            }

                                        </div>

                                    </div>
                                `)
                                .join("")
                        }

                    </section>
                `
                : ""
        }

    </div>
`;


/* =========================================================
   BOTÓN PRINCIPAL
========================================================= */

document
    .getElementById("playBtn")
    .addEventListener("click", () => {

        if (item.type === "movie") {
            playVideo(
                item.video,
                item.id,
                item.logo
            );

            return;
        }

        const episode = getResumeEpisode();

        if (!episode) {
            return;
        }

        playVideo(
            episode.video,
            episode.id,
            item.logo,
            {
                title: episode.title,
                season: episode.seasonNumber,
                episode: episode.episodeNumber
            },
            episode.timestamps
        );
    });


/* =========================================================
   SELECCIÓN DE TEMPORADAS
========================================================= */

document
    .querySelectorAll(".season-tab")
    .forEach(tab => {

        tab.addEventListener("click", () => {

            const seasonNumber =
                tab.dataset.season;

            document
                .querySelectorAll(".season-tab")
                .forEach(button => {
                    button.classList.remove("active");
                });

            document
                .querySelectorAll(".season-panel")
                .forEach(panel => {
                    panel.classList.remove("active");
                });

            tab.classList.add("active");

            const panel =
                document.querySelector(
                    `[data-season-panel="${seasonNumber}"]`
                );

            if (panel) {
                panel.classList.add("active");
            }
        });
    });


/* =========================================================
   SELECCIÓN DE EPISODIOS
========================================================= */

document
    .querySelectorAll(".episode[data-video]")
    .forEach(episodeElement => {

        episodeElement.addEventListener("click", () => {

            const episodeId =
                episodeElement.dataset.id;

            const episode =
                findEpisodeById(episodeId);

            if (!episode) {
                return;
            }

            playVideo(
                episode.video,
                episode.id,
                item.logo,
                {
                    title: episode.title,
                    season: episode.seasonNumber,
                    episode: episode.episodeNumber
                },
                episode.timestamps
            );
        });
    });


/* =========================================================
   REPRODUCCIÓN
========================================================= */

function playVideo(
    src,
    videoId,
    logo,
    meta = {},
    timestamps = {}
) {

    /*
     * Si el capítulo ya tiene progreso,
     * lo conservamos.
     *
     * Si nunca se ha iniciado,
     * usamos recommendedStart.
     */
    if (userId) {

        if (!progress[userId]) {
            progress[userId] = {};
        }

        const hasExistingProgress =
            Object.prototype.hasOwnProperty.call(
                progress[userId],
                videoId
            );

        if (!hasExistingProgress) {

            progress[userId][videoId] =
                Number(
                    timestamps?.recommendedStart
                ) || 0;

            localStorage.setItem(
                "progress",
                JSON.stringify(progress)
            );
        }
    }

    localStorage.setItem(
        "video",
        src
    );

    localStorage.setItem(
        "currentVideoId",
        videoId
    );

    if (logo) {
        localStorage.setItem(
            "currentLogo",
            logo
        );
    }

    localStorage.setItem(
        "currentMeta",
        JSON.stringify(meta)
    );

    window.location.href =
        "../player/player.html";
}