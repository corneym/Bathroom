
"use strict";

let photos = [];
let dates = [];
let currentIndex = 0;

let currentView = "daily";
let selectedWall = 1;
let selectedDate = null;
let slideshowTimer = null;
let preloadedImages = [];

const dateSelect = document.getElementById("date-select");
const status = document.getElementById("progress-status");

const firstButton = document.getElementById("first-day");
const previousButton = document.getElementById("previous-day");
const nextButton = document.getElementById("next-day");
const latestButton = document.getElementById("latest-day");

const dailyButton = document.getElementById("daily-view");
const wallButton = document.getElementById("wall-view");
const wallNavigation = document.getElementById("wall-navigation");
const photoGrid = document.getElementById("photo-grid");

const wallButtons = wallNavigation.querySelectorAll("[data-wall]");
const slideshowControls = document.getElementById("slideshow-controls");
const playButton = document.getElementById("play-slideshow");
const stopButton = document.getElementById("stop-slideshow");
const speedSelect = document.getElementById("slideshow-speed");
const loopCheckbox = document.getElementById("slideshow-loop");

const compareButton = document.getElementById("compare-view");
const comparisonView = document.getElementById("comparison-view");
const comparisonStatus = document.getElementById("comparison-status");

const beforeDate = document.getElementById("before-date");
const afterDate = document.getElementById("after-date");

const dateNavigation = document.querySelector(".date-navigation");

let comparisonPhotos = [];

// Load photograph index

async function initialise() {

    try {

        const response = await fetch("photos.json", {
            cache: "no-cache"
        });

        if (!response.ok) {
            throw new Error("Photograph index unavailable");
        }

        const data = await response.json();

        photos = data.photos;

        setView("daily");

    } catch (error) {

        console.error(error);

        showDate(-1);

        status.textContent =
            "Unable to load the photograph index.";
    }
}


// Set viewing mode

function setView(view) {

    pauseSlideshow();

    currentView = view;

    dailyButton.classList.toggle("active", view === "daily");
    wallButton.classList.toggle("active", view === "wall");
    compareButton.classList.toggle("active", view === "compare");

    wallNavigation.hidden = view === "daily";
    slideshowControls.hidden = view !== "wall";

    dateNavigation.hidden = view === "compare";
    status.hidden = view === "compare";
    photoGrid.hidden = view === "compare";
    comparisonView.hidden = view !== "compare";

    if (view === "compare") {

        preloadedImages = [];

        initialiseComparison();

        return;
    }

    photoGrid.classList.toggle(
        "single-wall", view === "wall"
    );

    for (let wall = 1; wall <= 4; wall++) {

        const article = document
            .getElementById("wall" + wall)
            .closest("article");

        article.hidden =
            view === "wall" && wall !== selectedWall;
    }

    rebuildDates();
    preloadPhotographs();
}

// Select individual wall

function selectWall(wall) {

    selectedWall = wall;

    wallButtons.forEach(button => {

        button.classList.toggle(
            "active",
            Number(button.dataset.wall) === wall
        );
    });

    if (currentView === "compare") {

        initialiseComparison();

    } else {

        selectedDate = null;

        setView("wall");
    }
}

// Rebuild available dates

function rebuildDates() {

    const previousDate = selectedDate;

    const availablePhotos = currentView === "wall"
        ? photos.filter(photo => photo.wall === selectedWall)
        : photos;

    dates = [...new Set(
        availablePhotos.map(photo => photo.date)
    )].sort();

    dateSelect.replaceChildren();

    dates.forEach((date, index) => {

        const option = document.createElement("option");

        option.value = index;
        option.textContent = formatDate(date);

        dateSelect.appendChild(option);
    });

    let index = 0;

    if (previousDate && dates.length > 0) {

        index = dates.indexOf(previousDate);

        if (index === -1) {

            index = 0;

            for (let i = 0; i < dates.length; i++) {

                if (dates[i] <= previousDate) {
                    index = i;
                } else {
                    break;
                }
            }
        }
    }

    showDate(index);
}


// Format date for display

function formatDate(date) {

    return new Date(date + "T12:00:00")
        .toLocaleDateString("en-AU", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}


// Display selected date

function showDate(index) {

    if (dates.length === 0) {

        currentIndex = 0;

        status.textContent = currentView === "wall"
            ? `No photographs available for Wall ${selectedWall}.`
            : "No photographs available.";

        for (let wall = 1; wall <= 4; wall++) {
            showPlaceholder(wall);
        }

        updateNavigation();

        return;
    }

    currentIndex = Math.max(
        0, Math.min(index, dates.length - 1)
    );

    selectedDate = dates[currentIndex];

    dateSelect.value = currentIndex;

    for (let wall = 1; wall <= 4; wall++) {

        if (currentView === "wall" && wall !== selectedWall) {
            continue;
        }

        const wallPhotos = photos.filter(photo =>
            photo.date === selectedDate &&
            photo.wall === wall
        ).sort((a, b) =>
            a.time.localeCompare(b.time)
        );

        displayWall(wall, wallPhotos);
    }

    if (currentView === "wall") {

        status.textContent =
            `Wall ${selectedWall} — Photograph ${currentIndex + 1} of ${dates.length}`;

    } else {

        status.textContent =
            `Day ${currentIndex + 1} of ${dates.length} recorded days`;
    }

    updateNavigation();
}


// Display photographs for a wall

function displayWall(wall, wallPhotos) {

    const container = document.getElementById("wall" + wall);

    container.replaceChildren();

    if (wallPhotos.length === 0) {

        showPlaceholder(wall);

        return;
    }

    wallPhotos.forEach(photo => {

        const figure = document.createElement("figure");
        const link = document.createElement("a");
        const image = document.createElement("img");
        const caption = document.createElement("figcaption");

        link.href = photo.src;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        image.src = photo.src;
        image.alt = `Wall ${wall} – ${photo.date} ${photo.time}`;
        image.loading = "lazy";

        caption.textContent =
            photo.capture_date && photo.capture_date !== photo.date
                ? `Taken ${formatDate(photo.capture_date)}, ${photo.time}`
                : photo.time;

        link.appendChild(image);

        figure.appendChild(link);
        figure.appendChild(caption);

        container.appendChild(figure);
    });
}


// Display missing photograph placeholder

function showPlaceholder(wall) {

    const container = document.getElementById("wall" + wall);
    const placeholder = document.createElement("div");

    placeholder.className = "placeholder";
    placeholder.textContent = "No photograph available";

    container.replaceChildren(placeholder);
}


// Update navigation buttons

function updateNavigation() {

    const noDates = dates.length === 0;
    const atFirst = currentIndex === 0;
    const atLast = currentIndex >= dates.length - 1;

    firstButton.disabled = noDates || atFirst;
    previousButton.disabled = noDates || atFirst;
    nextButton.disabled = noDates || atLast;
    latestButton.disabled = noDates || atLast;

    dateSelect.disabled = noDates;
	
	updateSlideshowControls();
}


// Viewing mode events

// Initialise comparison view

function initialiseComparison() {

    comparisonPhotos = photos
        .filter(photo => photo.wall === selectedWall)
        .sort((a, b) => a.date.localeCompare(b.date));

    beforeDate.replaceChildren();
    afterDate.replaceChildren();

    comparisonPhotos.forEach((photo, index) => {

        const option = document.createElement("option");

        option.value = index;
        option.textContent = formatDate(photo.date);

        beforeDate.appendChild(option);
        afterDate.appendChild(option.cloneNode(true));
    });

    const noPhotos = comparisonPhotos.length === 0;

    beforeDate.disabled = noPhotos;
    afterDate.disabled = noPhotos;

    beforeDate.selectedIndex = noPhotos ? -1 : 0;

    afterDate.selectedIndex =
        comparisonPhotos.length - 1;

    displayComparison();
}


// Display selected comparison photographs

function displayComparison() {

    if (comparisonPhotos.length === 0) {

        displayComparisonPhoto("before-photo", null);
        displayComparisonPhoto("after-photo", null);

        comparisonStatus.textContent =
            `No photographs available for Wall ${selectedWall}.`;

        return;
    }

    const before = comparisonPhotos[beforeDate.selectedIndex];
    const after = comparisonPhotos[afterDate.selectedIndex];

    displayComparisonPhoto("before-photo", before);
    displayComparisonPhoto("after-photo", after);

    const beforeTime = Date.parse(before.date);
    const afterTime = Date.parse(after.date);

    const days = Math.round(
        (afterTime - beforeTime) / 86400000
    );

    if (days < 0) {

        comparisonStatus.textContent =
            `Wall ${selectedWall} — Before date is later than After date.`;

    } else {

        comparisonStatus.textContent =
            `Wall ${selectedWall} — ${days} ${days === 1 ? "day" : "days"} between photographs`;
    }
}


// Display an individual comparison photograph

function displayComparisonPhoto(containerId, photo) {

    const container = document.getElementById(containerId);

    container.replaceChildren();

    if (!photo) {

        const placeholder = document.createElement("div");

        placeholder.className = "placeholder";
        placeholder.style.height = "45vh";
        placeholder.textContent = "No photograph available";

        container.appendChild(placeholder);

        return;
    }

    const figure = document.createElement("figure");
    const link = document.createElement("a");
    const image = document.createElement("img");
    const caption = document.createElement("figcaption");

    link.href = photo.src;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    image.src = photo.src;
    image.alt = `Wall ${photo.wall} – ${photo.date}`;

    caption.textContent =
        photo.capture_date && photo.capture_date !== photo.date
            ? `Taken ${formatDate(photo.capture_date)}, ${photo.time}`
            : photo.time;

    link.appendChild(image);

    figure.appendChild(link);
    figure.appendChild(caption);

    container.appendChild(figure);
}


// Comparison events

compareButton.addEventListener("click", () => {

    setView("compare");
});

beforeDate.addEventListener("change", displayComparison);

afterDate.addEventListener("change", displayComparison);


// Preload photographs for the selected wall

function preloadPhotographs() {

    preloadedImages = [];

    if (currentView !== "wall") {
        return;
    }

    photos
        .filter(photo => photo.wall === selectedWall)
        .forEach(photo => {

            const image = new Image();

            image.src = photo.src;

            preloadedImages.push(image);
        });
}


// Start or resume slideshow

function playSlideshow() {

    if (currentView !== "wall" || dates.length < 2) {
        return;
    }

    if (slideshowTimer !== null) {
        return;
    }

    if (currentIndex === dates.length - 1) {
        showDate(0);
    }

    slideshowTimer = setInterval(
        advanceSlideshow,
        Number(speedSelect.value)
    );

    updateSlideshowControls();
}


// Advance to next photograph

function advanceSlideshow() {

    if (currentIndex < dates.length - 1) {

        showDate(currentIndex + 1);

        if (currentIndex === dates.length - 1 &&
            !loopCheckbox.checked) {

            pauseSlideshow();
        }

    } else if (loopCheckbox.checked) {

        showDate(0);

    } else {

        pauseSlideshow();
    }
}


// Pause slideshow

function pauseSlideshow() {

    if (slideshowTimer !== null) {

        clearInterval(slideshowTimer);

        slideshowTimer = null;
    }

    updateSlideshowControls();
}


// Stop slideshow and return to beginning

function stopSlideshow() {

    pauseSlideshow();

    showDate(0);
}


// Update slideshow controls

function updateSlideshowControls() {

    const playing = slideshowTimer !== null;

    playButton.textContent = playing
        ? "❚❚ Pause"
        : "▶ Play";

    playButton.disabled =
        currentView !== "wall" || dates.length < 2;

    stopButton.disabled =
        dates.length === 0 ||
        (!playing && currentIndex === 0);
}


// Slideshow events

playButton.addEventListener("click", () => {

    if (slideshowTimer === null) {
        playSlideshow();
    } else {
        pauseSlideshow();
    }
});

stopButton.addEventListener("click", stopSlideshow);

speedSelect.addEventListener("change", () => {

    if (slideshowTimer !== null) {

        clearInterval(slideshowTimer);

        slideshowTimer = setInterval(
            advanceSlideshow,
            Number(speedSelect.value)
        );
    }
});



dailyButton.addEventListener("click", () => {
    setView("daily");
});

wallButton.addEventListener("click", () => {
    selectedDate = null;
    setView("wall");
});

wallButtons.forEach(button => {

    button.addEventListener("click", () => {

        selectWall(Number(button.dataset.wall));
    });
});


// Date navigation events

firstButton.addEventListener("click", () => {
    showDate(0);
});

previousButton.addEventListener("click", () => {
    showDate(currentIndex - 1);
});

nextButton.addEventListener("click", () => {
    showDate(currentIndex + 1);
});

latestButton.addEventListener("click", () => {
    showDate(dates.length - 1);
});

dateSelect.addEventListener("change", () => {
    showDate(Number(dateSelect.value));
});


// Keyboard navigation

document.addEventListener("keydown", event => {
	if (currentView === "compare") {
	    return;
	}

    if (event.target.matches("select, input, textarea") ||
        event.target.isContentEditable) {
        return;
    }

    if (event.key === "ArrowLeft" && !previousButton.disabled) {

        event.preventDefault();

        showDate(currentIndex - 1);
    }

    if (event.key === "ArrowRight" && !nextButton.disabled) {

        event.preventDefault();

        showDate(currentIndex + 1);
    }
});


// Start application

initialise();
