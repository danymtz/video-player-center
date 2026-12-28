// ==========================================
// 1. Obtener usuario
// ==========================================

const currentUser = JSON.parse(
    localStorage.getItem("currentUser")
);

if (!currentUser) {
    window.location.href = "index.html";
}


// ==========================================
// 2. Filtrar catálogo
// ==========================================

const catalog = DATA.catalog.filter(item =>
    item.access.some(tag =>
        currentUser.access.includes(tag)
    )
);


// ==========================================
// 3. Agrupar por género
// ==========================================

const grouped = {};

catalog.forEach(item => {

    item.genres.forEach(genre => {

        if (!grouped[genre]) {
            grouped[genre] = [];
        }

        grouped[genre].push(item);
    });
});


// ==========================================
// 4. Renderizar
// ==========================================

const app = document.getElementById("app");

Object.keys(grouped).forEach(genre => {

    // --------------------------------------
    // Fila
    // --------------------------------------

    const row = document.createElement("section");

    row.classList.add("row");


    // --------------------------------------
    // Encabezado
    // --------------------------------------

    const header = document.createElement("div");

    header.classList.add("row-header");

    const title = document.createElement("h2");

    title.textContent = genre;

    header.appendChild(title);

    row.appendChild(header);


    // --------------------------------------
    // Contenedor horizontal
    // --------------------------------------

    const content = document.createElement("div");

    content.classList.add("row-content");


    // --------------------------------------
    // Tarjetas
    // --------------------------------------

    grouped[genre].forEach(item => {

        const card = document.createElement("div");

        card.classList.add("card");

        card.dataset.id = item.id;


        // Imagen
        const image = document.createElement("img");

        image.src = item.cover;

        image.alt = item.title || "";

        image.loading = "lazy";

        image.draggable = false;


        card.appendChild(image);


        // ----------------------------------
        // Click
        // ----------------------------------

        card.addEventListener("click", () => {

            localStorage.setItem(
                "selectedContent",
                item.id
            );

            window.location.href =
                "../detail/detail.html";
        });


        content.appendChild(card);
    });


    // --------------------------------------
    // Agregar fila
    // --------------------------------------

    row.appendChild(content);

    app.appendChild(row);
});
