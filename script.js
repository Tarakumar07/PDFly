// ========================================
// 1. HTML ELEMENTS
// ========================================

const imageInput = document.getElementById("imageInput");
const preview = document.getElementById("preview");
const convertBtn = document.getElementById("convertBtn");

const pageSize = document.getElementById("pageSize");
const orientation = document.getElementById("orientation");

const maxPdfSize = document.getElementById("maxPdfSize");
const sizeUnit = document.getElementById("sizeUnit");
const qualityMode = document.getElementById("qualityMode");

const status = document.getElementById("status");

const uploadArea = document.getElementById("uploadArea");
const clearAllBtn = document.getElementById("clearAllBtn");
const imageCount = document.getElementById("imageCount");

const nextBtn = document.getElementById("nextBtn");

const selectedImagesSection = document.getElementById("selectedImagesSection");
const pdfSettingsSection = document.getElementById("pdfSettingsSection");

const progressContainer = document.getElementById("progressContainer");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const progressPercent = document.getElementById("progressPercent");
const progressBar = document.getElementById("progressBar");

let images = [];
let previewURLs = [];

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/bmp"
];


// ========================================
// 2. FILE VALIDATION
// ========================================

function validateImage(file) {

    if (!ALLOWED_TYPES.includes(file.type)) {
        return "Unsupported file format: " + file.name;
    }

    if (file.size > MAX_FILE_SIZE) {
        return file.name + " is larger than 20 MB.";
    }

    if (file.size === 0) {
        return file.name + " is empty.";
    }

    return null;
}


// ========================================
// 3. ADD IMAGES
// ========================================

async function addImages(selectedFiles) {

    const files = Array.from(selectedFiles);

    let added = 0;
    let rejected = [];

    for (const file of files) {

        const validationError = validateImage(file);

        if (validationError) {
            rejected.push(validationError);
            continue;
        }

        const alreadyExists = images.some(function (existing) {

            return (
                existing.name === file.name &&
                existing.size === file.size &&
                existing.lastModified === file.lastModified
            );

        });

        if (alreadyExists) {
            rejected.push(file.name + " is already selected.");
            continue;
        }

        try {

            await loadImage(file);

            images.push(file);

            added++;

        }
        catch (error) {

            rejected.push("Unable to read image: " + file.name);

        }

    }

    displayImages();

    if (rejected.length > 0) {

        alert(
            "Some files were not added:\n\n" +
            rejected.join("\n")
        );

    }

    if (added > 0) {

        status.textContent = added + " image(s) added successfully.";

        // Automatically scroll to Selected Images.
        requestAnimationFrame(function () {

            selectedImagesSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });

    }
    else if (files.length > 0 && rejected.length > 0) {

        status.textContent = "No valid new images were added.";

    }

}


// ========================================
// 4. FILE INPUT
// ========================================

imageInput.addEventListener("change", async function () {

    await addImages(imageInput.files);

    imageInput.value = "";

});


// ========================================
// 5. DRAG AND DROP
// ========================================

["dragenter", "dragover"].forEach(function (eventName) {

    uploadArea.addEventListener(eventName, function (event) {

        event.preventDefault();
        event.stopPropagation();

        uploadArea.classList.add("drag-over");

    });

});


["dragleave", "dragend"].forEach(function (eventName) {

    uploadArea.addEventListener(eventName, function (event) {

        event.preventDefault();
        event.stopPropagation();

        uploadArea.classList.remove("drag-over");

    });

});


uploadArea.addEventListener("drop", async function (event) {

    event.preventDefault();
    event.stopPropagation();

    uploadArea.classList.remove("drag-over");

    const files = event.dataTransfer.files;

    await addImages(files);

});


// ========================================
// 6. DISPLAY IMAGES
// ========================================

function displayImages() {

    previewURLs.forEach(function (url) {

        URL.revokeObjectURL(url);

    });

    previewURLs = [];

    preview.innerHTML = "";

    images.forEach(function (file, index) {

        const card = document.createElement("div");

        card.className = "image-card";


        const img = document.createElement("img");

        const imageURL = URL.createObjectURL(file);

        previewURLs.push(imageURL);

        img.src = imageURL;

        img.alt = file.name;


        const fileName = document.createElement("p");

        fileName.textContent = file.name;


        const upBtn = document.createElement("button");

        upBtn.textContent = "Move Up";

        upBtn.type = "button";

        upBtn.disabled = index === 0;

        upBtn.addEventListener("click", function () {

            moveImage(index, -1);

        });


        const downBtn = document.createElement("button");

        downBtn.textContent = "Move Down";

        downBtn.type = "button";

        downBtn.disabled = index === images.length - 1;

        downBtn.addEventListener("click", function () {

            moveImage(index, 1);

        });


        const removeBtn = document.createElement("button");

        removeBtn.textContent = "Remove";

        removeBtn.type = "button";

        removeBtn.addEventListener("click", function () {

            images.splice(index, 1);

            displayImages();

            status.textContent = "Image removed.";

        });


        card.appendChild(img);

        card.appendChild(fileName);

        card.appendChild(upBtn);

        card.appendChild(downBtn);

        card.appendChild(removeBtn);

        preview.appendChild(card);

    });


    convertBtn.disabled = images.length === 0;

    clearAllBtn.disabled = images.length === 0;

    nextBtn.disabled = images.length === 0;

    imageCount.textContent = images.length === 0
        ? "No images selected"
        : images.length + " image(s) selected";

}


// ========================================
// 7. NEXT BUTTON
// ========================================

nextBtn.addEventListener("click", function () {

    if (images.length === 0) {
        return;
    }

    pdfSettingsSection.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

});


// ========================================
// 8. CLEAR ALL IMAGES
// ========================================

clearAllBtn.addEventListener("click", function () {

    if (images.length === 0) {
        return;
    }

    const answer = confirm(
        "Are you sure you want to remove all selected images?"
    );

    if (!answer) {
        return;
    }

    images = [];

    displayImages();

    status.textContent = "All images removed.";

});


// ========================================
// 9. MOVE IMAGE
// ========================================

function moveImage(index, direction) {

    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= images.length) {
        return;
    }

    const temp = images[index];

    images[index] = images[newIndex];

    images[newIndex] = temp;

    displayImages();

}


// ========================================
// 10. LOAD IMAGE
// ========================================

function loadImage(file) {

    return new Promise(function (resolve, reject) {

        const img = new Image();

        const url = URL.createObjectURL(file);

        img.onload = function () {

            URL.revokeObjectURL(url);

            resolve(img);

        };

        img.onerror = function () {

            URL.revokeObjectURL(url);

            reject(new Error("Image loading failed: " + file.name));

        };

        img.src = url;

    });

}


// ========================================
// 11. PROGRESS INDICATOR
// ========================================

function updateProgress(percent, message) {

    const value = Math.max(0, Math.min(100, percent));

    progressContainer.hidden = false;

    progressFill.style.width = value + "%";

    progressText.textContent = message;

    progressPercent.textContent = Math.round(value) + "%";

    progressBar.setAttribute("aria-valuenow", Math.round(value));

}


function hideProgress() {

    progressContainer.hidden = true;

    progressFill.style.width = "0%";

    progressPercent.textContent = "0%";

}


// ========================================
// 12. QUALITY SETTINGS
// ========================================

function getQualitySettings() {

    if (qualityMode.value === "high") {

        return {
            dimension: 2400,
            quality: 0.90
        };

    }

    if (qualityMode.value === "small") {

        return {
            dimension: 1000,
            quality: 0.50
        };

    }

    return {
        dimension: 1600,
        quality: 0.75
    };

}


// ========================================
// 13. COMPRESS IMAGE
// ========================================

function compressImage(img, maxDimension, quality) {

    const canvas = document.createElement("canvas");

    const scale = Math.min(
        1,
        maxDimension / Math.max(img.width, img.height)
    );

    canvas.width = Math.max(1, Math.round(img.width * scale));

    canvas.height = Math.max(1, Math.round(img.height * scale));

    const ctx = canvas.getContext("2d");

    ctx.drawImage(
        img,
        0,
        0,
        canvas.width,
        canvas.height
    );

    return canvas.toDataURL("image/jpeg", quality);

}


// ========================================
// 14. CREATE PDF
// ========================================

async function createPDF(loadedImages, maxDimension, quality, progressCallback) {

    if (!window.jspdf) {

        throw new Error("jsPDF library not loaded.");

    }

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF({

        orientation: orientation.value,

        unit: "mm",

        format: pageSize.value

    });


    for (let i = 0; i < loadedImages.length; i++) {

        if (i > 0) {
            pdf.addPage();
        }

        const img = loadedImages[i];

        const compressedImage = compressImage(
            img,
            maxDimension,
            quality
        );

        const pageWidth = pdf.internal.pageSize.getWidth();

        const pageHeight = pdf.internal.pageSize.getHeight();

        const margin = 10;

        const availableWidth = pageWidth - margin * 2;

        const availableHeight = pageHeight - margin * 2;

        const ratio = img.width / img.height;

        let width = availableWidth;

        let height = width / ratio;

        if (height > availableHeight) {

            height = availableHeight;

            width = height * ratio;

        }

        const x = (pageWidth - width) / 2;

        const y = (pageHeight - height) / 2;

        pdf.addImage(
            compressedImage,
            "JPEG",
            x,
            y,
            width,
            height
        );


        if (progressCallback) {

            progressCallback(i + 1, loadedImages.length);

        }

        await new Promise(resolve => setTimeout(resolve, 0));

    }

    return pdf;

}


// ========================================
// 15. PDF SIZE
// ========================================

function getPDFSize(pdf) {

    return pdf.output("blob").size;

}


// ========================================
// 16. INDEXEDDB
// ========================================

function openDB() {

    return new Promise(function (resolve, reject) {

        const request = indexedDB.open("pdfConverterDB", 1);

        request.onupgradeneeded = function (event) {

            const db = event.target.result;

            if (!db.objectStoreNames.contains("pdfFiles")) {

                db.createObjectStore("pdfFiles", {
                    keyPath: "id"
                });

            }

        };

        request.onsuccess = function () {

            resolve(request.result);

        };

        request.onerror = function () {

            reject(request.error);

        };

    });

}


// ========================================
// 17. SAVE PDF
// ========================================

async function savePDFAndOpenPage(pdf) {

    const blob = pdf.output("blob");

    const db = await openDB();

    await new Promise(function (resolve, reject) {

        const transaction = db.transaction(
            "pdfFiles",
            "readwrite"
        );

        const store = transaction.objectStore("pdfFiles");

        store.put({

            id: "currentPDF",

            blob: blob,

            fileName: "my-images",

            sourceImages: images.slice(),

            pageSize: pageSize.value,

            orientation: orientation.value

        });

        transaction.oncomplete = resolve;

        transaction.onerror = function () {

            reject(transaction.error);

        };

        transaction.onabort = function () {

            reject(transaction.error);

        };

    });

    db.close();

    window.location.href = "download.html";

}


// ========================================
// 18. CONVERT PDF
// ========================================

convertBtn.addEventListener("click", async function () {

    if (images.length === 0) {

        alert("Please select images first.");

        return;

    }

    let targetSize = null;

    if (maxPdfSize.value.trim() !== "") {

        targetSize = Number(maxPdfSize.value);

        if (!Number.isFinite(targetSize) || targetSize <= 0) {

            alert("Enter a valid PDF size.");

            return;

        }

        targetSize *= sizeUnit.value === "MB"
            ? 1024 * 1024
            : 1024;

    }


    convertBtn.disabled = true;

    clearAllBtn.disabled = true;

    nextBtn.disabled = true;

    imageInput.disabled = true;

    status.textContent = "Starting PDF conversion...";


    try {

        updateProgress(5, "Loading images...");

        const loadedImages = [];

        for (let i = 0; i < images.length; i++) {

            const loadedImage = await loadImage(images[i]);

            loadedImages.push(loadedImage);

            const progress = 5 + ((i + 1) / images.length) * 15;

            updateProgress(
                progress,
                "Loading images: " + (i + 1) + "/" + images.length
            );

        }


        const settings = getQualitySettings();

        let bestPDF = null;


        // NO MAXIMUM SIZE

        if (targetSize === null) {

            updateProgress(25, "Creating your PDF...");

            bestPDF = await createPDF(
                loadedImages,
                settings.dimension,
                settings.quality,
                function (completed, total) {

                    const progress = 25 + (completed / total) * 65;

                    updateProgress(
                        progress,
                        "Creating PDF: " + completed + "/" + total
                    );

                }
            );

        }


        // CUSTOM MAXIMUM SIZE

        else {

            let low = 0.15;

            let high = 1;

            let smallestSize = Infinity;

            let achieved = false;

            bestPDF = null;


            for (let i = 0; i < 9; i++) {

                updateProgress(
                    25 + (i / 9) * 65,
                    "Optimizing PDF: " + (i + 1) + "/9"
                );

                const middle = (low + high) / 2;

                const dimension = Math.max(
                    400,
                    Math.round(settings.dimension * middle)
                );

                const quality = Math.max(
                    0.15,
                    settings.quality * middle
                );

                const testPDF = await createPDF(
                    loadedImages,
                    dimension,
                    quality,
                    function (completed, total) {

                        const progress =
                            25 +
                            ((i + completed / total) / 9) * 65;

                        updateProgress(
                            progress,
                            "Optimizing PDF: " + (i + 1) + "/9"
                        );

                    }
                );

                const size = getPDFSize(testPDF);


                if (size < smallestSize) {

                    smallestSize = size;

                    bestPDF = testPDF;

                }


                if (size <= targetSize) {

                    achieved = true;

                    low = middle;

                }
                else {

                    high = middle;

                }

            }


            if (!achieved) {

                updateProgress(90, "Target size could not be achieved.");

                alert(
                    "Warning!\n\n" +
                    "Target size could not be achieved.\n\n" +
                    "Target: " +
                    (targetSize / 1024).toFixed(2) +
                    " KB\n" +
                    "Smallest generated PDF: " +
                    (smallestSize / 1024).toFixed(2) +
                    " KB"
                );


                const answer = confirm(
                    "Do you want to continue to the download page with the best available PDF?"
                );


                if (!answer) {

                    status.textContent = "Conversion cancelled.";

                    hideProgress();

                    return;

                }

            }

        }


        updateProgress(95, "Saving PDF...");

        await savePDFAndOpenPage(bestPDF);

    }

    catch (error) {

        console.error(error);

        alert("PDF creation failed. Please try again.");

        status.textContent = "Error: " + error.message;

        hideProgress();

    }

    finally {

        convertBtn.disabled = images.length === 0;

        clearAllBtn.disabled = images.length === 0;

        nextBtn.disabled = images.length === 0;

        imageInput.disabled = false;

    }

});


// ========================================
// 19. CLEANUP
// ========================================

window.addEventListener("beforeunload", function () {

    previewURLs.forEach(function (url) {

        URL.revokeObjectURL(url);

    });

});