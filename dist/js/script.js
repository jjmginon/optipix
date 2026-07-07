import Counter from "./Counter.js";
const counter = new Counter();

const modal = document.querySelector(".modal");
const modalMessage = document.querySelector(".modal__message");
const modalButton = document.querySelector(".modal__button");

const showModal = (message) => {
    modalMessage.textContent = message;
    modal.showModal();
};

modalButton.addEventListener("click", () => modal.close());

const initApp = () => {
    const droparea = document.querySelector(".drop-zone");
    const browseBtn = document.querySelector(".drop-zone__browse-btn");
    const fileInput = document.querySelector(".drop-zone__input");

    const active = () => {
        droparea.classList.add("drop-zone--active");
    };

    const inactive = () => {
        droparea.classList.remove("drop-zone--active");
    };

    const prevents = (event) => event.preventDefault();

    ['dragover', 'drop'].forEach(eventName => {
        droparea.addEventListener(eventName, prevents);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        droparea.addEventListener(eventName, active);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        droparea.addEventListener(eventName, inactive);
    });

    droparea.addEventListener("drop", handleDrop);

    browseBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", handleFileSelect);
};

document.addEventListener("DOMContentLoaded", initApp);

const processFiles = (fileArray) => {
    if (fileArray.length > 20) return showModal("Too many files! Please drop up to 20 images at a time.");
    handleFiles(fileArray);
};

const handleDrop = (event) => {
    const dt = event.dataTransfer;
    const files = dt.files;
    const fileArray = [...files];
    processFiles(fileArray);
};

const handleFileSelect = (event) => {
    const fileArray = [...event.target.files];
    processFiles(fileArray);
    event.target.value = "";
};

const handleFiles = (fileArray) => {
    fileArray.forEach(file => {
        const fileId = counter.getValue();
        counter.incrementValue();
        if (file.size > 4 * 1024 * 1024) return showModal(`${file.name} is over 4 MB. Please choose a smaller file.`);
        createResult(file, fileId);
        uploadFile(file, fileId);
    });
};

const createResult = (file, fileId) => {
    const origFileSizeString = getFileSizeString(file.size);

    const p1 = document.createElement("p");
    p1.className = "results__title";
    p1.textContent = file.name;

    const p2 = document.createElement("p");
    p2.className = "results__size";
    p2.textContent = origFileSizeString;

    const divInfo = document.createElement("div");
    divInfo.className = "results__info";
    divInfo.appendChild(p1);
    divInfo.appendChild(p2);

    const progress = document.createElement("progress");
    progress.id = `progress_${file.name}_${fileId}`;
    progress.className = "results__progress";
    progress.max = 10;
    progress.value = 0;

    const p3 = document.createElement("p");
    p3.id = `new_size_${file.name}_${fileId}`;
    p3.className = "results__new-size";

    const downloadGroup = document.createElement("div");
    downloadGroup.id = `download_${file.name}_${fileId}`;
    downloadGroup.className = "results__download-group";

    const p5 = document.createElement("p");
    p5.id = `saved_${file.name}_${fileId}`;
    p5.className = "results__saved";

    downloadGroup.appendChild(p5);

    const divMeta = document.createElement("div");
    divMeta.className = "results__meta";
    divMeta.appendChild(p3);
    divMeta.appendChild(downloadGroup);

    const li = document.createElement("li");
    li.className = "results__item";
    li.appendChild(divInfo);
    li.appendChild(progress);
    li.appendChild(divMeta);

    document.querySelector(".results__list").appendChild(li);
    displayResults();
};

const getFileSizeString = (fileSize) => {
    const sizeInKb = parseFloat(fileSize) / 1024;
    const sizeInMb = ((parseFloat(fileSize) / 1024) / 1024);
    return sizeInKb > 1024 ? `${sizeInMb.toFixed(1)} MB` : `${sizeInKb.toFixed(1)} KB`;
};

const displayResults = () => {
    const results = document.querySelector(".results");
    if (results.classList.contains("none")) {
        results.classList.remove("none");
        results.classList.add("block");
    }
};

const uploadFile = (file, fileId) => {
    const reader = new FileReader();
    reader.addEventListener("loadend", async (event) => {
        const filename = file.name;
        const base64string = event.target.result.split(",")[1];
        const extension = (filename).split(".").pop();
        const name = filename.slice(0, filename.length - (extension.length + 1));
        const body = { base64string, name, extension };
        const url = "./.netlify/functions/compress_files";

        try {
            const fileStream = await fetch(url, {
                method: "POST",
                body: JSON.stringify(body)
            });
            const imgJson = await fileStream.json();
            if (imgJson.error) return handleFileError(filename, fileId);
            updateProgressBar(file, fileId, imgJson);
        } catch (error) {
            console.error(error);
        }
    });

    reader.readAsDataURL(file);
};

const handleFileError = (filename, fileId) => {
    const progress = document.getElementById(`progress_${filename}_${fileId}`);
    progress.value = 10;
    progress.classList.add("error");
};

const updateProgressBar = (file, fileId, imgJson) => {
    const progress = document.getElementById(`progress_${file.name}_${fileId}`);
    const addProgress = setInterval(() => {
        progress.value += 1;
        if (progress.value === 10) {
            clearInterval(addProgress);
            progress.classList.add("finished");
            populateResult(file, fileId, imgJson);
        }
    }, 50);
};

const populateResult = (file, fileId, imgJson) => {
    const newFileSizeString = getFileSizeString(imgJson.filesize);
    const percentSaved = getPercentSaved(file.size, imgJson.filesize);

    const newSize = document.getElementById(`new_size_${file.name}_${fileId}`);
    newSize.textContent = newFileSizeString;

    const download = document.getElementById(`download_${file.name}_${fileId}`);
    const link = createDownloadLink(imgJson);
    download.prepend(link);

    const saved = document.getElementById(`saved_${file.name}_${fileId}`);
    saved.textContent = `−${Math.round(percentSaved)}%`;
};

const getPercentSaved = (origFileSize, newFileSize) => {
    const origFs = parseFloat(origFileSize);
    const newFs = parseFloat(newFileSize);
    return ((origFs - newFs) / origFs) * 100;
};

const createDownloadLink = (imgJson) => {
    const extension = (imgJson.filename).split(".").pop();
    const link = document.createElement("a");
    link.className = "results__download";
    link.href = `data:image/${extension};base64,${imgJson.base64CompString}`;
    link.download = imgJson.filename;
    link.textContent = "download";
    return link;
};