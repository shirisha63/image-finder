// ======================================
// IMAGEFINDER - OPENVERSE API
// No API key required for basic searches
// ======================================

const API_URL = "https://api.openverse.org/v1/images/";

// HTML Elements

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");

const gallery = document.getElementById("imageGallery");
const loading = document.getElementById("loading");

const errorMessage = document.getElementById("errorMessage");
const resultTitle = document.getElementById("resultTitle");
const resultCount = document.getElementById("resultCount");

const loadMore = document.getElementById("loadMore");

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");
const imagePhotographer = document.getElementById("imagePhotographer");
const downloadLink = document.getElementById("downloadLink");

const closeLightbox = document.getElementById("closeLightbox");
const prevImage = document.getElementById("prevImage");
const nextImage = document.getElementById("nextImage");

// Global Variables

let currentQuery = "";
let currentPage = 1;
let currentImages = [];
let selectedIndex = 0;
let totalPages = 1;
let controller = null;


// ======================================
// DEBOUNCE FUNCTION
// ======================================

function debounce(func, delay) {

    let timer;

    return function (...args) {

        clearTimeout(timer);

        timer = setTimeout(() => {
            func.apply(this, args);
        }, delay);

    };

}


// ======================================
// SEARCH IMAGES
// ======================================

async function searchImages(query, page = 1) {

    if (!query.trim()) return;

    // Cancel previous request

    if (controller) {
        controller.abort();
    }

    controller = new AbortController();

    const currentController = controller;

    loading.style.display = "block";
    errorMessage.textContent = "";
    loadMore.style.display = "none";

    if (page === 1) {

        gallery.innerHTML = "";
        currentImages = [];

        resultCount.textContent = "";

    }

    try {
// Improve search keywords for popular categories

const searchTerms = {
    animals: "animal,animals,wildlife,mammal,bird,pet",
    nature: "nature,forest,trees,landscape",
    flowers: "flower,flowers,blossom,rose",
    technology: "technology,computer,electronics",
    travel: "travel,tourism,landscape"
};

const keyword = query.toLowerCase().trim();

const tags = searchTerms[keyword] || query;

const params = new URLSearchParams({
    tags: tags,
    category: "photograph",
    page: page,
    page_size: 15,
    mature: false
});

        const response = await fetch(
            `${API_URL}?${params.toString()}`,
            {
                signal: currentController.signal
            }
        );

        if (!response.ok) {

            if (response.status === 403) {
                throw new Error("Access denied. Please try again later.");
            }

            if (response.status === 429) {
                throw new Error("Too many requests. Please wait a moment.");
            }

            throw new Error(
                `Image API Error: ${response.status}`
            );

        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {

            if (page === 1) {

                errorMessage.textContent =
                    "No images found. Try another keyword.";

                resultTitle.textContent =
                    `Results for "${query}"`;

            }

            return;

        }

        // Store images

        currentImages.push(...data.results);

        displayImages(data.results);

        currentQuery = query;
        currentPage = page;
        totalPages = data.page_count || 1;

        resultTitle.textContent =
            `Results for "${query}"`;

        resultCount.textContent =
            `${currentImages.length} images displayed`;

        // Load More Button

        if (currentPage < totalPages) {

            loadMore.style.display = "block";

        }

    }

    catch (error) {

        if (error.name !== "AbortError") {

            console.error("Image Search Error:", error);

            errorMessage.textContent =
                error.message || "Unable to fetch images.";

        }

    }

    finally {

        if (controller === currentController) {

            loading.style.display = "none";

        }

    }

}


// ======================================
// DISPLAY IMAGES
// ======================================

function displayImages(images) {

    images.forEach((photo) => {

        const card = document.createElement("div");

        card.className = "image-card";

        const img = document.createElement("img");

        img.src = photo.thumbnail || photo.url;

        img.alt = photo.title || "Openverse Image";

        img.loading = "lazy";

        const details = document.createElement("div");

        details.className = "image-details";

        const creator = document.createElement("p");

        creator.textContent =
            photo.creator || "Unknown Creator";

        const viewText = document.createElement("span");

        viewText.textContent = "View Image ↗";

        details.append(creator, viewText);

        card.append(img, details);

        card.addEventListener("click", () => {

            openLightbox(photo);

        });

        gallery.appendChild(card);

    });

}


// ======================================
// SEARCH FORM
// ======================================

searchForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const query = searchInput.value.trim();

    if (query.length < 2) {

        errorMessage.textContent =
            "Please enter at least 2 characters.";

        return;

    }

    searchImages(query, 1);

});


// ======================================
// DEBOUNCED SEARCH
// ======================================

const debouncedSearch = debounce(() => {

    const query = searchInput.value.trim();

    if (query.length >= 2) {

        searchImages(query, 1);

    }

}, 600);

searchInput.addEventListener("input", debouncedSearch);


// ======================================
// POPULAR SEARCH SUGGESTIONS
// ======================================

document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", () => {

        const query = button.textContent.trim();

        searchInput.value = query;

        searchImages(query, 1);

    });

});


// ======================================
// LOAD MORE IMAGES
// ======================================

loadMore.addEventListener("click", () => {

    if (currentQuery && currentPage < totalPages) {

        searchImages(currentQuery, currentPage + 1);

    }

});


// ======================================
// OPEN LIGHTBOX
// ======================================

function openLightbox(photo) {

    selectedIndex = currentImages.findIndex(
        image => image.id === photo.id
    );

    showLightboxImage();

    lightbox.classList.add("active");

    document.body.style.overflow = "hidden";

}


// ======================================
// DISPLAY SELECTED IMAGE
// ======================================

function showLightboxImage() {

    const photo = currentImages[selectedIndex];

    if (!photo) return;

    lightboxImage.src = photo.url;

    lightboxImage.alt =
        photo.title || "Selected Image";

    imagePhotographer.textContent =
        `Creator: ${photo.creator || "Unknown"} | License: ${photo.license || "See source"}`;

    downloadLink.href = photo.foreign_landing_url || photo.url;

    downloadLink.textContent = "View Original Image";

    downloadLink.target = "_blank";

    downloadLink.rel = "noopener noreferrer";

}


// ======================================
// CLOSE LIGHTBOX
// ======================================

function closeModal() {

    lightbox.classList.remove("active");

    lightboxImage.src = "";

    document.body.style.overflow = "";

}

closeLightbox.addEventListener("click", closeModal);


// ======================================
// PREVIOUS IMAGE
// ======================================

prevImage.addEventListener("click", () => {

    if (selectedIndex > 0) {

        selectedIndex--;

        showLightboxImage();

    }

});


// ======================================
// NEXT IMAGE
// ======================================

nextImage.addEventListener("click", () => {

    if (selectedIndex < currentImages.length - 1) {

        selectedIndex++;

        showLightboxImage();

    }

});


// ======================================
// CLOSE ON BACKGROUND CLICK
// ======================================

lightbox.addEventListener("click", (event) => {

    if (event.target === lightbox) {

        closeModal();

    }

});


// ======================================
// KEYBOARD CONTROLS
// ======================================

document.addEventListener("keydown", (event) => {

    if (!lightbox.classList.contains("active")) return;

    if (event.key === "Escape") {

        closeModal();

    }

    if (event.key === "ArrowRight") {

        nextImage.click();

    }

    if (event.key === "ArrowLeft") {

        prevImage.click();

    }

});


// ======================================
// INITIAL IMAGE SEARCH
// ======================================

searchInput.value = "Nature";

currentQuery = "Nature";

searchImages("Nature", 1);