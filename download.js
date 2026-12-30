// ?variant="standard" title="Complete download.js replacement" id="73192"}
// ```javascript
// ========================================
// 1. HTML ELEMENTS
// ========================================

const pdfCanvasContainer =
    document.getElementById("pdfCanvasContainer");

const previewMessage =
    document.getElementById("previewMessage");

const fileInfo =
    document.getElementById("fileInfo");

const fileNameInput =
    document.getElementById("fileName");

const fileNameDisplay =
    document.getElementById("fileNameDisplay");

const renameBtn =
    document.getElementById("renameBtn");

const compressBtn =
    document.getElementById("compressBtn");

const downloadBtn =
    document.getElementById("downloadBtn");

const backBtn =
    document.getElementById("backBtn");

const compressionLevel =
    document.getElementById("compressionLevel");

const pageList =
    document.getElementById("pageList");

const applyChangesBtn =
    document.getElementById("applyChangesBtn");

const status =
    document.getElementById("status");

let currentPDF = null;


// ========================================
// 2. PDF.JS CONFIGURATION
// ========================================

if (window.pdfjsLib) {

    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

}


// ========================================
// 3. DATABASE
// ========================================

function openDB() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(
            "pdfConverterDB",
            1
        );

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };

    });

}


// ========================================
// 4. UPDATE DATABASE
// ========================================

async function updateDatabase() {

    const db = await openDB();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            "pdfFiles",
            "readwrite"
        );

        transaction
            .objectStore("pdfFiles")
            .put(currentPDF);

        transaction.oncomplete = () => {

            db.close();
            resolve();

        };

        transaction.onerror = () => {

            db.close();

            reject(
                transaction.error ||
                new Error("Database update failed.")
            );

        };

        transaction.onabort = () => {

            db.close();

            reject(
                transaction.error ||
                new Error("Database update aborted.")
            );

        };

    });

}


// ========================================
// 5. CONVERT IMAGE TO DATA URL
// ========================================

function blobToDataURL(blob) {

    return new Promise((resolve, reject) => {

        if (!(blob instanceof Blob)) {

            reject(
                new Error("Invalid image data.")
            );

            return;

        }

        const reader = new FileReader();

        reader.onload = () => {
            resolve(reader.result);
        };

        reader.onerror = () => {

            reject(
                new Error("Unable to read original image.")
            );

        };

        reader.readAsDataURL(blob);

    });

}


// ========================================
// 6. LOAD PDF
// ========================================

async function loadPDF() {

    try {

        status.textContent = "Loading PDF...";

        renameBtn.disabled = true;
        compressBtn.disabled = true;
        downloadBtn.disabled = true;
        applyChangesBtn.disabled = true;

        const db = await openDB();

        const transaction = db.transaction(
            "pdfFiles",
            "readonly"
        );

        const request = transaction
            .objectStore("pdfFiles")
            .get("currentPDF");

        request.onsuccess = async function () {

            currentPDF = request.result;

            db.close();

            if (!currentPDF || !currentPDF.blob) {

                status.textContent = "No PDF found.";

                pdfCanvasContainer.innerHTML = "";

                previewMessage.textContent =
                    "No PDF available for preview.";

                return;

            }

            try {

                // Convert original images only once.

                if (currentPDF.sourceImages) {

                    currentPDF.sourceImages =
                        await Promise.all(

                            currentPDF.sourceImages.map(image => {

                                if (typeof image === "string") {
                                    return image;
                                }

                                return blobToDataURL(image);

                            })

                        );

                }

                const savedName = localStorage.getItem(
                    "pdfly_custom_pdf_name"
                );

                if (savedName) {
                    currentPDF.fileName = savedName;
                }

                await displayPDF();

                displayPages();

                renameBtn.disabled = false;
                compressBtn.disabled = false;
                downloadBtn.disabled = false;

                status.textContent =
                    "PDF loaded successfully.";

            }

            catch (error) {

                console.error(error);

                status.textContent =
                    "Unable to load PDF: " +
                    error.message;

            }

        };

        request.onerror = function () {

            db.close();

            status.textContent =
                "Unable to load PDF.";

        };

    }

    catch (error) {

        console.error(error);

        status.textContent =
            "Error loading PDF: " +
            error.message;

    }

}


// ========================================
// 7. DISPLAY ALL PDF PAGES USING PDF.JS
// ========================================

async function displayPDF() {

    if (!currentPDF || !currentPDF.blob) {
        return;
    }

    if (!window.pdfjsLib) {

        throw new Error(
            "PDF.js library not loaded. Check your internet connection."
        );

    }

    // Find the viewer element.

    const viewer =
        document.querySelector(".pdf-viewer");

    // Make viewer scrollable on mobile and desktop.

    if (viewer) {

        viewer.style.height = "520px";
        viewer.style.overflowY = "auto";
        viewer.style.overflowX = "hidden";
        viewer.style.display = "block";

    }

    pdfCanvasContainer.innerHTML = "";

    pdfCanvasContainer.style.width = "100%";
    pdfCanvasContainer.style.display = "flex";
    pdfCanvasContainer.style.flexDirection = "column";
    pdfCanvasContainer.style.alignItems = "center";
    pdfCanvasContainer.style.gap = "18px";

    const name =
        currentPDF.fileName || "document";

    fileNameInput.value = name;

    fileNameDisplay.textContent =
        name + ".pdf";

    fileInfo.textContent =
        "PDF Size: " +
        (currentPDF.blob.size / 1024).toFixed(2) +
        " KB";

    // Read PDF data.

    const arrayBuffer =
        await currentPDF.blob.arrayBuffer();

    const pdfData =
        new Uint8Array(arrayBuffer);

    // Load PDF.

    const loadingTask =
        pdfjsLib.getDocument({
            data: pdfData
        });

    const pdfDocument =
        await loadingTask.promise;

    const totalPages =
        pdfDocument.numPages;

    if (totalPages === 0) {

        pdfCanvasContainer.textContent =
            "This PDF has no pages.";

        return;

    }

    // Display total page count.

    const pageCount =
        document.createElement("p");

    pageCount.textContent =
        "Total Pages: " + totalPages;

    pageCount.style.textAlign = "center";
    pageCount.style.fontWeight = "700";
    pageCount.style.padding = "10px";
    pageCount.style.color = "#333";

    pdfCanvasContainer.appendChild(pageCount);

    // Render every page.

    for (
        let pageNumber = 1;
        pageNumber <= totalPages;
        pageNumber++
    ) {

        status.textContent =
            "Rendering page " +
            pageNumber +
            " of " +
            totalPages +
            "...";

        const page =
            await pdfDocument.getPage(pageNumber);

        const originalViewport =
            page.getViewport({
                scale: 1
            });

        const containerWidth =
            pdfCanvasContainer.clientWidth ||
            window.innerWidth - 40;

        const scale =
            Math.min(
                1.5,
                Math.max(
                    0.5,
                    (containerWidth - 40) /
                    originalViewport.width
                )
            );

        const viewport =
            page.getViewport({
                scale: scale
            });

        // Create page wrapper.

        const pageWrapper =
            document.createElement("div");

        pageWrapper.className =
            "pdf-preview-page";

        pageWrapper.style.width = "100%";
        pageWrapper.style.maxWidth = "100%";
        pageWrapper.style.padding = "10px";
        pageWrapper.style.margin = "0 auto";
        pageWrapper.style.background = "#ffffff";
        pageWrapper.style.borderRadius = "8px";
        pageWrapper.style.boxSizing = "border-box";
        pageWrapper.style.display = "block";

        // Page number.

        const pageTitle =
            document.createElement("p");

        pageTitle.textContent =
            "Page " +
            pageNumber +
            " of " +
            totalPages;

        pageTitle.style.textAlign = "center";
        pageTitle.style.fontWeight = "600";
        pageTitle.style.marginBottom = "10px";
        pageTitle.style.color = "#333";

        // Create canvas.

        const canvas =
            document.createElement("canvas");

        const context =
            canvas.getContext("2d");

        if (!context) {

            throw new Error(
                "Unable to create PDF preview canvas."
            );

        }

        const outputScale =
            Math.min(
                window.devicePixelRatio || 1,
                2
            );

        canvas.width =
            Math.floor(
                viewport.width * outputScale
            );

        canvas.height =
            Math.floor(
                viewport.height * outputScale
            );

        canvas.style.width =
            "100%";

        canvas.style.height =
            "auto";

        canvas.style.display =
            "block";

        canvas.style.maxWidth =
            "100%";

        canvas.style.margin =
            "0 auto";

        pageWrapper.appendChild(pageTitle);

        pageWrapper.appendChild(canvas);

        pdfCanvasContainer.appendChild(pageWrapper);

        // Render current page.

        await page.render({

            canvasContext: context,

            viewport: viewport,

            transform: [
                outputScale,
                0,
                0,
                outputScale,
                0,
                0
            ]

        }).promise;

        // Allow browser to update screen.

        await new Promise(resolve => {

            requestAnimationFrame(resolve);

        });

    }

    status.textContent =
        "PDF preview loaded successfully. " +
        totalPages +
        " pages displayed.";

}


// ========================================
// 8. RENAME PDF
// ========================================

renameBtn.addEventListener(
    "click",
    function (event) {

        event.preventDefault();

        if (!currentPDF || !currentPDF.blob) {

            status.textContent =
                "No PDF loaded.";

            return;

        }

        let newName =
            fileNameInput.value.trim();

        newName =
            newName.replace(/\.pdf$/i, "");

        newName = newName
            .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
            .trim();

        if (!newName) {

            status.textContent =
                "Please enter a valid PDF name.";

            return;

        }

        try {

            localStorage.setItem(
                "pdfly_custom_pdf_name",
                newName
            );

            currentPDF.fileName =
                newName;

            fileNameInput.value =
                newName;

            fileNameDisplay.textContent =
                newName + ".pdf";

            status.textContent =
                "PDF renamed successfully.";

        }

        catch (error) {

            status.textContent =
                "Rename failed: " +
                error.message;

        }

    }
);


// ========================================
// 9. DOWNLOAD PDF
// ========================================

downloadBtn.addEventListener(
    "click",
    function (event) {

        event.preventDefault();

        if (!currentPDF || !currentPDF.blob) {

            status.textContent =
                "No PDF available.";

            return;

        }

        const savedName =
            localStorage.getItem(
                "pdfly_custom_pdf_name"
            );

        const fileName =
            savedName ||
            currentPDF.fileName ||
            "document";

        const url =
            URL.createObjectURL(
                currentPDF.blob
            );

        const link =
            document.createElement("a");

        link.href = url;

        link.download =
            fileName + ".pdf";

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 2000);

        status.textContent =
            "PDF download started.";

    }
);


// ========================================
// 10. BACK TO EDITOR
// ========================================

backBtn.addEventListener(
    "click",
    function (event) {

        event.preventDefault();

        window.location.href =
            "index.html";

    }
);


// ========================================
// 11. DISPLAY PDF PAGES
// ========================================

function displayPages() {

    pageList.innerHTML = "";

    if (
        !currentPDF.sourceImages ||
        currentPDF.sourceImages.length === 0
    ) {

        pageList.textContent =
            "Original page images are unavailable.";

        applyChangesBtn.disabled = true;

        return;

    }

    applyChangesBtn.disabled = false;

    currentPDF.sourceImages.forEach(
        (imageData, index) => {

            const card =
                document.createElement("div");

            card.className =
                "page-card";

            const img =
                document.createElement("img");

            img.src = imageData;

            img.alt =
                "Page " + (index + 1);

            const title =
                document.createElement("p");

            title.textContent =
                "Page " + (index + 1);

            // MOVE UP

            const upBtn =
                document.createElement("button");

            upBtn.type = "button";

            upBtn.textContent = "Move Up";

            upBtn.disabled =
                index === 0;

            upBtn.addEventListener(
                "click",
                function () {

                    movePage(index, -1);

                }
            );

            // MOVE DOWN

            const downBtn =
                document.createElement("button");

            downBtn.type = "button";

            downBtn.textContent = "Move Down";

            downBtn.disabled =
                index === currentPDF.sourceImages.length - 1;

            downBtn.addEventListener(
                "click",
                function () {

                    movePage(index, 1);

                }
            );

            // DELETE

            const deleteBtn =
                document.createElement("button");

            deleteBtn.type = "button";

            deleteBtn.textContent = "Delete";

            deleteBtn.className =
                "delete-btn";

            deleteBtn.addEventListener(
                "click",
                function () {

                    deletePage(index);

                }
            );

            card.appendChild(img);

            card.appendChild(title);

            card.appendChild(upBtn);

            card.appendChild(downBtn);

            card.appendChild(deleteBtn);

            pageList.appendChild(card);

        }
    );

}


// ========================================
// 12. MOVE PAGE
// ========================================

function movePage(index, direction) {

    const newIndex =
        index + direction;

    if (
        newIndex < 0 ||
        newIndex >= currentPDF.sourceImages.length
    ) {

        return;

    }

    const pages =
        currentPDF.sourceImages;

    const temp =
        pages[index];

    pages[index] =
        pages[newIndex];

    pages[newIndex] =
        temp;

    displayPages();

    status.textContent =
        "Page order changed. Click Apply Page Changes.";

}


// ========================================
// 13. DELETE PAGE
// ========================================

function deletePage(index) {

    if (currentPDF.sourceImages.length === 1) {

        alert(
            "PDF must contain at least one page."
        );

        return;

    }

    if (
        !confirm(
            "Are you sure you want to delete this page?"
        )
    ) {

        return;

    }

    currentPDF.sourceImages.splice(
        index,
        1
    );

    displayPages();

    status.textContent =
        "Page deleted. Click Apply Page Changes.";

}


// ========================================
// 14. LOAD IMAGE
// ========================================

function loadImage(imageData) {

    return new Promise((resolve, reject) => {

        const img = new Image();

        img.onload = function () {

            resolve(img);

        };

        img.onerror = function () {

            reject(
                new Error("Image loading failed.")
            );

        };

        img.src = imageData;

    });

}


// ========================================
// 15. COMPRESS IMAGE
// ========================================

function compressImage(
    img,
    dimension,
    quality
) {

    const scale = Math.min(
        1,
        dimension /
        Math.max(img.width, img.height)
    );

    const canvas =
        document.createElement("canvas");

    canvas.width = Math.max(
        1,
        Math.round(img.width * scale)
    );

    canvas.height = Math.max(
        1,
        Math.round(img.height * scale)
    );

    const ctx =
        canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.drawImage(
        img,
        0,
        0,
        canvas.width,
        canvas.height
    );

    return canvas.toDataURL(
        "image/jpeg",
        quality
    );

}


// ========================================
// 16. CREATE PDF
// ========================================

async function createPDF(
    images,
    dimension,
    quality
) {

    if (!window.jspdf) {

        throw new Error(
            "jsPDF library not loaded."
        );

    }

    const { jsPDF } =
        window.jspdf;

    const pdf =
        new jsPDF({

            orientation: currentPDF.orientation,

            unit: "mm",

            format: currentPDF.pageSize

        });

    for (
        let i = 0;
        i < images.length;
        i++
    ) {

        if (i > 0) {

            pdf.addPage();

        }

        const img =
            images[i];

        const compressedImage =
            compressImage(
                img,
                dimension,
                quality
            );

        const pageWidth =
            pdf.internal.pageSize.getWidth();

        const pageHeight =
            pdf.internal.pageSize.getHeight();

        const margin = 10;

        const availableWidth =
            pageWidth - margin * 2;

        const availableHeight =
            pageHeight - margin * 2;

        const ratio =
            img.width / img.height;

        let width =
            availableWidth;

        let height =
            width / ratio;

        if (height > availableHeight) {

            height = availableHeight;

            width = height * ratio;

        }

        const x =
            (pageWidth - width) / 2;

        const y =
            (pageHeight - height) / 2;

        pdf.addImage(
            compressedImage,
            "JPEG",
            x,
            y,
            width,
            height
        );

    }

    return pdf.output("blob");

}


// ========================================
// 17. APPLY PAGE CHANGES
// ========================================

applyChangesBtn.addEventListener(
    "click",
    async function (event) {

        event.preventDefault();

        if (
            !currentPDF ||
            !currentPDF.sourceImages ||
            currentPDF.sourceImages.length === 0
        ) {

            status.textContent =
                "Original images unavailable.";

            return;

        }

        const oldBlob =
            currentPDF.blob;

        try {

            applyChangesBtn.disabled = true;

            downloadBtn.disabled = true;

            compressBtn.disabled = true;

            status.textContent =
                "Updating PDF pages...";

            const loadedImages =
                await Promise.all(

                    currentPDF.sourceImages.map(
                        imageData => {

                            return loadImage(imageData);

                        }
                    )

                );

            const newBlob =
                await createPDF(
                    loadedImages,
                    2400,
                    0.90
                );

            currentPDF.blob =
                newBlob;

            await updateDatabase();

            await displayPDF();

            status.textContent =
                "PDF updated successfully!";

        }

        catch (error) {

            console.error(
                "Apply changes error:",
                error
            );

            currentPDF.blob =
                oldBlob;

            status.textContent =
                "Unable to update PDF: " +
                error.message;

        }

        finally {

            applyChangesBtn.disabled = false;

            downloadBtn.disabled = false;

            compressBtn.disabled = false;

        }

    }
);


// ========================================
// 18. COMPRESSION SETTINGS
// ========================================

function getCompressionSettings() {

    if (compressionLevel.value === "high") {

        return {
            dimension: 2400,
            quality: 0.85
        };

    }

    if (compressionLevel.value === "small") {

        return {
            dimension: 900,
            quality: 0.40
        };

    }

    return {
        dimension: 1500,
        quality: 0.65
    };

}


// ========================================
// 19. COMPRESS PDF
// ========================================

compressBtn.addEventListener(
    "click",
    async function (event) {

        event.preventDefault();

        if (
            !currentPDF ||
            !currentPDF.sourceImages ||
            currentPDF.sourceImages.length === 0
        ) {

            status.textContent =
                "Original images unavailable.";

            return;

        }

        const oldBlob =
            currentPDF.blob;

        try {

            compressBtn.disabled = true;

            downloadBtn.disabled = true;

            applyChangesBtn.disabled = true;

            status.textContent =
                "Compressing PDF...";

            const oldSize =
                oldBlob.size;

            const images =
                await Promise.all(

                    currentPDF.sourceImages.map(
                        imageData => {

                            return loadImage(imageData);

                        }
                    )

                );

            const settings =
                getCompressionSettings();

            const newBlob =
                await createPDF(
                    images,
                    settings.dimension,
                    settings.quality
                );

            if (newBlob.size >= oldSize) {

                status.textContent =
                    "Compression could not reduce PDF size.";

                return;

            }

            currentPDF.blob =
                newBlob;

            await updateDatabase();

            await displayPDF();

            const reduction = (
                (oldSize - newBlob.size) /
                oldSize * 100
            ).toFixed(1);

            status.textContent =
                "PDF compressed successfully! Size reduced by " +
                reduction +
                "%.";

        }

        catch (error) {

            console.error(
                "Compression error:",
                error
            );

            currentPDF.blob =
                oldBlob;

            status.textContent =
                "Compression failed: " +
                error.message;

        }

        finally {

            compressBtn.disabled = false;

            downloadBtn.disabled = false;

            applyChangesBtn.disabled = false;

        }

    }
);


// ========================================
// 20. INITIALIZE
// ========================================

loadPDF();
// ```