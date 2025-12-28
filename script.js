// Geometric Cipher Implementation

let currentMode = "encrypt";
let zoomLevel = 1.0;
let panOffset = { x: 0, y: 0 };
let isDragging = false;
let dragStart = { x: 0, y: 0 };

// State management
const defaultState = {
    encrypt: {
        text: "Ciphertext",
        shape: 5,
        startingPos: 0,
        clockwise: true,
        turnLeft: true,
        useCipher: false
    },
    decrypt: {
        text: "",
        shape: 5,
        startingPos: 0,
        clockwise: true,
        turnLeft: true,
        useCipher: false
    }
};

// Load state from localStorage
function loadState() {
    const saved = localStorage.getItem("geometricCipherState");
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (e) {
            return { ...defaultState };
        }
    }
    return { ...defaultState };
}

// Save state to localStorage
function saveState(state) {
    localStorage.setItem("geometricCipherState", JSON.stringify(state));
}

let appState = loadState();

// Helper function to process text blocks
function processText(txt, n, shape, startingPos, clockwise, turnLeft, cipherFn, deciphering = false) {
    txt = !deciphering ? cipherFn(txt, n) : txt;

    if (txt.length < shape) {
        const padding = !deciphering ? Array(shape - txt.length).fill("") : Array(shape - txt.length).fill(null);
        txt = txt.concat(padding);
    }

    if (!clockwise) {
        txt = txt.slice().reverse();
    }

    const rotation = (startingPos + (turnLeft ? n : -n) / 2 + (clockwise ? 1 : 0)) % shape;
    txt = txt.slice(rotation).concat(txt.slice(0, rotation));

    const processedText = [];
    if (n % 2) {
        processedText.push([txt[0]]);
        txt = txt.slice(1);
    }

    for (let i = 0; i < Math.floor(txt.length / 2); i++) {
        processedText.push([txt[txt.length - i - 1], txt[i]]);
    }

    if (txt.length % 2) {
        processedText.push([txt[Math.floor(txt.length / 2)]]);
    }

    const ret = {};
    for (let i = 0; i < processedText.length; i++) {
        const angle = Math.PI / 2 + (Math.PI * (((n + 1) % 2) + i * 2)) / shape;
        const radius = Math.pow(Math.cos(Math.PI / shape), -n);
        const key = parseFloat((radius * Math.sin(angle)).toFixed(10));
        ret[key] = processedText[i];
    }

    return ret;
}

// Caesar cipher function
function cipher1(txt, i) {
    return txt.map((c) => {
        if (c >= "A" && c <= "Z") {
            return String.fromCharCode(((c.charCodeAt(0) - 65 + i) % 26) + 65);
        } else if (c >= "a" && c <= "z") {
            return String.fromCharCode(((c.charCodeAt(0) - 97 + i) % 26) + 97);
        } else if (c >= "0" && c <= "9") {
            return String((((c.charCodeAt(0) - 48 + i) % 10) + 10) % 10);
        }
        return c;
    });
}

// Caesar decipher function
function decipher1(txt, i) {
    return txt.map((c) => {
        if (c >= "A" && c <= "Z") {
            return String.fromCharCode(((c.charCodeAt(0) - 65 - i + 26) % 26) + 65);
        } else if (c >= "a" && c <= "z") {
            return String.fromCharCode(((c.charCodeAt(0) - 97 - i + 26) % 26) + 97);
        } else if (c >= "0" && c <= "9") {
            return String((((c.charCodeAt(0) - 48 - i) % 10) + 10) % 10);
        }
        return c;
    });
}

// Identity cipher (no transformation)
function identityCipher(txt, i) {
    return txt;
}

// Main encryption function
function geometricCipher(text, shape = 4, startingPos = 0, clockwise = true, turnLeft = true, cipherFn = identityCipher) {
    const textArray = text.split("");
    const numBlocks = Math.ceil(textArray.length / shape);
    const processedBlocks = [];

    for (let n = 0; n < numBlocks; n++) {
        const block = textArray.slice(shape * n, shape * (n + 1));
        processedBlocks.push(processText(block, n, shape, startingPos, clockwise, turnLeft, cipherFn));
    }

    const combined = {};
    for (const block of processedBlocks) {
        for (const [key, pair] of Object.entries(block)) {
            if (!combined[key]) {
                combined[key] = [];
            }
            combined[key].unshift(pair[0]);
            if (pair.length > 1) {
                combined[key].push(pair[1]);
            }
        }
    }

    const sortedKeys = Object.keys(combined)
        .map(Number)
        .sort((a, b) => b - a);
    return sortedKeys.map((key) => combined[key].join("")).join("");
}

// Main decryption function
function geometricDecipher(text, shape = 4, startingPos = 0, clockwise = true, turnLeft = true, decipherFn = identityCipher) {
    const order = Array.from({ length: text.length }, (_, i) => i);
    const numBlocks = Math.ceil(order.length / shape);
    const processedBlocks = [];

    for (let n = 0; n < numBlocks; n++) {
        const block = order.slice(shape * n, shape * (n + 1));
        processedBlocks.push(processText(block, n, shape, startingPos, clockwise, turnLeft, identityCipher, true));
    }

    const combined = {};
    for (const block of processedBlocks) {
        for (const [key, pair] of Object.entries(block)) {
            if (!combined[key]) {
                combined[key] = [];
            }
            combined[key].unshift(pair[0]);
            if (pair.length > 1) {
                combined[key].push(pair[1]);
            }
        }
    }

    const txt = Array(text.length).fill(null);
    let k = 0;
    const sortedKeys = Object.keys(combined)
        .map(Number)
        .sort((a, b) => b - a);

    for (const key of sortedKeys) {
        for (const j of combined[key]) {
            if (j !== null) {
                txt[j] = text[k];
                k++;
            }
        }
    }

    const beforeDecipher = txt.join("");
    const txtBlocks = [];
    for (let n = 0; n < Math.ceil(txt.length / shape); n++) {
        txtBlocks.push(txt.slice(shape * n, shape * (n + 1)));
    }

    const finalText = txtBlocks.map((block, i) => decipherFn(block, i).join("")).join("");

    return {
        result: finalText,
        beforeDecipher: beforeDecipher,
        blocks: txtBlocks
    };
}

// Visualization function
function visualizeGeometricCipher(text, shape = 4, startingPos = 0, clockwise = true, turnLeft = true, cipherFn = identityCipher) {
    const canvas = document.getElementById("canvas");
    const ctx = canvas.getContext("2d");
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(centerX + panOffset.x, centerY + panOffset.y);
    ctx.scale(zoomLevel, zoomLevel);

    const textArray = text.split("");
    const maxN = Math.ceil(textArray.length / shape);
    const maxRadius = Math.pow(Math.cos(Math.PI / shape), -(maxN - 1));
    const scale = Math.min(250 / maxRadius, 250 / maxRadius);

    for (let n = 0; n < maxN; n++) {
        const block = textArray.slice(shape * n, shape * (n + 1));
        drawShape(ctx, block, n, shape, startingPos, clockwise, turnLeft, cipherFn, maxN, scale);
    }

    ctx.restore();
}

function drawShape(ctx, txt, n, shape, startingPos, clockwise, turnLeft, cipherFn, maxN, scale) {
    const colorRatio = maxN > 1 ? n / (maxN - 1) : 0;
    const colorR = Math.floor(colorRatio * 255);
    const colorB = Math.floor((1 - colorRatio) * 255);

    txt = cipherFn(txt, n);
    if (txt.length < shape) {
        txt = txt.concat(Array(shape - txt.length).fill(""));
    }
    if (!clockwise) {
        txt = txt.slice().reverse();
    }

    const rotation = (startingPos + (turnLeft ? n : -n) / 2 + (clockwise ? 1 : 0)) % shape;
    txt = txt.slice(rotation).concat(txt.slice(0, rotation));

    const processedText = [];
    if (n % 2) {
        processedText.push([txt[0]]);
        txt = txt.slice(1);
    }

    for (let i = 0; i < Math.floor(txt.length / 2); i++) {
        processedText.push([txt[txt.length - i - 1], txt[i]]);
    }

    if (txt.length % 2) {
        processedText.push([txt[Math.floor(txt.length / 2)]]);
    }

    const radius = Math.pow(Math.cos(Math.PI / shape), -n) * scale;

    // Draw polygon - oriented to match letter positions
    ctx.beginPath();
    ctx.strokeStyle = `rgba(${colorR}, 0, ${colorB}, 0.5)`;
    ctx.lineWidth = 2;

    // Calculate the starting angle to align first vertex with first letter pair
    // Each shape rotates progressively based on n
    // Letters start at PI/2, and polygon orientation changes by (n+1) * PI/shape
    const startAngle = Math.PI / 2 + (Math.PI / shape) * (n + 1);

    for (let i = 0; i <= shape; i++) {
        const angle = startAngle + (2 * Math.PI * i) / shape;
        const x = radius * Math.cos(angle);
        const y = -radius * Math.sin(angle);
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.stroke();

    // Draw text
    ctx.font = "bold 32px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = `rgb(${colorR}, 0, ${colorB})`;

    for (let i = 0; i < processedText.length; i++) {
        const pair = processedText[i];
        const angle = Math.PI / 2 + (Math.PI * (((n + 1) % 2) + i * 2)) / shape;
        const r = Math.pow(Math.cos(Math.PI / shape), -n) * scale;
        const y = r * Math.sin(angle);
        const xRadius = Math.sqrt(Math.max(r * r - y * y, 0));

        for (let index = 0; index < pair.length; index++) {
            const letter = pair[index];
            let x = index % 2 === 1 ? xRadius : -xRadius;
            if (pair.length === 1) {
                x = 0;
            }
            ctx.fillText(letter, x, -y);
        }
    }
}

// Save current UI state
function saveCurrentState() {
    const text = document.getElementById("inputText").value;
    const shape = parseInt(document.getElementById("shape").value);
    const startingPos = parseInt(document.getElementById("startingPos").value);
    const clockwise = document.getElementById("clockwise").checked;
    const turnLeft = document.getElementById("turnLeft").checked;
    const useCipher = document.getElementById("useCipher").checked;

    appState[currentMode] = {
        text,
        shape,
        startingPos,
        clockwise,
        turnLeft,
        useCipher
    };

    saveState(appState);
}

// Load UI state for current mode
function loadCurrentModeState() {
    const state = appState[currentMode];
    document.getElementById("inputText").value = state.text;
    document.getElementById("shape").value = state.shape;
    document.getElementById("startingPos").value = state.startingPos;
    document.getElementById("clockwise").checked = state.clockwise;
    document.getElementById("turnLeft").checked = state.turnLeft;
    document.getElementById("useCipher").checked = state.useCipher;
}

// Event handlers
function updateOutput() {
    const text = document.getElementById("inputText").value;
    const shape = parseInt(document.getElementById("shape").value);
    const startingPos = parseInt(document.getElementById("startingPos").value);
    const clockwise = document.getElementById("clockwise").checked;
    const turnLeft = document.getElementById("turnLeft").checked;
    const useCipher = document.getElementById("useCipher").checked;

    // Save state whenever output updates
    saveCurrentState();

    const cipherFn = useCipher ? cipher1 : identityCipher;
    const decipherFn = useCipher ? decipher1 : identityCipher;

    let result;
    if (currentMode === "encrypt") {
        result = geometricCipher(text, shape, startingPos, clockwise, turnLeft, cipherFn);
        document.getElementById("outputText").value = result;
        document.getElementById("decipherInfo").style.display = "none";
        visualizeGeometricCipher(text, shape, startingPos, clockwise, turnLeft, cipherFn);
    } else {
        const decipherResult = geometricDecipher(text, shape, startingPos, clockwise, turnLeft, decipherFn);
        document.getElementById("outputText").value = decipherResult.result;
        document.getElementById("beforeDecipher").textContent = decipherResult.beforeDecipher;
        document.getElementById("decipherInfo").style.display = useCipher ? "block" : "none";

        // For visualization in decrypt mode, show the encrypted text arrangement
        visualizeGeometricCipher(text, shape, startingPos, clockwise, turnLeft, identityCipher);
    }
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
    // Load initial state for current mode
    loadCurrentModeState();

    // Mode buttons
    document.getElementById("encryptBtn").addEventListener("click", () => {
        if (currentMode !== "encrypt") {
            currentMode = "encrypt";
            document.getElementById("encryptBtn").classList.add("active");
            document.getElementById("decryptBtn").classList.remove("active");
            loadCurrentModeState();
            updateOutput();
        }
    });

    document.getElementById("decryptBtn").addEventListener("click", () => {
        if (currentMode !== "decrypt") {
            currentMode = "decrypt";
            document.getElementById("decryptBtn").classList.add("active");
            document.getElementById("encryptBtn").classList.remove("active");
            loadCurrentModeState();
            updateOutput();
        }
    });

    // Input listeners
    document.getElementById("inputText").addEventListener("input", updateOutput);
    document.getElementById("shape").addEventListener("input", updateOutput);
    document.getElementById("startingPos").addEventListener("input", updateOutput);
    document.getElementById("clockwise").addEventListener("change", updateOutput);
    document.getElementById("turnLeft").addEventListener("change", updateOutput);
    document.getElementById("useCipher").addEventListener("change", updateOutput);

    // Copy button
    document.getElementById("copyBtn").addEventListener("click", () => {
        const output = document.getElementById("outputText");
        output.select();
        document.execCommand("copy");

        const btn = document.getElementById("copyBtn");
        const originalText = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
            btn.textContent = originalText;
        }, 2000);
    });

    // Zoom controls
    document.getElementById("zoomInBtn").addEventListener("click", () => {
        zoomLevel *= 1.2;
        updateOutput();
    });

    document.getElementById("zoomOutBtn").addEventListener("click", () => {
        zoomLevel /= 1.2;
        updateOutput();
    });

    document.getElementById("resetZoomBtn").addEventListener("click", () => {
        zoomLevel = 1.0;
        panOffset = { x: 0, y: 0 };
        updateOutput();
    });

    // Canvas drag functionality
    const canvas = document.getElementById("canvas");

    canvas.addEventListener("mousedown", (e) => {
        isDragging = true;
        dragStart = {
            x: e.clientX - panOffset.x,
            y: e.clientY - panOffset.y
        };
        canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("mousemove", (e) => {
        if (isDragging) {
            panOffset = {
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            };
            updateOutput();
        }
    });

    canvas.addEventListener("mouseup", () => {
        isDragging = false;
        canvas.style.cursor = "grab";
    });

    canvas.addEventListener("mouseleave", () => {
        isDragging = false;
        canvas.style.cursor = "grab";
    });

    // Scroll to zoom
    canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
        zoomLevel *= zoomFactor;
        updateOutput();
    });

    // Set initial cursor
    canvas.style.cursor = "grab";

    // Initial render
    updateOutput();
});
