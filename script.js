let fields = [
    null, "circle", "circle",
    null, null, null,
    null, "cross", "cross"
];

let scoreCircle = 0;
let scoreCross = 0;
let scoreDraw = 0;

let currentPlayer = "circle";
let gameOver = false;

let confettiParticles = [];
let confettiAnimationId = null;

function init() {
    render();
    fillBoard();
    updateStatus();
    updateScoreboard();
}

window.addEventListener("resize", () => {
    const canvas = document.getElementById("confetti-canvas");
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
});

function startConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    const ctx = canvas.getContext("2d");

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    confettiParticles = [];

    const colors = ["#00b0ef", "#ffc000", "#ffffff"];

    // Mittelpunkt des Spielfelds berechnen
    const board = document.querySelector(".board-wrapper");
    const rect = board.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    for (let i = 0; i < 180; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 6;

        confettiParticles.push({
            x: centerX,
            y: centerY,
            size: 6 + Math.random() * 6,
            speedX: Math.cos(angle) * speed,
            speedY: Math.sin(angle) * speed,
            gravity: 0.15,
            rotation: Math.random() * 360,
            rotationSpeed: -10 + Math.random() * 20,
            color: colors[Math.floor(Math.random() * colors.length)],
            opacity: 1
        });
    }

    const startTime = Date.now();
    const duration = 1800;

    function animate() {
        const elapsed = Date.now() - startTime;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        confettiParticles.forEach((p) => {
            p.x += p.speedX;
            p.y += p.speedY;

            // Gravitation (leichtes Runterfallen nach Explosion)
            p.speedY += p.gravity;

            p.rotation += p.rotationSpeed;

            drawConfettiParticle(ctx, p);
        });

        if (elapsed < duration) {
            confettiAnimationId = requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            confettiParticles = [];
            confettiAnimationId = null;
        }
    }

    if (confettiAnimationId) {
        cancelAnimationFrame(confettiAnimationId);
    }

    animate();
}

function drawConfettiParticle(ctx, particle) {
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate((particle.rotation * Math.PI) / 180);
    ctx.globalAlpha = particle.opacity;
    ctx.fillStyle = particle.color;
    ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.6);
    ctx.restore();
}

function triggerBounce() {
    const board = document.querySelector(".board-wrapper");

    board.classList.add("bounce");

    setTimeout(() => {
        board.classList.remove("bounce");
    }, 300);
}

function updateScoreboard() {
    const circleEl = document.getElementById("scoreCircle");
    const crossEl = document.getElementById("scoreCross");
    const drawEl = document.getElementById("scoreDraw");

    circleEl.innerHTML = scoreCircle;
    crossEl.innerHTML = scoreCross;
    drawEl.innerHTML = scoreDraw;

    const circleBox = circleEl.parentElement;
    const crossBox = crossEl.parentElement;

    // vorherige Highlights entfernen
    circleBox.classList.remove("score-leading");
    crossBox.classList.remove("score-leading");

    // neuen Leader setzen
    if (scoreCircle > scoreCross) {
        circleBox.classList.add("score-leading");
    } else if (scoreCross > scoreCircle) {
        crossBox.classList.add("score-leading");
    }
}

function resetScore() {
    scoreCircle = 0;
    scoreCross = 0;
    scoreDraw = 0;
    updateScoreboard();
}

function render() {
    let html = `
        <div class="board-wrapper">
            <table>
    `;

    for (let i = 0; i < 3; i++) {
        html += "<tr>";

        for (let j = 0; j < 3; j++) {
            let index = i * 3 + j;
            html += `<td onclick="handleClick(this, ${index})"></td>`;
        }

        html += "</tr>";
    }

    html += `
            </table>
            <div id="winner-line"></div>
        </div>
    `;

    document.getElementById("container").innerHTML = html;
}

function fillBoard() {
    let cells = document.querySelectorAll("td");

    cells.forEach((cell, index) => {
        cell.innerHTML = "";
        cell.classList.remove("empty", "winner-field");
        cell.onmouseenter = null;
        cell.onmouseleave = null;

        if (fields[index] === "circle") {
            cell.innerHTML = generateCircleSVG();
        } else if (fields[index] === "cross") {
            cell.innerHTML = generateCrossSVG();
        } else {
            cell.classList.add("empty");
            addPreview(cell, index);
        }
    });
}

function handleClick(element, index) {
    if (gameOver) return;
    if (fields[index] !== null) return;

    fields[index] = currentPlayer;

    if (currentPlayer === "circle") {
        element.innerHTML = generateCircleSVG();
        currentPlayer = "cross";
    } else {
        element.innerHTML = generateCrossSVG();
        currentPlayer = "circle";
    }

    element.classList.remove("empty");
    element.onmouseenter = null;
    element.onmouseleave = null;

    const winner = checkWinner();

    if (winner) {
    gameOver = true;
    drawWinnerLine(winner);
    highlightWinnerFields(winner.combo);
    updateStatus(winner);
    removeAllHoverEffects();
    disableBoard();
    triggerBounce();
    if (winner.winner === "circle") {
        scoreCircle++;
    } else {
        scoreCross++;
    }

    updateScoreboard();
    startConfetti();

    setTimeout(() => {
        showResultPanel(winner);
    }, 700);

    return;
    }

    if (isDraw()) {
        gameOver = true;
        updateStatus("draw");
        removeAllHoverEffects();
        disableBoard();

        scoreDraw++;
        updateScoreboard();

        setTimeout(() => {
            showResultPanel("draw");
        }, 500);

        return;
    }
    updatePreviews();
    updateStatus();
}

function checkWinner() {
    const winningCombinations = [
        { combo: [0, 1, 2], line: "row-0" },
        { combo: [3, 4, 5], line: "row-1" },
        { combo: [6, 7, 8], line: "row-2" },
        { combo: [0, 3, 6], line: "col-0" },
        { combo: [1, 4, 7], line: "col-1" },
        { combo: [2, 5, 8], line: "col-2" },
        { combo: [0, 4, 8], line: "diag-0" },
        { combo: [2, 4, 6], line: "diag-1" }
    ];

    for (let i = 0; i < winningCombinations.length; i++) {
        const combination = winningCombinations[i];
        const [a, b, c] = combination.combo;

        if (
            fields[a] !== null &&
            fields[a] === fields[b] &&
            fields[a] === fields[c]
        ) {
            return {
                line: combination.line,
                winner: fields[a],
                combo: combination.combo
            };
        }
    }

    return null;
}

function isDraw() {
    return fields.every(field => field !== null);
}

function drawWinnerLine(winnerData) {
    const line = document.getElementById("winner-line");
    line.className = "";
    line.classList.add("winner-line", winnerData.line);

    if (winnerData.winner === "circle") {
        line.classList.add("line-circle");
    } else {
        line.classList.add("line-cross");
    }
}

function highlightWinnerFields(combo) {
    const cells = document.querySelectorAll("td");

    combo.forEach(index => {
        cells[index].classList.add("winner-field");
    });
}

function updateStatus(result = null) {
    const status = document.getElementById("status");

    if (result === "draw") {
        status.innerHTML = "Unentschieden";
        return;
    }

    if (result && result.winner === "circle") {
        status.innerHTML = "Kreis gewinnt";
        return;
    }

    if (result && result.winner === "cross") {
        status.innerHTML = "Kreuz gewinnt";
        return;
    }

    if (currentPlayer === "circle") {
        status.innerHTML = "Kreis ist am Zug";
    } else {
        status.innerHTML = "Kreuz ist am Zug";
    }
}

function addPreview(cell, index) {
    cell.onmouseenter = () => {
        if (gameOver) return;
        if (fields[index] !== null) return;

        if (currentPlayer === "circle") {
            cell.innerHTML = generateCirclePreviewSVG();
        } else {
            cell.innerHTML = generateCrossPreviewSVG();
        }
    };

    cell.onmouseleave = () => {
        if (gameOver) return;
        if (fields[index] !== null) return;

        cell.innerHTML = "";
    };
}

function updatePreviews() {
    let cells = document.querySelectorAll("td");

    cells.forEach((cell, index) => {
        if (fields[index] === null) {
            cell.innerHTML = "";
            cell.classList.add("empty");
            addPreview(cell, index);
        }
    });
}

function removeAllHoverEffects() {
    let cells = document.querySelectorAll("td");

    cells.forEach(cell => {
        cell.onmouseenter = null;
        cell.onmouseleave = null;
    });
}

function showResultPanel(result) {
    const panel = document.getElementById("resultPanel");
    const text = document.getElementById("resultText");

    text.className = "result-text";

    if (result === "draw") {
        text.innerHTML = "Unentschieden";
        text.classList.add("text-draw");
    } else if (result.winner === "circle") {
        text.innerHTML = "Kreis gewinnt";
        text.classList.add("text-circle");
    } else {
        text.innerHTML = "Kreuz gewinnt";
        text.classList.add("text-cross");
    }

    panel.classList.remove("d-none");

    requestAnimationFrame(() => {
        panel.classList.add("show");
    });
}

function hideResultPanel() {
    const panel = document.getElementById("resultPanel");
    panel.classList.remove("show");
    panel.classList.add("d-none");
}

function restartGame() {
    fields = [
        null, null, null,
        null, null, null,
        null, null, null
    ];

    currentPlayer = "circle";
    gameOver = false;

    hideResultPanel();

    render();
    fillBoard();
    updateStatus();
}

function disableBoard() {
    const board = document.querySelector(".board-wrapper");
    board.classList.add("board-disabled");
}

function generateCircleSVG() {
    return `
        <svg width="70" height="70" viewBox="0 0 70 70">
            <circle
                cx="35"
                cy="35"
                r="30"
                fill="none"
                stroke="#00b0ef"
                stroke-width="5"
                stroke-dasharray="188.4"
                stroke-dashoffset="188.4"
            >
                <animate
                    attributeName="stroke-dashoffset"
                    from="188.4"
                    to="0"
                    dur="0.25s"
                    fill="freeze"
                />
            </circle>
        </svg>
    `;
}

function generateCrossSVG() {
    return `
        <svg width="70" height="70" viewBox="0 0 70 70">
            <line
                x1="20"
                y1="20"
                x2="50"
                y2="50"
                stroke="#ffc000"
                stroke-width="5"
                stroke-linecap="round"
                stroke-dasharray="42.5"
                stroke-dashoffset="42.5"
            >
                <animate
                    attributeName="stroke-dashoffset"
                    from="42.5"
                    to="0"
                    dur="0.2s"
                    fill="freeze"
                />
            </line>

            <line
                x1="50"
                y1="20"
                x2="20"
                y2="50"
                stroke="#ffc000"
                stroke-width="5"
                stroke-linecap="round"
                stroke-dasharray="42.5"
                stroke-dashoffset="42.5"
            >
                <animate
                    attributeName="stroke-dashoffset"
                    from="42.5"
                    to="0"
                    dur="0.2s"
                    begin="0.2s"
                    fill="freeze"
                />
            </line>
        </svg>
    `;
}

function generateCirclePreviewSVG() {
    return `
        <svg class="preview-symbol" width="70" height="70" viewBox="0 0 70 70">
            <circle
                cx="35"
                cy="35"
                r="30"
                fill="none"
                stroke="#00b0ef"
                stroke-width="5"
            />
        </svg>
    `;
}

function generateCrossPreviewSVG() {
    return `
        <svg class="preview-symbol" width="70" height="70" viewBox="0 0 70 70">
            <line
                x1="20"
                y1="20"
                x2="50"
                y2="50"
                stroke="#ffc000"
                stroke-width="5"
                stroke-linecap="round"
            />
            <line
                x1="50"
                y1="20"
                x2="20"
                y2="50"
                stroke="#ffc000"
                stroke-width="5"
                stroke-linecap="round"
            />
        </svg>
    `;
}