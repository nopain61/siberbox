function $(s) {
  return document.querySelector(s);
}
const IS_DEV = window.location.host === "127.0.0.1:8080";
const T = {
  master: $("#t"),
  fileRow: function () {
    const tmp = document.createElement("template");
    tmp.innerHTML =
      this.master.content.querySelector("table tr.file-row").outerHTML;
    return tmp.content;
  },
  pathRow: function () {
    const tmp = document.createElement("template");
    tmp.innerHTML =
      this.master.content.querySelector("table tr.path-row").outerHTML;
    return tmp.content;
  },
  uploadLoading: function () {
    const tmp = document.createElement("template");
    tmp.innerHTML =
      this.master.content.querySelector(".upload-loading").outerHTML;
    return tmp.content;
  },
};

const EXECUTABLE = {
  ir: "ir tx_from_file",
  sub: "subghz tx_from_file",
  js: "js run_from_file",
  bjs: "js run_from_file",
  txt: "badusb run_from_file",
  mp3: "play",
  wav: "play",
};

const Dialog = {
  _bg: function (show) {
    let bg = $(".dialog-background");
    let dialogs = document.querySelectorAll(".dialog");
    dialogs.forEach((dialog) => {
      if (!dialog.classList.contains("hidden")) dialog.classList.add("hidden");
    });
    if (show) {
      bg.classList.remove("hidden");
    } else {
      bg.classList.add("hidden");
    }
  },
  show: function (dialogName) {
    this._bg(true);
    let dialog = $(".dialog." + dialogName);
    dialog.classList.remove("hidden");
  },
  hide: function () {
    this._bg(false);
    this.loading.hide();

    if (currentDrive && currentPath) {
      updateURL(currentDrive, currentPath, null);
    }
  },
  loading: {
    show: function (message) {
      $(".loading-area").classList.remove("hidden");
      $(".loading-area .text").textContent = message || "Loading...";
    },
    hide: function () {
      $(".loading-area").classList.add("hidden");
    },
  },
  showOneInput: function (name, inputVal, data) {
    const dbForm = {
      renameFolder: {
        title: "Rename Folder: " + inputVal,
        label: `New Folder Name:`,
        action: "Rename",
      },
      renameFile: {
        title: "Rename File: " + inputVal,
        label: `New File Name:`,
        action: "Rename",
      },
      createFolder: {
        title: "Create Folder",
        label: `Folder Name:`,
        action: "Create Folder",
      },
      createFile: {
        title: "Create File",
        label: `File Name:`,
        action: "Create File",
      },
      serial: {
        title: "Serial Command",
        label: `Command:`,
        action: "Run",
      },
    };

    let config = dbForm[name];
    if (!config) {
      alert("Invalid dialog name: " + name);
      console.error("Dialog.showOneInput: Invalid dialog name", name);
      return;
    }

    let dialog = $(".dialog.oinput");
    dialog.setAttribute("data-cache", data);
    dialog.querySelector(".oinput-title").textContent = config.title;
    dialog.querySelector(".oinput-label").textContent = config.label;
    dialog.querySelector("#oinput-input").value = inputVal;
    dialog.querySelector(".act-save-oinput-file").textContent = config.action;
    this.show("oinput");
    dialog.querySelector("#oinput-input").select();
    return dialog;
  },
};

function handleAuthError() {
  if (
    confirm(
      "Session expired or unauthorized. Would you like to go to the login page?",
    )
  ) {
    window.location.href = "/";
  } else {
    Dialog.loading.hide();
  }
}

async function requestGet(url, data) {
  return new Promise((resolve, reject) => {
    let req = new XMLHttpRequest();
    let realUrl = url;
    if (IS_DEV) realUrl = "/bruce" + url;
    if (data) {
      let urlParams = new URLSearchParams(data);
      realUrl += "?" + urlParams.toString();
    }
    req.open("GET", realUrl, true);
    req.onload = () => {
      if (req.status >= 200 && req.status < 300) {
        resolve(req.responseText);
      } else if (req.status === 401) {
        handleAuthError();
        reject(new Error(`Unauthorized access (401)`));
      } else {
        reject(new Error(`Request failed with status ${req.status}`));
      }
    };
    req.onerror = () => {
      reject(new Error("Network error"));
    };
    req.send();
  });
}

async function requestPost(url, data) {
  return new Promise((resolve, reject) => {
    let fd = new FormData();
    for (let key in data) {
      if (data.hasOwnProperty(key)) fd.append(key, data[key]);
    }

    let realUrl = url;
    if (IS_DEV) realUrl = "/bruce" + url;
    let req = new XMLHttpRequest();
    req.open("POST", realUrl, true);
    req.onload = () => {
      if (req.status >= 200 && req.status < 300) {
        resolve(req.responseText);
      } else if (req.status === 401) {
        handleAuthError();
        reject(new Error(`Unauthorized access (401)`));
      } else {
        reject(new Error(`Request failed with status ${req.status}`));
      }
    };
    req.onerror = () => reject(new Error("Network error"));
    req.send(fd);
  });
}

function stringToId(str) {
  let hash = 0,
    i,
    chr;
  if (str.length === 0) return hash.toString();
  for (i = 0; i < str.length; i++) {
    chr = str.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0; // Convert to 32bit integer
  }
  return "id_" + Math.abs(hash);
}

const _queueUpload = [];
let _runningUpload = false;
function appendFileToQueue(files) {
  Dialog.show("upload");
  let d = $(".dialog.upload");
  for (let i = 0; i < files.length; i++) {
    let file = files[i];
    let filename = file.webkitRelativePath || file.name;
    let fileId = stringToId(filename);
    let progressBar = T.uploadLoading();
    progressBar.querySelector(".upload-name").textContent = filename;
    progressBar
      .querySelector(".upload-loading .bar")
      .setAttribute("id", fileId);

    d.querySelector(".dialog-body").appendChild(progressBar);
  }
}
async function appendDroppedFiles(entry) {
  return new Promise((resolve, reject) => {
    if (entry.isFile) {
      entry.file((file) => {
        let fileWithPath = new File([file], entry.fullPath.substring(1), {
          type: file.type,
        });
        appendFileToQueue([fileWithPath]);
        _queueUpload.push(fileWithPath);
        resolve();
      });
    } else if (entry.isDirectory) {
      let proms = [];
      let reader = entry.createReader();
      reader.readEntries((entries) => {
        for (let e of entries) proms.push(appendDroppedFiles(e));
      });

      Promise.all(proms).then(resolve);
    }
  });
}
async function uploadFile() {
  if (_queueUpload.length === 0) {
    _runningUpload = false;
    $(".dialog.upload .dialog-body").innerHTML = "";
    fetchSystemInfo();
    fetchFiles(currentDrive, currentPath);
    Dialog.hide();
    return;
  }

  return new Promise((resolve, reject) => {
    _runningUpload = true;
    let file = _queueUpload.shift();
    let fd = new FormData();
    let filename = file.webkitRelativePath || file.name;
    let fileId = stringToId(filename);
    fd.append("file", file, filename);
    fd.append("folder", currentPath);
    fd.append("fs", currentDrive);

    let realUrl = `/upload`;
    if (IS_DEV) realUrl = "/bruce" + realUrl;
    let req = new XMLHttpRequest();
    req.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        var percent = (e.loaded / e.total) * 100;
        $("#" + fileId).style.width = Math.round(percent) + "%";
      }
    };
    req.onload = () => {
      uploadFile();
      if (req.status >= 200 && req.status < 300) {
        resolve(req.responseText);
      } else {
        reject();
      }
    };
    req.onabort = () => reject();
    req.onerror = () => reject();
    req.open("POST", realUrl, true);
    req.send(fd);
  });
}

async function runCommand(cmd) {
  Dialog.loading.show("Running command...");
  try {
    await requestPost("/cm", { cmnd: cmd });
  } catch (error) {
    alert("Failed to run command: " + error.message);
  } finally {
    Dialog.loading.hide();
  }
}

function getSerialCommand(fileName) {
  let extension = fileName.split(".");
  if (extension.length > 1) {
    extension = extension[extension.length - 1].toLowerCase();
    return EXECUTABLE[extension];
  }

  return undefined;
}

function calcHash(str) {
  let hash = 5381;
  str = str.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i); // djb2 xor variant
    hash = hash >>> 0; // force unsigned 32-bit
  }

  return hash.toString(16).padStart(8, "0");
}

// Line numbers functionality
function updateLineNumbers() {
  const textarea = $(".dialog.editor .file-content");
  const lineNumbers = $(".dialog.editor .line-numbers");

  if (!textarea || !lineNumbers) return;

  const lines = textarea.value.split("\n");
  const lineCount = lines.length;

  // Generate line numbers
  let lineNumbersHTML = "";
  for (let i = 1; i <= lineCount; i++) {
    lineNumbersHTML += i + "\n";
  }

  lineNumbers.textContent = lineNumbersHTML;
}

function syncScrolling() {
  const textarea = $(".dialog.editor .file-content");
  const lineNumbers = $(".dialog.editor .line-numbers");

  if (!textarea || !lineNumbers) return;

  lineNumbers.scrollTop = textarea.scrollTop;
}

function renderFileRow(fileList) {
  $("table.explorer tbody").innerHTML = "";
  fileList
    .split("\n")
    .sort((a, b) => {
      let [aFirst, ...aRest] = a.split(":");
      let [bFirst, ...bRest] = b.split(":");

      if (aFirst !== bFirst) {
        return bFirst.localeCompare(aFirst);
      }

      let aRestStr = aRest.join(":").toLowerCase();
      let bRestStr = bRest.join(":").toLowerCase();
      return aRestStr.localeCompare(bRestStr);
    })
    .forEach((line) => {
      let e;
      let [type, name, size] = line.split(":");
      if (size === undefined) return;
      let dPath = (
        (currentPath.endsWith("/") ? currentPath : currentPath + "/") + name
      ).replace(/\/\//g, "/");
      if (type === "pa") {
        if (dPath === "/") return;
        e = T.pathRow();
        let preFolder = currentPath.substring(0, currentPath.lastIndexOf("/"));
        if (preFolder === "") preFolder = "/";
        e.querySelector(".path-row").setAttribute("data-path", preFolder);
        e.querySelector(".path-row td").classList.add("act-browse");
      } else if (type === "Fi") {
        e = T.fileRow();
        e.querySelector(".file-row").setAttribute("data-file", dPath);
        e.querySelector(".act-rename").setAttribute(
          "data-action",
          "renameFile",
        );
        e.querySelector(".col-name").classList.add("act-edit-file");
        e.querySelector(".col-name").textContent = name;
        e.querySelector(".col-name").setAttribute("title", name);
        e.querySelector(".col-size").textContent = size;
        e.querySelector(".col-action").classList.add("type-file");

        let downloadUrl = `/file?fs=${currentDrive}&name=${encodeURIComponent(dPath)}&action=download`;
        if (IS_DEV) downloadUrl = "/bruce" + downloadUrl;
        e.querySelector(".act-download").setAttribute("download", name);
        e.querySelector(".act-download").setAttribute("href", downloadUrl);

        let serialCmd = getSerialCommand(name);
        if (serialCmd) {
          e.querySelector(".act-play").setAttribute(
            "data-cmd",
            serialCmd + ' "' + dPath + '"',
          );
          e.querySelector(".col-action").classList.add("executable");
        }
      } else if (type === "Fo") {
        e = T.fileRow();
        e.querySelector(".col-name").classList.add("act-browse");
        e.querySelector(".file-row").setAttribute("data-path", dPath);
        e.querySelector(".act-rename").setAttribute(
          "data-action",
          "renameFolder",
        );
        e.querySelector(".col-name").textContent = name;
        e.querySelector(".col-name").setAttribute("title", name);
        e.querySelector(".col-action").classList.add("type-folder");
      }
      $("table.explorer tbody").appendChild(e);
    });
}

let sdCardAvailable = false;
let currentDrive;
let currentPath;
const btnRefreshFolder = $("#refresh-folder");

// URL state management
function updateURL(drive, path, editFile = null) {
  const params = new URLSearchParams();
  if (drive) params.set("drive", drive);
  if (path && path !== "/") params.set("path", path);
  if (editFile) params.set("edit", editFile);

  const newURL =
    window.location.pathname +
    (params.toString() ? "?" + params.toString() : "");
  window.history.replaceState({ drive, path, editFile }, "", newURL);
}

function getURLParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    drive: params.get("drive"),
    path: params.get("path") || "/",
    editFile: params.get("edit"),
  };
}

async function fetchFiles(drive, path) {
  btnRefreshFolder.classList.add("reloading");
  $("table.explorer tbody").innerHTML =
    '<tr><td colspan="3" style="text-align:center">Loading...</td></tr>';
  currentDrive = drive;
  currentPath = path;

  // Update URL state (preserving edit file if still valid)
  const urlParams = getURLParams();
  updateURL(drive, path, urlParams.editFile);

  $(`.act-browse.active`)?.classList.remove("active");
  $(`.act-browse[data-drive='${drive}']`).classList.add("active");
  $(".current-path").textContent = drive + ":/" + path;
  let req = await requestGet("/listfiles", {
    fs: drive,
    folder: path,
  });
  renderFileRow(req);
  btnRefreshFolder.classList.remove("reloading");
}

async function fetchSystemInfo() {
  Dialog.loading.show("Fetching system info...");
  let req = await requestGet("/systeminfo");
  let info = JSON.parse(req);
  $(".siberbox-version").textContent = info.SIBERBOX_VERSION || info.BRUCE_VERSION;
  $(".free-space .free-sd span").innerHTML =
    `${info.SD.used} / ${info.SD.total}`;
  $(".free-space .free-fs span").innerHTML =
    `${info.LittleFS.used} / ${info.LittleFS.total}`;
  sdCardAvailable = info.SD.total != "0 B";
  Dialog.loading.hide();
}

async function saveEditorFile(runFile = false) {
  Dialog.loading.show("Saving...");
  let editor = $(".dialog.editor .file-content");
  let filename = $(".dialog.editor .editor-file-name").textContent.trim();
  if (isModified(editor)) {
    $(".act-save-edit-file").disabled = true;
    editor.setAttribute("data-hash", calcHash(editor.value));
    await requestPost("/edit", {
      fs: currentDrive,
      name: filename,
      content: editor.value,
    });
  }

  if (runFile) {
    let serial = getSerialCommand(filename);
    if (serial !== undefined) {
      await runCommand(serial + ' "' + filename + '"');
    }
  }
  Dialog.loading.hide();
}

function isModified(target) {
  let oldHash = target.getAttribute("data-hash");
  let newHash = calcHash(target.value);
  return oldHash !== newHash;
}

async function openNavigator() {
  Dialog.show("navigator");
  await reloadScreen();
  autoReloadScreen();
}

let SCREEN_NAVIGATING = false;
async function runNavigation(direction) {
  if (SCREEN_NAVIGATING) return;
  SCREEN_NAVIGATING = true;
  try {
    drawCanvasLoading();
    await requestPost("/cm", { cmnd: `nav ${direction.toLowerCase()}` });
    await reloadScreen();
  } catch (error) {
    alert("Failed to run command: " + error.message);
    console.error(error);
  } finally {
    SCREEN_NAVIGATING = false;
  }
}

const btnForceReload = $("#force-reload");
let SCREEN_RELOAD = false;
async function reloadScreen() {
  if (SCREEN_RELOAD) return;
  SCREEN_RELOAD = true;
  btnForceReload.classList.add("reloading");
  try {
    let binResponse = await fetch((IS_DEV ? "/bruce" : "") + "/getscreen");
    let arrayBuffer = await binResponse.arrayBuffer();
    let screenData = new Uint8Array(arrayBuffer);
    await renderTFT(screenData);
  } catch (error) {
    console.error("Failed to reload screen:", error);
    alert("Failed to reload screen: " + error.message);
  } finally {
    btnForceReload.classList.remove("reloading");
    SCREEN_RELOAD = false;
  }
}

const eConfigAutoReload = $("#navigator-auto-reload");
let AUTO_RELOAD_SCREEN = null;
async function taskReloader() {
  let timer = parseInt(eConfigAutoReload.value);
  let navigatorOpen = $(".dialog.navigator:not(.hidden)");
  if (timer <= 0 || !navigatorOpen) {
    if (AUTO_RELOAD_SCREEN) {
      clearTimeout(AUTO_RELOAD_SCREEN);
      AUTO_RELOAD_SCREEN = null;
    }

    return;
  }

  await reloadScreen();
  setTimeout(taskReloader, timer);
  // better use setTimeout instead of setInterval to avoid overlapping calls
}
async function autoReloadScreen() {
  let timer = parseInt(eConfigAutoReload.value);

  if (AUTO_RELOAD_SCREEN) {
    clearTimeout(AUTO_RELOAD_SCREEN);
    AUTO_RELOAD_SCREEN = null;
  }

  if (timer > 0) taskReloader();
}

/// TFT RENDER
let loadingDrawn = false;
const imageCache = {}; // global
async function renderTFT(data) {
  loadingDrawn = false;
  const canvas = $("#navigator-screen");
  const ctx = canvas.getContext("2d");

  const loadImage = async (url) => {
    if (imageCache[url]) return imageCache[url];
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        imageCache[url] = img;
        resolve(img);
      };
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  };

  const drawImageCached = async (img_url, input) => {
    if (IS_DEV) img_url = "/bruce" + img_url;
    let img = await loadImage(img_url);
    let drawX = input.x;
    let drawY = input.y;

    if (input.center === 1) {
      drawX += (canvas.width - img.width) / 2;
      drawY += (canvas.height - img.height) / 2;
    }
    ctx.drawImage(img, drawX, drawY);
  };

  const color565toCSS = (color565) => {
    const r = (((color565 >> 11) & 0x1f) * 255) / 31;
    const g = (((color565 >> 5) & 0x3f) * 255) / 63;
    const b = ((color565 & 0x1f) * 255) / 31;
    return `rgb(${r},${g},${b})`;
  };

  const drawRoundRect = (ctx, input, fill) => {
    const { x, y, w, h, r } = input;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    else ctx.stroke();
  };

  let startData = 0;
  const getByteValue = (dataType) => {
    if (dataType === "int8") {
      return data[startData++];
    } else if (dataType === "int16") {
      let value = (data[startData] << 8) | data[startData + 1];
      startData += 2;
      return value;
    } else if (dataType.startsWith("s")) {
      let strLength = parseInt(dataType.substring(1));
      let strBytes = data.slice(startData, startData + strLength);
      startData += strLength;
      return new TextDecoder().decode(strBytes);
    }
  };

  const byteToObject = (fn, size) => {
    let keysMap = {
      0: ["fg"], // FILLSCREEN
      1: ["x", "y", "w", "h", "fg"], // DRAWRECT
      2: ["x", "y", "w", "h", "fg"], // FILLRECT
      3: ["x", "y", "w", "h", "r", "fg"], // DRAWROUNDRECT
      4: ["x", "y", "w", "h", "r", "fg"], // FILLROUNDRECT
      5: ["x", "y", "r", "fg"], // DRAWCIRCLE
      6: ["x", "y", "r", "fg"], // FILLCIRCLE
      7: ["x", "y", "x2", "y2", "x3", "y3", "fg"], // DRAWTRIANGLE
      8: ["x", "y", "x2", "y2", "x3", "y3", "fg"], // FILLTRIANGLE
      9: ["x", "y", "rx", "ry", "fg"], // DRAWELLIPSE
      10: ["x", "y", "rx", "ry", "fg"], // FILLELLIPSE
      11: ["x", "y", "x1", "y1", "fg"], // DRAWLINE
      12: ["x", "y", "r", "ir", "startAngle", "endAngle", "fg", "bg"], // DRAWARC
      13: ["x", "y", "bx", "by", "wd", "fg", "bg"], // DRAWWIDELINE
      14: ["x", "y", "size", "fg", "bg", "txt"], // DRAWCENTRESTRING
      15: ["x", "y", "size", "fg", "bg", "txt"], // DRAWRIGHTSTRING
      16: ["x", "y", "size", "fg", "bg", "txt"], // DRAWSTRING
      17: ["x", "y", "size", "fg", "bg", "txt"], // PRINT
      18: ["x", "y", "center", "ms", "fs", "file"], // DRAWIMAGE
      20: ["x", "y", "h", "fg"], // DRAWFASTVLINE
      21: ["x", "y", "w", "fg"], // DRAWFASTHLINE
      99: ["w", "h", "rotation"], // SCREEN_INFO
    };

    let r = {};
    let lengthLeft = size - 3;
    for (let key of keysMap[fn]) {
      if (["txt", "file"].includes(key)) {
        r[key] = getByteValue(`s${lengthLeft}`);
      } else if (["rotation", "fs"].includes(key)) {
        lengthLeft -= 1;
        r[key] = getByteValue("int8");
        if (key === "fs") {
          r[key] = r[key] === 0 ? "SD" : "FS"; // 0 for SD, 1 for FS
        }
      } else {
        lengthLeft -= 2;
        r[key] = getByteValue("int16");
      }
    }
    return r;
  };

  let offset = 0;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  let screenText = []; // Collect all text rendered on screen

  while (offset < data.length) {
    ctx.beginPath();
    if (data[offset] !== 0xaa) {
      console.warn("Invalid header at offset", offset);
      break;
    }

    startData = offset + 1;
    let size = getByteValue("int8");
    let fn = getByteValue("int8");
    offset += size;

    let input = byteToObject(fn, size);
    // reset to default before drawing again
    ctx.lineWidth = 1;
    ctx.fillStyle = "black";
    ctx.strokeStyle = "black";
    switch (fn) {
      case 99: // SCREEN_INFO
        canvas.width = input.w;
        canvas.height = input.h;
      case 0: // FILLSCREEN
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        break;

      case 1: // DRAWRECT
        ctx.strokeStyle = color565toCSS(input.fg);
        ctx.strokeRect(input.x, input.y, input.w, input.h);
        break;

      case 2: // FILLRECT
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.fillRect(input.x, input.y, input.w, input.h);
        break;

      case 3: // DRAWROUNDRECT
        ctx.strokeStyle = color565toCSS(input.fg);
        drawRoundRect(ctx, input, false);
        break;

      case 4: // FILLROUNDRECT
        ctx.fillStyle = color565toCSS(input.fg);
        drawRoundRect(ctx, input, true);
        break;

      case 5: // DRAWCIRCLE
        ctx.strokeStyle = color565toCSS(input.fg);
        ctx.arc(input.x, input.y, input.r, 0, Math.PI * 2);
        ctx.stroke();
        break;

      case 6: // FILLCIRCLE
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.arc(input.x, input.y, input.r, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 7: // DRAWTRIANGLE
        ctx.strokeStyle = color565toCSS(input.fg);
        ctx.beginPath();
        ctx.moveTo(input.x, input.y);
        ctx.lineTo(input.x2, input.y2);
        ctx.lineTo(input.x3, input.y3);
        ctx.closePath();
        ctx.stroke();
        break;

      case 8: // FILLTRIANGLE
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.beginPath();
        ctx.moveTo(input.x, input.y);
        ctx.lineTo(input.x2, input.y2);
        ctx.lineTo(input.x3, input.y3);
        ctx.closePath();
        ctx.fill();
        break;
      case 9: // DRAWELLIPSE
        ctx.strokeStyle = color565toCSS(input.fg);
        ctx.beginPath();
        ctx.ellipse(input.x, input.y, input.rx, input.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;

      case 10: // FILLELLIPSE
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.beginPath();
        ctx.ellipse(input.x, input.y, input.rx, input.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 11: // DRAWLINE
        ctx.strokeStyle = color565toCSS(input.fg);
        ctx.moveTo(input.x, input.y);
        ctx.lineTo(input.x1, input.y1);
        ctx.stroke();
        break;

      case 12: // DRAWARC
        ctx.strokeStyle = color565toCSS(input.fg);
        ctx.lineWidth = input.r - input.ir || 1;
        const sa = ((input.startAngle + 90 || 0) * Math.PI) / 180;
        const ea = ((input.endAngle + 90 || 0) * Math.PI) / 180;
        const radius = (input.r + input.ir) / 2;
        ctx.beginPath();
        ctx.arc(input.x, input.y, radius, sa, ea);
        ctx.stroke();
        break;

      case 13: // DRAWWIDELINE
        ctx.strokeStyle = color565toCSS(input.fg);
        ctx.lineWidth = input.wd || 1;
        ctx.moveTo(input.x, input.y);
        ctx.lineTo(input.bx, input.by);
        ctx.stroke();
        break;

      case 14: // DRAWCENTRESTRING
      case 15: // DRAWRIGHTSTRING
      case 16: // DRAWSTRING
      case 17: // PRINT
        // This must be enhanced to make font width be multiple of 6px, the font used here is multiple of 4.5px,
        // "\n" are not treated, and long lines do not split into multi lines..
        if (input.bg == input.fg) {
          input.bg = 0;
        }
        ctx.fillStyle = color565toCSS(input.bg);

        input.txt = input.txt.replaceAll("\\n", ""); // remove new lines
        screenText.push(input.txt); // Collect text for WiFi detection

        var fw = input.size === 3 ? 13.5 : input.size === 2 ? 9 : 4.5;
        var o = 0;
        if (fn === 15) o = input.txt.length * fw;
        if (fn === 14) o = (input.txt.length * fw) / 2;
        // draw a rectangle at the text area, to avoid overlapping texts
        ctx.fillRect(
          input.x - o,
          input.y,
          input.txt.length * fw,
          input.size * 8,
        );

        ctx.fillStyle = color565toCSS(input.fg);
        ctx.font = `${input.size * 8}px monospace`;
        ctx.textBaseline = "top";
        ctx.textAlign = fn === 14 ? "center" : fn === 15 ? "right" : "left";
        ctx.fillText(input.txt, input.x, input.y);
        break;

      case 18: // DRAWIMAGE
        let url = `/file?fs=${input.fs}&name=${encodeURIComponent(input.file)}&action=image`;
        await drawImageCached(url, input);
        break;

      case 19: // DRAWPIXEL
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.fillRect(input.x, input.y, 1, 1);
        break;
      case 20: // DRAWFASTVLINE
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.fillRect(input.x, input.y, 1, input.h);
        break;

      case 21: // DRAWFASTHLINE
        ctx.fillStyle = color565toCSS(input.fg);
        ctx.fillRect(input.x, input.y, input.w, 1);
        break;
    }
  }

  // Check if WiFi menu is present on screen and show/hide warning
  const wifiWarning = $("#wifi-warning");
  const allText = screenText.join(" ").toLowerCase();
  const isWiFiMenu =
    allText.includes("wifi") ||
    allText.includes("evil portal") ||
    allText.includes("deauth") ||
    allText.includes("handshake");

  if (isWiFiMenu) {
    wifiWarning.classList.remove("hidden");
  } else {
    wifiWarning.classList.add("hidden");
  }
}
function drawCanvasLoading() {
  if (loadingDrawn || !showNavigating) return;
  loadingDrawn = true;
  const canvas = $("#navigator-screen");
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;

  // Draw semi-transparent black background
  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1.0;

  // Draw "Loading" text in the center
  ctx.fillStyle = "#fff";
  ctx.font = "bold 14px 'DejaVu Sans Mono', Consolas, Menlo";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Navigating...", width / 2, height / 2);
  ctx.restore();
}

let oldTimerSession = sessionStorage.getItem("autoReload") || "0";
eConfigAutoReload.querySelector(`option[value="${oldTimerSession}"]`).selected =
  true;
eConfigAutoReload.addEventListener("change", async (e) => {
  e.preventDefault();
  autoReloadScreen();
  sessionStorage.setItem("autoReload", eConfigAutoReload.value);
});

btnForceReload.addEventListener("click", async (e) => {
  e.preventDefault();
  drawCanvasLoading();
  await reloadScreen();
});

window.ondragenter = () => $(".upload-area").classList.remove("hidden");
$(".upload-area").ondragleave = () => $(".upload-area").classList.add("hidden");
$(".upload-area").ondragover = (e) => e.preventDefault();
$(".upload-area").ondrop = async (e) => {
  e.preventDefault();
  $(".upload-area").classList.add("hidden");
  const items = e.dataTransfer.items;
  if (!items || items.length === 0) return;

  for (let i of items) {
    let entry = i.webkitGetAsEntry();
    if (!entry) continue;
    await appendDroppedFiles(entry);
  }

  if (!_runningUpload)
    setTimeout(() => {
      if (_queueUpload.length === 0) return;
      uploadFile();
    }, 100);
};

document.querySelectorAll(".inp-uploader").forEach((el) => {
  el.addEventListener("change", async (e) => {
    let files = e.target.files;
    if (!files || files.length === 0) return;

    appendFileToQueue(files);
    _queueUpload.push(...files);
    if (!_runningUpload) uploadFile();

    this.value = "";
  });
});

$(".container").addEventListener("click", async (e) => {
  let browseAction = e.target.closest(".act-browse");
  if (browseAction) {
    e.preventDefault();
    let drive =
      browseAction.getAttribute("data-drive") || currentDrive || "LittleFS";
    let path =
      browseAction.getAttribute("data-path") ||
      browseAction.closest("tr").getAttribute("data-path") ||
      "/";
    if (drive === currentDrive && path === currentPath) return;

    fetchFiles(drive, path);
    return;
  }

  let editFileAction = e.target.closest(".act-edit-file");
  if (editFileAction) {
    e.preventDefault();
    let editor = $(".dialog.editor .file-content");
    let file = editFileAction.closest("tr").getAttribute("data-file");
    if (!file) return;
    $(".dialog.editor .editor-file-name").textContent = file;
    editor.value = "";

    // Load file content
    Dialog.loading.show("Fetching content...");
    let r = await requestGet(
      `/file?fs=${currentDrive}&name=${encodeURIComponent(file)}&action=edit`,
    );
    editor.value = r;
    editor.setAttribute("data-hash", calcHash(r));

    // Update line numbers
    updateLineNumbers();

    $(".act-save-edit-file").disabled = true;

    let serial = getSerialCommand(file);
    if (serial === undefined) {
      $(".act-run-edit-file").classList.add("hidden");
    } else {
      $(".act-run-edit-file").classList.remove("hidden");
    }

    Dialog.loading.hide();
    Dialog.show("editor");

    // Update URL to include edit state
    updateURL(currentDrive, currentPath, file);
    return;
  }

  let oActionOInput = e.target.closest(".act-oinput");
  if (oActionOInput) {
    e.preventDefault();
    let action = oActionOInput.getAttribute("data-action");
    if (!action) return;

    let value = "",
      data = "";
    if (action.startsWith("rename")) {
      let row = oActionOInput.closest("tr");
      let filePath =
        row.getAttribute("data-file") || row.getAttribute("data-path");

      if (filePath != "") {
        value = filePath.substring(filePath.lastIndexOf("/") + 1);
        data = `${action}|${filePath}`;
      }
    } else if (action.startsWith("create")) {
      filePath = currentPath;
      data = `${action}|${filePath}`;
    } else {
      data = `${action}`;
    }
    Dialog.showOneInput(action, value, data);
    return;
  }

  let actDeleteFile = e.target.closest(".act-delete");
  if (actDeleteFile) {
    e.preventDefault();
    let file =
      actDeleteFile.closest(".file-row").getAttribute("data-file") ||
      actDeleteFile.closest(".file-row").getAttribute("data-path");
    if (!file) return;

    if (
      !confirm(
        `Are you sure you want to DELETE ${file}?\n\nTHIS ACTION CANNOT BE UNDONE!`,
      )
    )
      return;

    Dialog.loading.show("Deleting...");
    await requestGet("/file", {
      fs: currentDrive,
      action: "delete",
      name: file,
    });
    Dialog.loading.hide();
    fetchSystemInfo();
    fetchFiles(currentDrive, currentPath);
    return;
  }

  let actPlay = e.target.closest(".act-play");
  if (actPlay) {
    e.preventDefault();
    let cmd = actPlay.getAttribute("data-cmd");
    if (!cmd) return;

    actPlay.blur();
    await runCommand(cmd);
    return;
  }
});

$(".dialog-background").addEventListener("click", async (e) => {
  if (e.target.matches(".act-dialog-close")) {
    e.preventDefault();
    Dialog.hide();
    return;
  }
});

$(".act-save-oinput-file").addEventListener("click", async (e) => {
  let dialog = $(".dialog.oinput");
  let fileInput = $("#oinput-input");
  let fileName = fileInput.value.trim();
  if (!fileName) {
    alert("Filename cannot be empty.");
    return;
  }
  let action = dialog.getAttribute("data-cache");
  if (!action) {
    alert("No action specified.");
    return;
  }

  let refreshList = true;
  let [actionType, path] = action.split("|");
  if (actionType.startsWith("rename")) {
    Dialog.loading.show("Renaming...");
    await requestPost("/rename", {
      fs: currentDrive,
      filePath: path,
      fileName: fileName,
    });
  } else if (actionType === "createFolder") {
    Dialog.loading.show("Creating Folder...");
    let urlQuery = new URLSearchParams({
      fs: currentDrive,
      action: "create",
      name: path.replace(/\/+$/, "") + "/" + fileName,
    });
    await requestGet("/file?" + urlQuery.toString());
  } else if (actionType === "createFile") {
    Dialog.loading.show("Creating File...");
    let urlQuery = new URLSearchParams({
      fs: currentDrive,
      action: "createfile",
      name: path.replace(/\/+$/, "") + "/" + fileName,
    });
    await requestGet("/file?" + urlQuery.toString());
  } else if (actionType === "serial") {
    Dialog.loading.show("Running Serial Command...");
    await runCommand(fileName);
    refreshList = false; // No need to refresh file list for serial commands
  }

  if (refreshList) fetchFiles(currentDrive, currentPath);
  Dialog.hide();
});

$(".act-save-credential").addEventListener("click", async (e) => {
  let username = $("#cred-username").value.trim();
  let password = $("#cred-password").value.trim();
  if (!username || !password) {
    alert("Username and password cannot be empty.");
    return;
  }

  Dialog.loading.show("Saving WiFi Credentials...");
  await requestGet("/wifi", {
    usr: username,
    pwd: password,
  });
  Dialog.loading.hide();
  alert("Credentials saved successfully!");
});

$(".act-save-edit-file").addEventListener("click", async (e) => {
  await saveEditorFile();
});

const runEditorBtn = $(".act-run-edit-file");
runEditorBtn.addEventListener("click", async (e) => {
  await saveEditorFile(true);
  runEditorBtn.blur(); // remove focus
});

let showNavigating = localStorage.getItem("showNavigating") || false;
updateShowHideNavigatingButton();
$(".act-hide-show-navigating").addEventListener("click", async (e) => {
  e.preventDefault();
  showNavigating = !showNavigating;
  localStorage.setItem("showNavigating", showNavigating);
  updateShowHideNavigatingButton();
});

function updateShowHideNavigatingButton() {
  document.querySelector(".act-hide-show-navigating").innerHTML =
    "'Navigating...' Overlay<br>" +
    (showNavigating ? "Shown" : "Hidden") +
    "<br>(click to toggle)";
}

$(".act-reboot").addEventListener("click", async (e) => {
  e.preventDefault();
  if (!confirm("Are you sure you want to REBOOT the device?")) return;
  Dialog.loading.show("Rebooting...");
  await requestGet("/reboot");
  setTimeout(() => {
    location.reload();
  }, 1000);
});

$(".navigator-canvas").addEventListener("click", async (e) => {
  let nav = e.target.matches(".nav") ? e.target : e.target.closest(".nav");
  if (nav === null) return;

  let direction = nav.getAttribute("data-direction");
  if (direction === "Menu") {
    direction = "Sel 500";
  }

  await runNavigation(direction.toLowerCase());
});

window.addEventListener("keydown", async (e) => {
  let key = e.key.toLowerCase();
  if ($(".dialog.editor:not(.hidden)")) {
    // means editor tab is open
    if ((e.ctrlKey || e.metaKey) && key === "s") {
      e.preventDefault();
      e.stopImmediatePropagation();

      await saveEditorFile();
    } else if (e.altKey && key === "enter") {
      e.preventDefault();
      e.stopImmediatePropagation();

      await saveEditorFile(true);
    }
  }

  if ($(".dialog.navigator:not(.hidden)")) {
    const map_navigator = {
      arrowup: "Up",
      arrowdown: "Down",
      arrowleft: "Prev",
      arrowright: "Next",
      enter: "Sel",
      backspace: "Esc",
      m: "Menu",
      pageup: "NextPage",
      pagedown: "PrevPage",
    };

    if (key === "r") {
      e.preventDefault();
      e.stopImmediatePropagation();
      reloadScreen();
      return;
    }

    if (key in map_navigator) {
      e.preventDefault();
      e.stopImmediatePropagation();
      $(
        `.navigator-canvas .nav[data-direction="${map_navigator[key]}"]`,
      ).click();
      return;
    }
  }

  if (key === "escape" && $(".dialog-background:not(.hidden)")) {
    if ($(".dialog.editor:not(.hidden)")) {
      let editor = $(".dialog.editor .file-content");
      if (isModified(editor)) {
        if (
          !confirm("You have unsaved changes. Do you want to discard them?")
        ) {
          return;
        }
      }
    }

    let btnEscape = $(".dialog:not(.hidden) .act-escape");
    if (btnEscape) btnEscape.click();
    return;
  }
});

$(".file-content").addEventListener("keydown", function (e) {
  if (!$(".dialog.editor:not(.hidden)")) return;

  const textarea = this;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const TAB_SIZE = 2;
  const tabSpaces = " ".repeat(TAB_SIZE);

  const leadingSpacesRegex = /^ */;
  const closingCharRegex = /^[\}\)\]]/;

  const insertText = (text, newStart, newEnd, preserveSelection = true) => {
    textarea.setSelectionRange(start, end);
    document.execCommand("insertText", false, text);
    if (preserveSelection) {
      textarea.setSelectionRange(newStart, newEnd);
    } else {
      textarea.setSelectionRange(newStart, newStart);
    }
  };

  const getCurrentLine = (pos) => {
    const lineStart = textarea.value.lastIndexOf("\n", pos - 1) + 1;
    const lineEnd = textarea.value.indexOf("\n", pos);
    const line = textarea.value.slice(
      lineStart,
      lineEnd === -1 ? undefined : lineEnd,
    );
    return {
      line,
      lineStart,
      lineEnd: lineEnd === -1 ? textarea.value.length : lineEnd,
    };
  };

  const handleTab = (shift) => {
    if (start === end) {
      const { line, lineStart, lineEnd } = getCurrentLine(start);
      if (shift) {
        const remove = Math.min(
          line.match(leadingSpacesRegex)[0].length,
          TAB_SIZE,
        );
        textarea.setSelectionRange(lineStart, lineEnd);
        document.execCommand("insertText", false, line.slice(remove));
        textarea.setSelectionRange(start - remove, start - remove);
      } else {
        insertText(tabSpaces, start + TAB_SIZE, start + TAB_SIZE, false);
      }
      return;
    }

    // Expand selection to full first and last lines
    const { lineStart: firstLineStart } = getCurrentLine(start);
    const { lineEnd: lastLineEnd } = getCurrentLine(
      end === start ? end : end - 1,
    );

    const selectedFullText = textarea.value.slice(firstLineStart, lastLineEnd);
    const fullLines = selectedFullText.split("\n");

    let totalChange = 0;
    const newTextLines = fullLines.map((line, idx) => {
      const isLast = idx === fullLines.length - 1;
      const skipLast = isLast && /^\s*$/.test(line);

      if (skipLast) return line;

      const leadingSpaces = line.match(leadingSpacesRegex)[0].length;

      if (shift) {
        const remove = Math.min(leadingSpaces, TAB_SIZE);
        totalChange -= remove;
        return line.slice(remove);
      } else {
        const add = TAB_SIZE - (leadingSpaces % TAB_SIZE);
        totalChange += add;
        return " ".repeat(add) + line;
      }
    });

    // Replace the expanded selection using execCommand to preserve undo
    // This may become an issue when execCommand is removed since it's deprecated but only way to preserve undo for now
    textarea.setSelectionRange(firstLineStart, lastLineEnd);
    document.execCommand("insertText", false, newTextLines.join("\n"));
    textarea.setSelectionRange(
      firstLineStart,
      firstLineStart + newTextLines.join("\n").length,
    );
  };

  const handleEnter = () => {
    const { line } = getCurrentLine(start);
    const indentation = line.match(leadingSpacesRegex)[0] || "";

    const nextChar = start < textarea.value.length ? textarea.value[start] : "";
    const prevChar = start > 0 ? textarea.value[start - 1] : "";
    const pairs = { "{": "}", "(": ")", "[": "]" };

    if (pairs[prevChar] === nextChar) {
      const extraIndent = " ".repeat(TAB_SIZE);
      const insert = `\n${indentation + extraIndent}\n${indentation}`;
      insertText(
        insert,
        start + indentation.length + extraIndent.length + 1,
        start + indentation.length + extraIndent.length + 1,
      );
    } else {
      const closingLine = closingCharRegex.test(nextChar)
        ? "\n" + indentation
        : "";
      insertText(
        "\n" + indentation + closingLine,
        start + indentation.length + 1,
        start + indentation.length + 1,
      );
    }
  };

  const handleAutoPair = (key) => {
    const pairs = {
      "(": ")",
      "{": "}",
      "[": "]",
      '"': '"',
      "'": "'",
      "`": "`",
      "<": ">",
    };

    if (start === end) {
      // No selection - insert pair at cursor
      insertText(key + pairs[key], start + 1, start + 1, false);
    } else {
      // Has selection - wrap selected text with pair
      const selectedText = textarea.value.slice(start, end);
      const wrappedText = key + selectedText + pairs[key];
      insertText(wrappedText, start + 1, start + 1 + selectedText.length, true);
    }
  };

  const handleSkipCloser = () => {
    textarea.setSelectionRange(start + 1, start + 1);
  };

  const handleComment = (commentStr) => {
    const toggleComment = (line) => {
      const indentation = line.match(leadingSpacesRegex)[0] || "";
      const content = line.slice(indentation.length);

      if (content.startsWith(commentStr + " ")) {
        return {
          line: indentation + content.slice(commentStr.length + 1),
          offset: -(commentStr.length + 1),
        };
      } else if (content.startsWith(commentStr)) {
        return {
          line: indentation + content.slice(commentStr.length),
          offset: -commentStr.length,
        };
      } else {
        return {
          line: indentation + commentStr + " " + content,
          offset: commentStr.length + 1,
        };
      }
    };

    const isCommented = (line) => {
      const content = line.slice(
        (line.match(leadingSpacesRegex)[0] || "").length,
      );
      return (
        content.startsWith(commentStr + " ") || content.startsWith(commentStr)
      );
    };

    if (start === end) {
      // Single line - toggle comment
      const { line, lineStart, lineEnd } = getCurrentLine(start);
      const { line: newLine, offset: cursorOffset } = toggleComment(line);

      textarea.setSelectionRange(lineStart, lineEnd);
      document.execCommand("insertText", false, newLine);
      textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
      return;
    }

    // Multiple lines - toggle comment for all lines
    const { lineStart: firstLineStart } = getCurrentLine(start);
    const { lineEnd: lastLineEnd } = getCurrentLine(
      end === start ? end : end - 1,
    );
    const fullLines = textarea.value
      .slice(firstLineStart, lastLineEnd)
      .split("\n");

    // Find the minimum indentation level (excluding empty lines)
    const nonEmptyLines = fullLines.filter((line) => line.trim().length > 0);
    const minIndentation = Math.min(
      ...nonEmptyLines.map(
        (line) => (line.match(leadingSpacesRegex)[0] || "").length,
      ),
    );
    const commentIndent = " ".repeat(minIndentation);

    const allCommented = nonEmptyLines.every(isCommented);

    const newTextLines = fullLines.map((line, idx) => {
      const isLast = idx === fullLines.length - 1;
      const skipLast = isLast && /^\s*$/.test(line);

      if (skipLast || line.trim().length === 0) return line;

      const indentation = line.match(leadingSpacesRegex)[0] || "";
      const content = line.slice(indentation.length);

      if (allCommented) {
        // Remove comments
        if (content.startsWith(commentStr + " ")) {
          return indentation + content.slice(commentStr.length + 1);
        } else if (content.startsWith(commentStr)) {
          return indentation + content.slice(commentStr.length);
        }
        return line;
      } else {
        // Add comments at minimum indentation level
        return commentIndent + commentStr + " " + line.slice(minIndentation);
      }
    });

    textarea.setSelectionRange(firstLineStart, lastLineEnd);
    document.execCommand("insertText", false, newTextLines.join("\n"));
    textarea.setSelectionRange(
      firstLineStart,
      firstLineStart + newTextLines.join("\n").length,
    );
  };

  switch (e.key) {
    case "Tab":
      e.preventDefault();
      handleTab(e.shiftKey);
      return;
    case "Enter":
      e.preventDefault();
      handleEnter();
      return;
    case "/":
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        handleComment("//");
        return;
      }
      break;
    case "#":
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        handleComment("#");
        return;
      }
      break;
  }

  const nextChar = start < textarea.value.length ? textarea.value[start] : "";
  const closers = [")", "}", "]", ">", '"', "'", "`"];
  if (closers.includes(e.key) && nextChar === e.key) {
    e.preventDefault();
    handleSkipCloser();
    return;
  }

  const pairs = {
    "(": ")",
    "{": "}",
    "[": "]",
    '"': '"',
    "'": "'",
    "`": "`",
    "<": ">",
  };
  if (e.key in pairs) {
    e.preventDefault();
    handleAutoPair(e.key);
    return;
  }
});

$(".file-content").addEventListener("keyup", function (e) {
  if ($(".dialog.editor:not(.hidden)")) {
    $(".act-save-edit-file").disabled = !isModified(e.target);
    // Update line numbers when content changes
    updateLineNumbers();
  }
});

$(".file-content").addEventListener("scroll", function (e) {
  if ($(".dialog.editor:not(.hidden)")) {
    // Sync scrolling between textarea and line numbers
    syncScrolling();
  }
});

$(".file-content").addEventListener("input", function (e) {
  if ($(".dialog.editor:not(.hidden)")) {
    // Update line numbers on any input change
    updateLineNumbers();
  }
});

$(".oinput-text-submit").addEventListener("keyup", function (e) {
  // Submit using default button on Enter key
  if (e.key === "Enter" || e.keyCode === 13) {
    e.preventDefault();
    const dialog = this.closest(".dialog");
    const btn = dialog.querySelector(".btn-default");
    if (btn) btn.click();
  }
});

// Handle browser back/forward navigation
window.addEventListener("popstate", (event) => {
  if (event.state && event.state.drive && event.state.path) {
    fetchFiles(event.state.drive, event.state.path);

    // Restore edit state if present
    if (event.state.editFile) {
      setTimeout(async () => {
        try {
          let editor = $(".dialog.editor .file-content");
          $(".dialog.editor .editor-file-name").textContent =
            event.state.editFile;
          editor.value = "";

          Dialog.loading.show("Fetching content...");
          let r = await requestGet(
            `/file?fs=${event.state.drive}&name=${encodeURIComponent(event.state.editFile)}&action=edit`,
          );
          editor.value = r;
          editor.setAttribute("data-hash", calcHash(r));

          // Update line numbers
          updateLineNumbers();

          $(".act-save-edit-file").disabled = true;

          let serial = getSerialCommand(event.state.editFile);
          if (serial === undefined) {
            $(".act-run-edit-file").classList.add("hidden");
          } else {
            $(".act-run-edit-file").classList.remove("hidden");
          }

          Dialog.loading.hide();
          Dialog.show("editor");
        } catch (error) {
          console.error("Failed to restore file editor:", error);
        }
      }, 100);
    }
  } else {
    // Fallback: parse URL parameters
    const urlParams = getURLParams();
    const drive = urlParams.drive || (sdCardAvailable ? "SD" : "LittleFS");
    const path = urlParams.path || "/";
    fetchFiles(drive, path);

    // Handle edit file restoration from URL
    if (urlParams.editFile) {
      setTimeout(async () => {
        try {
          let editor = $(".dialog.editor .file-content");
          $(".dialog.editor .editor-file-name").textContent =
            urlParams.editFile;
          editor.value = "";

          Dialog.loading.show("Fetching content...");
          let r = await requestGet(
            `/file?fs=${drive}&name=${encodeURIComponent(urlParams.editFile)}&action=edit`,
          );
          editor.value = r;
          editor.setAttribute("data-hash", calcHash(r));

          // Update line numbers
          updateLineNumbers();

          $(".act-save-edit-file").disabled = true;

          let serial = getSerialCommand(urlParams.editFile);
          if (serial === undefined) {
            $(".act-run-edit-file").classList.add("hidden");
          } else {
            $(".act-run-edit-file").classList.remove("hidden");
          }

          Dialog.loading.hide();
          Dialog.show("editor");
        } catch (error) {
          console.error("Failed to restore file editor from URL:", error);
          updateURL(drive, path, null);
        }
      }, 100);
    }
  }
});

(async function () {
  await fetchSystemInfo();

  // Get initial state from URL parameters or use defaults
  const urlParams = getURLParams();
  let initialDrive = urlParams.drive;
  let initialPath = urlParams.path;
  let editFile = urlParams.editFile;

  // Validate and fallback to defaults if needed
  if (!initialDrive) {
    initialDrive = sdCardAvailable ? "SD" : "LittleFS";
  }
  if (!initialPath) {
    initialPath = "/";
  }

  await fetchFiles(initialDrive, initialPath);

  // If there's an edit file parameter, open the file editor
  if (editFile) {
    setTimeout(async () => {
      try {
        let editor = $(".dialog.editor .file-content");
        $(".dialog.editor .editor-file-name").textContent = editFile;
        editor.value = "";

        // Load file content
        Dialog.loading.show("Fetching content...");
        let r = await requestGet(
          `/file?fs=${currentDrive}&name=${encodeURIComponent(editFile)}&action=edit`,
        );
        editor.value = r;
        editor.setAttribute("data-hash", calcHash(r));

        // Update line numbers
        updateLineNumbers();

        $(".act-save-edit-file").disabled = true;

        let serial = getSerialCommand(editFile);
        if (serial === undefined) {
          $(".act-run-edit-file").classList.add("hidden");
        } else {
          $(".act-run-edit-file").classList.remove("hidden");
        }

        Dialog.loading.hide();
        Dialog.show("editor");
      } catch (error) {
        console.error("Failed to open file for editing:", error);
        // Remove edit parameter from URL if file loading fails
        updateURL(currentDrive, currentPath, null);
      }
    }, 100); // Small delay to ensure the file list is loaded first
  }
})();


/* ==========================================================================
   SiberBox // SiberKonsey Dashboard Controller
   ========================================================================== */
function sbToast(msg) {
  const el = document.getElementById("sb-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window._sbToastTimer);
  window._sbToastTimer = setTimeout(() => el.classList.add("hidden"), 2400);
}

function sbLog(line) {
  const el = document.getElementById("sb-term-log");
  if (!el) return;
  const t = new Date().toLocaleTimeString();
  el.textContent += `\n[${t}] ${line}`;
  el.scrollTop = el.scrollHeight;
}

function sbSwitchTab(tab) {
  document.querySelectorAll(".sb-tab").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-tab") === tab);
  });
  document.querySelectorAll(".sb-pane").forEach((p) => {
    p.classList.toggle("active", p.id === "sb-tab-" + tab);
  });
}

async function sbCmd(cmnd) {
  if (!cmnd || !cmnd.trim()) return;
  const c = cmnd.trim();
  sbLog("> " + c);
  try {
    const fd = new URLSearchParams();
    fd.append("cmnd", c);
    const res = await fetch("/cm", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: fd.toString(),
    });
    const txt = await res.text();
    sbLog(txt || "OK");
    sbToast("Komut gonderildi: " + c);
  } catch (err) {
    sbLog("HATA: " + err.message);
    sbToast("Baglanti hatasi!");
  }
}

function sbLedHex(hex) {
  const clean = String(hex).replace(/^#/, "").trim();
  if (clean.length === 6) {
    sbCmd("led hex " + clean);
  }
}

function sbSendConsole() {
  const inp = document.getElementById("sb-term-inp");
  if (!inp || !inp.value.trim()) return;
  const val = inp.value.trim();
  inp.value = "";
  sbCmd(val);
}

function sbRunBadUsb() {
  const ta = document.getElementById("sb-badusb-txt");
  if (!ta || !ta.value.trim()) {
    sbToast("Once BadUSB scripti yaz!");
    return;
  }
  sbCmd("badusb run_from_buffer " + ta.value.trim());
}

function sbFmtBytes(b) {
  if (!b || b <= 0) return "0 KB";
  if (b >= 1048576) return (b / 1048576).toFixed(2) + " MB";
  return Math.round(b / 1024) + " KB";
}

function sbFmtUptime(sec) {
  sec = Number(sec) || 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}s ${m}dk` : `${m}dk ${s}sn`;
}

async function sbRefreshInfo() {
  try {
    const r = await fetch("/systeminfo");
    if (!r.ok) return;
    const d = await r.json();
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    if (d.chip) set("sb-chip", `${d.chip} @ ${d.cpuMhz || 240}MHz`);
    if (d.ip) {
      const rssiTxt = d.rssi ? ` (${d.rssi} dBm)` : " (AP)";
      set("sb-net-line", `${d.ssid || "SiberBox"}  |  ${d.ip}${rssiTxt}`);
    }
    if (d.heapTotal) set("sb-heap", `${sbFmtBytes(d.heapFree)} / ${sbFmtBytes(d.heapTotal)}`);
    if (d.psramTotal) set("sb-psram", `${sbFmtBytes(d.psramFree)} / ${sbFmtBytes(d.psramTotal)}`);
    if (d.LittleFS) set("sb-fs", `${d.LittleFS.used} / ${d.LittleFS.total}`);
    if (typeof d.uptime === "number") set("sb-uptime", sbFmtUptime(d.uptime));
  } catch (_) {}
}

async function sbScanWifi() {
  const btn = document.getElementById("sb-wifi-scan-btn");
  const st = document.getElementById("sb-wifi-status");
  const list = document.getElementById("sb-wifi-list");
  if (!btn || !st || !list) return;
  btn.disabled = true;
  st.textContent = "2.4 GHz aglar taraniyor...";
  try {
    for (let attempt = 0; attempt < 8; attempt++) {
      const r = await fetch("/api/wifiscan");
      const d = await r.json();
      if (d.status === "done") {
        const nets = (d.nets || []).sort((a, b) => b.rssi - a.rssi);
        st.textContent = `${nets.length} ag bulundu.`;
        list.innerHTML = nets
          .map((n) => {
            const name = n.ssid ? n.ssid.replace(/</g, "&lt;") : "(Gizli Ag)";
            const sec = n.enc === 0 ? "ACIK" : "WPA";
            return `<div class="sb-wifi-item">
              <div>
                <div class="sb-wifi-ssid">${name}</div>
                <div class="sb-wifi-meta">CH ${n.ch} | ${sec} | ${n.bssid}</div>
              </div>
              <div class="sb-wifi-rssi">${n.rssi} dBm</div>
            </div>`;
          })
          .join("");
        break;
      }
      await new Promise((res) => setTimeout(res, 1100));
    }
  } catch (e) {
    st.textContent = "Tarama hatasi: " + e.message;
  } finally {
    btn.disabled = false;
  }
}

window.addEventListener("load", () => {
  sbRefreshInfo();
  setInterval(sbRefreshInfo, 10000);
});


/* ==========================================================================
   SiberBox // Wi-Fi STA Connector & AI Assistant (Gemini + OpenAI)
   ========================================================================== */
window._sbLastWifiNets = [];
window._sbLastSysInfo = null;

function sbPickWifiSsid(ssid) {
  const inp = document.getElementById("sb-sta-ssid");
  if (inp) {
    inp.value = ssid;
    inp.focus();
    sbToast("SSID secildi: " + ssid);
  }
}

async function sbConnectSta() {
  const ssid = (document.getElementById("sb-sta-ssid")?.value || "").trim();
  const pwd = document.getElementById("sb-sta-pwd")?.value || "";
  const box = document.getElementById("sb-sta-status");
  const btn = document.getElementById("sb-sta-btn");
  if (!ssid) {
    sbToast("Wi-Fi / Hotspot adini gir!");
    return;
  }
  btn.disabled = true;
  box.classList.remove("hidden");
  box.textContent = `"${ssid}" agina baglaniliyor (AP+STA)...`;
  try {
    const fd = new URLSearchParams();
    fd.append("ssid", ssid);
    fd.append("pwd", pwd);
    const res = await fetch("/api/wifi/connect", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: fd.toString(),
    });
    const d = await res.json();
    if (!d.ok) {
      box.textContent = "Hata: " + (d.msg || "Baglanti baslatilamadi");
      btn.disabled = false;
      return;
    }
    let connected = false;
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      const sr = await fetch("/api/wifi/status");
      const sd = await sr.json();
      if (sd.connected && sd.ip) {
        connected = true;
        box.textContent = `BAGLANDI! Ag: ${sd.ssid} | IP: http://${sd.ip} (${sd.rssi} dBm)\nArtik telefonunu "${sd.ssid}" agina (veya Hotspot'una) alip http://siberbox.local veya http://${sd.ip} ile internetin kesilmeden baglanabilirsin!`;
        sbToast("Wi-Fi baglandi: " + sd.ip);
        sbRefreshInfo();
        break;
      }
      box.textContent = `"${ssid}" agina baglaniliyor... (${i + 1}/12)`;
    }
    if (!connected) {
      box.textContent = `"${ssid}" kaydedildi ama henuz IP alinamadi. Sifre dogruysa ve ag 2.4 GHz ise SiberBox acilista otomatik baglanir.`;
    }
  } catch (e) {
    box.textContent = "Istek hatasi: " + e.message;
  } finally {
    btn.disabled = false;
  }
}

// Override sbScanWifi item click to auto-fill SSID & cache nets for AI
const _origSbScanWifi = sbScanWifi;
sbScanWifi = async function () {
  const btn = document.getElementById("sb-wifi-scan-btn");
  const st = document.getElementById("sb-wifi-status");
  const list = document.getElementById("sb-wifi-list");
  if (!btn || !st || !list) return;
  btn.disabled = true;
  st.textContent = "2.4 GHz aglar taraniyor...";
  try {
    for (let attempt = 0; attempt < 8; attempt++) {
      const r = await fetch("/api/wifiscan");
      const d = await r.json();
      if (d.status === "done") {
        const nets = (d.nets || []).sort((a, b) => b.rssi - a.rssi);
        window._sbLastWifiNets = nets;
        st.textContent = `${nets.length} ag bulundu. Baglanmak istedigine dokun.`;
        list.innerHTML = nets
          .map((n) => {
            const rawName = n.ssid || "";
            const name = rawName ? rawName.replace(/</g, "&lt;") : "(Gizli Ag)";
            const safeAttr = rawName.replace(/'/g, "\\'");
            const sec = n.enc === 0 ? "ACIK" : "WPA";
            return `<div class="sb-wifi-item" style="cursor:pointer" onclick="sbPickWifiSsid('${safeAttr}')">
              <div>
                <div class="sb-wifi-ssid">${name}</div>
                <div class="sb-wifi-meta">CH ${n.ch} | ${sec} | ${n.bssid}</div>
              </div>
              <div class="sb-wifi-rssi">${n.rssi} dBm</div>
            </div>`;
          })
          .join("");
        break;
      }
      await new Promise((res) => setTimeout(res, 1100));
    }
  } catch (e) {
    st.textContent = "Tarama hatasi: " + e.message;
  } finally {
    btn.disabled = false;
  }
};

// --- SiberBox AI Assistant ---
const SB_AI_SYS_PROMPT = `Sen SiberBox-S3 (ESP32-S3-N16R8) donanim guvenlik asistanisin. Kisa, net Turkce cevap ver.
Cihazda dogrudan calistirabilecegin CLI komutlari:
- led hex <6_hane_hex>  |  led off
- tone <frekans_hz> <sure_ms>
- rf scan  |  rf rx 433920000  |  rf selftest
- ir rx  |  ir tx NEC 0x00 0x45
- nfc read  |  nfc info  |  nfc test
- arp  |  i2c  |  info  |  free  |  reboot
- badusb run_from_buffer <ducky_script>
Kullanici cihazda bir islem yaptirmak isterse, calistirilacak komutlari tek satirda bir komut olacak sekilde mutlaka \`\`\`siberbox ... \`\`\` kod blogu icine yaz.`;

function sbLoadAiConfig() {
  const prov = localStorage.getItem("sb_ai_provider") || "openrouter";
  const defModel = prov === "openrouter" ? "openrouter/free" : prov === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini";
  const model = localStorage.getItem("sb_ai_model") || defModel;
  const url = localStorage.getItem("sb_ai_url") || "https://api.openai.com/v1/chat/completions";
  const key = localStorage.getItem("sb_ai_key") || "";
  const pEl = document.getElementById("sb-ai-provider");
  const mEl = document.getElementById("sb-ai-model");
  const uEl = document.getElementById("sb-ai-url");
  const kEl = document.getElementById("sb-ai-key");
  const orRow = document.getElementById("sb-or-row");
  const orSel = document.getElementById("sb-or-select");
  if (pEl) pEl.value = prov;
  if (mEl) mEl.value = model;
  if (orRow) orRow.classList.toggle("hidden", prov !== "openrouter");
  if (orSel && prov === "openrouter") {
    const hasOpt = Array.from(orSel.options).some((o) => o.value === model);
    if (hasOpt) orSel.value = model;
  }
  if (uEl) {
    uEl.value = url;
    uEl.classList.toggle("hidden", prov !== "openai");
  }
  if (kEl) kEl.value = key;
  if (key) {
    document.getElementById("sb-ai-cfg")?.classList.add("hidden");
  }
}

function sbOrModelPicked() {
  const sel = document.getElementById("sb-or-select");
  const mEl = document.getElementById("sb-ai-model");
  if (sel && mEl && sel.value) {
    mEl.value = sel.value;
    localStorage.setItem("sb_ai_model", sel.value);
    sbToast("Model secildi: " + sel.value);
  }
}

async function sbFetchOpenRouterFree() {
  const btn = document.getElementById("sb-or-refresh");
  const sel = document.getElementById("sb-or-select");
  if (!sel) return;
  if (btn) btn.disabled = true;
  sbToast("OpenRouter ucretsiz modeller cekiliyor...");
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models");
    const data = await res.json();
    const freeModels = (data.data || [])
      .filter((m) => m.id && (m.id.endsWith(":free") || (m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0)))
      .sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
    sel.innerHTML = '<option value="openrouter/free">openrouter/free (Otomatik En Iyi Ucretsiz)</option>';
    freeModels.forEach((m) => {
      if (m.id === "openrouter/free") return;
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = (m.name || m.id).replace(/\s*\(free\)/i, "") + " (:free)";
      sel.appendChild(opt);
    });
    const cur = document.getElementById("sb-ai-model")?.value;
    if (cur && Array.from(sel.options).some((o) => o.value === cur)) sel.value = cur;
    sbToast(`${freeModels.length} ucretsiz model yuklendi!`);
  } catch (e) {
    sbToast("Liste alinamadi (internet acik mi?)");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function sbAiProviderChanged() {
  const prov = document.getElementById("sb-ai-provider")?.value || "openrouter";
  const mEl = document.getElementById("sb-ai-model");
  const uEl = document.getElementById("sb-ai-url");
  const orRow = document.getElementById("sb-or-row");
  if (orRow) orRow.classList.toggle("hidden", prov !== "openrouter");
  if (mEl) {
    mEl.value = prov === "openrouter" ? (document.getElementById("sb-or-select")?.value || "openrouter/free") : prov === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini";
  }
  if (uEl) uEl.classList.toggle("hidden", prov !== "openai");
}

function sbSaveAiConfig() {
  const prov = document.getElementById("sb-ai-provider")?.value || "openrouter";
  const defModel = prov === "openrouter" ? "openrouter/free" : prov === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini";
  const model = (document.getElementById("sb-ai-model")?.value || "").trim() || defModel;
  const url = (document.getElementById("sb-ai-url")?.value || "").trim() || "https://api.openai.com/v1/chat/completions";
  const key = (document.getElementById("sb-ai-key")?.value || "").trim();
  localStorage.setItem("sb_ai_provider", prov);
  localStorage.setItem("sb_ai_model", model);
  localStorage.setItem("sb_ai_url", url);
  localStorage.setItem("sb_ai_key", key);
  document.getElementById("sb-ai-cfg")?.classList.add("hidden");
  sbToast("AI ayarlari kaydedildi!");
}

function sbClearAiChat() {
  const chat = document.getElementById("sb-ai-chat");
  if (chat) chat.innerHTML = '<div class="sb-ai-msg sb-ai-bot">Sohbet temizlendi. Ne yaptiralim?</div>';
}

function sbAppendAiMsg(role, text) {
  const chat = document.getElementById("sb-ai-chat");
  if (!chat) return;
  const div = document.createElement("div");
  div.className = "sb-ai-msg " + (role === "user" ? "sb-ai-user" : "sb-ai-bot");
  div.textContent = text;

  if (role === "bot") {
    const m = text.match(/```(?:siberbox|badusb)?\s*\n([\s\S]*?)```/i);
    if (m && m[1] && m[1].trim()) {
      const cmdBlock = m[1].trim();
      const btn = document.createElement("button");
      btn.className = "sb-ai-run-btn";
      btn.textContent = "SiberBox'ta Calistir";
      btn.onclick = async () => {
        const lines = cmdBlock.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        for (const l of lines) {
          await sbCmd(l);
          await new Promise((r) => setTimeout(r, 250));
        }
      };
      div.appendChild(document.createElement("br"));
      div.appendChild(btn);
    }
  }
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

async function sbAiQuick(kind) {
  if (kind === "wifi") {
    if (!window._sbLastWifiNets.length) {
      sbToast("Once aglar taraniyor...");
      await sbScanWifi();
    }
    const summary = window._sbLastWifiNets.slice(0, 12).map((n) => `${n.ssid || "(gizli)"} CH${n.ch} ${n.rssi}dBm ${n.enc === 0 ? "ACIK" : "WPA"}`).join("\n");
    return sbSendAi(`Su Wi-Fi tarama sonuclarini guvenlik acisindan kisa analiz et:\n${summary || "Ag bulunamadi"}`);
  }
  if (kind === "sys") {
    const r = await fetch("/systeminfo").then((x) => x.json()).catch(() => ({}));
    return sbSendAi(`SiberBox sistem bilgilerini ozetle: ${JSON.stringify(r)}`);
  }
  if (kind === "led") {
    return sbSendAi("SiberBox LED'ini siber yesil (#00ff88) yapip 1400Hz 150ms bip calan komutu ver.");
  }
  if (kind === "badusb") {
    return sbSendAi("Windows'ta Notepad acip 'SiberBox Hazir!' yazan zararsiz test BadUSB komutu ver.");
  }
}

async function sbSendAi(overridePrompt) {
  const inp = document.getElementById("sb-ai-inp");
  const btn = document.getElementById("sb-ai-send");
  const prompt = (overridePrompt || inp?.value || "").trim();
  if (!prompt) return;
  if (!overridePrompt && inp) inp.value = "";

  const prov = localStorage.getItem("sb_ai_provider") || "openrouter";
  const defModel = prov === "openrouter" ? "openrouter/free" : prov === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini";
  const model = localStorage.getItem("sb_ai_model") || defModel;
  const url = prov === "openrouter"
    ? "https://openrouter.ai/api/v1/chat/completions"
    : (localStorage.getItem("sb_ai_url") || "https://api.openai.com/v1/chat/completions");
  const key = localStorage.getItem("sb_ai_key") || "";

  if (!key) {
    document.getElementById("sb-ai-cfg")?.classList.remove("hidden");
    sbToast("Once API anahtarini girip kaydet!");
    return;
  }

  sbAppendAiMsg("user", prompt);
  if (btn) btn.disabled = true;

  try {
    let reply = "";
    if (prov === "gemini") {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SB_AI_SYS_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Gemini API hatasi");
      reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "(Bos yanit)";
    } else {
      const headers = {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      };
      if (prov === "openrouter") {
        headers["HTTP-Referer"] = "https://siberkonsey.com";
        headers["X-Title"] = "SiberBox AI";
      }
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: SB_AI_SYS_PROMPT },
            { role: "user", content: prompt },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "API hatasi");
      reply = data.choices?.[0]?.message?.content || "(Bos yanit)";
    }
    sbAppendAiMsg("bot", reply);
  } catch (err) {
    sbAppendAiMsg("bot", "Hata: " + err.message + "\n(Not: Telefonunun interneti acik olmali — Wi-Fi sekmesinden STA/Hotspot moduna baglan!)");
  } finally {
    if (btn) btn.disabled = false;
  }
}

window.addEventListener("load", () => {
  sbLoadAiConfig();
});


/* ==========================================================================
   SiberBox // Live Serial Log Poller (/api/log) & RF/IR/NFC AI Bridge
   ========================================================================== */
window._sbLastLiveLog = "";

async function sbPollLiveLog() {
  try {
    const r = await fetch("/api/log");
    if (!r.ok) return;
    const txt = await r.text();
    if (txt === window._sbLastLiveLog) return;
    window._sbLastLiveLog = txt;
    const display = txt.trim() || "[SiberBox] Henuz cihaz ciktisi yok. Bir komut calistirin.";
    for (const id of ["sb-rf-log", "sb-term-log"]) {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = display;
        el.scrollTop = el.scrollHeight;
      }
    }
  } catch (_) {}
}

async function sbClearLiveLog() {
  try {
    await fetch("/api/log/clear", { method: "POST" });
  } catch (_) {}
  window._sbLastLiveLog = "";
  for (const id of ["sb-rf-log", "sb-term-log"]) {
    const el = document.getElementById(id);
    if (el) el.textContent = "[SiberBox] Cikti temizlendi.";
  }
  sbToast("Terminal temizlendi");
}

async function sbAiAnalyzeLog() {
  await sbPollLiveLog();
  sbSwitchTab("ai");
  const logTxt = (window._sbLastLiveLog || "").trim().slice(-1500);
  if (!logTxt) {
    return sbSendAi("SiberBox'ta henuz canli terminal ciktisi yok. RF (CC1101), IR ve NFC (PN532) icin hangi komutlari denemeliyim?");
  }
  return sbSendAi(`SiberBox cihazinin son canli terminal ciktisini analiz et, ne okundugunu / ne bulundugunu acikla ve sonraki adimi oner:\n\`\`\`\n${logTxt}\n\`\`\``);
}

// Enhance sbAiQuick with RF, IR, NFC shortcuts
const _origSbAiQuick = sbAiQuick;
sbAiQuick = async function (kind) {
  if (kind === "rf") {
    return sbSendAi("CC1101 Sub-GHz modulu ile 433.92 MHz sinyal tarama ve test etme komutlarini ver (calistirilabilir siberbox blogu ile).");
  }
  if (kind === "ir") {
    return sbSendAi("SiberBox IR alicisi (GPIO 6) ile kumanda sinyali okuma ve NEC sinyal gonderme komutlarini ver.");
  }
  if (kind === "nfc") {
    return sbSendAi("PN532 NFC modulu ile kart okuma, kart bilgisi alma ve donanim testi yapma komutlarini ver.");
  }
  return _origSbAiQuick(kind);
};

// Trigger an immediate log poll shortly after any command is sent
const _origSbCmd = sbCmd;
sbCmd = async function (cmnd) {
  await _origSbCmd(cmnd);
  setTimeout(sbPollLiveLog, 350);
  setTimeout(sbPollLiveLog, 1200);
};

window.addEventListener("load", () => {
  sbPollLiveLog();
  setInterval(sbPollLiveLog, 1500);
});


/* ==========================================================================
   SiberBox // Log Export (Phone Download + On-Device SD/LittleFS Save)
   ========================================================================== */
function sbTriggerDownload(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sbStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function sbDownloadLiveLog(tag) {
  await sbPollLiveLog();
  const txt = (window._sbLastLiveLog || "").trim();
  if (!txt) {
    sbToast("Indirilecek log henuz bos!");
    return;
  }
  const fname = `siberbox_${tag || "log"}_${sbStamp()}.log`;
  sbTriggerDownload(fname, txt + "\n");
  sbToast("Indirildi: " + fname);
}

async function sbSaveLogToDevice(tag) {
  try {
    const fd = new URLSearchParams();
    fd.append("tag", tag || "capture");
    const r = await fetch("/api/log/save", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: fd.toString(),
    });
    const d = await r.json();
    if (!d.ok) {
      sbToast("Hata: " + (d.msg || "Kaydedilemedi"));
      return;
    }
    sbToast(`Kaydedildi (${d.fs}): ${d.path}`);
  } catch (e) {
    sbToast("Kayit hatasi: " + e.message);
  }
}

function sbExportWifiLog() {
  const nets = window._sbLastWifiNets || [];
  if (!nets.length) {
    sbToast("Once 'Aglari Tara'ya bas!");
    return;
  }
  const header = `# SiberBox Wi-Fi Tarama Raporu (${new Date().toLocaleString()})\n# SSID | BSSID | CH | RSSI | GUVENLIK\n`;
  const rows = nets.map((n) => `${n.ssid || "(gizli)"} | ${n.bssid} | CH${n.ch} | ${n.rssi} dBm | ${n.enc === 0 ? "ACIK" : "WPA"}`).join("\n");
  const fname = `siberbox_wifi_${sbStamp()}.log`;
  sbTriggerDownload(fname, header + rows + "\n");
  sbToast("Wi-Fi raporu indirildi!");
}

async function sbSniffAndShow(cmd) {
  await sbCmd(cmd);
  sbSwitchTab("console");
  sbToast("Komut baslatildi — canli log burada akiyor");
}
