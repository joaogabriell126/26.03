const INTRO_DEFAULT_FEEDBACK = "Escolha o volume certo para começar a leitura.";
const LAUNCH_DURATION = 1100;
const COVER_DELAY = 2000;
const MAZE_MESSAGE_RESET_DELAY = 1900;

const frases = [
    "Amo o seus olinhos, são as coisas mais lindas",
    "Amo o seu cheiro",
    "Você é minha melhor companhia",
    "Amo passar o meus dias com você",
    "Adoro poder ir dormir na sua casa",
    "Adoro quando você entra nas calls, me sinto sotudo de poder ouvir sua voz",
    "Sinto faltan quando fazimos nossas calls na casa da sua madria",
    "Sinto sua falta...",
    "Você é a minha princesinha",
    "Ainda sonho e penso todos os dias sobre a nossa futura rotina de casados",
    "Ainda sonho com o fato de compartilhar minha casinha com você",
    "Quero poder viver nossos momentos juntos, nossass noites de filme, de jogos, tudo!",
    "Prometo ainda fazer a noite da massinha",
    "Eu comprei mais o swtich nao por mim, mas para poder jogar com você... Talvez tenha comprado mais por você mesmo",
    "Ainda quero terminar de jogos todos os joguinhos com você",
    "Sonho em termos a nossa casinha no minecraft",
    "Você é a pessoa mais linda que eu ja conheci na minha vida",
    "Você é a minha familia já",
    "Espero poder compartilhar todos os meus momentos de vida com você ate o fim",
    "Eu te amo infinitamente, meu amor! Eu e você juntos",
];

let bilhetesLidos = 0;
let introSequenceStarted = false;
let introFinished = false;
let feedbackTimeoutId = null;
let autoOpenTimeoutId = null;
let mazeState = null;

document.addEventListener("DOMContentLoaded", () => {
    setupIntroExperience();
    setupMazeChallenge();
});

function setupIntroExperience() {
    const shelfBooks = document.querySelectorAll(".shelf-book");

    shelfBooks.forEach((shelfBook) => {
        shelfBook.addEventListener("click", () => handleShelfSelection(shelfBook));
    });
}

function handleShelfSelection(selectedBook) {
    if (introSequenceStarted) {
        return;
    }

    if (selectedBook.dataset.correct === "true") {
        startIntroSequence(selectedBook);
        return;
    }

    showWrongBookFeedback(selectedBook);
}

function showWrongBookFeedback(selectedBook) {
    selectedBook.classList.remove("is-shaking");
    void selectedBook.offsetWidth;
    selectedBook.classList.add("is-shaking");

    window.setTimeout(() => {
        selectedBook.classList.remove("is-shaking");
    }, 500);

    updateIntroFeedback("Esse não... o livro certo guarda a nossa história.", true);

    clearTimeout(feedbackTimeoutId);
    feedbackTimeoutId = window.setTimeout(() => {
        updateIntroFeedback(INTRO_DEFAULT_FEEDBACK, false);
    }, 1400);
}

function startIntroSequence(selectedBook) {
    const bookContainer = document.getElementById("book-container");

    if (!bookContainer) {
        return;
    }

    introSequenceStarted = true;
    document.body.classList.add("intro-transitioning");
    updateIntroFeedback("Encontrou. Abrindo a nossa história...", false);

    const sourceRect = selectedBook.getBoundingClientRect();
    const targetRect = bookContainer.getBoundingClientRect();

    selectedBook.classList.add("is-hidden");
    bookContainer.classList.add("is-launching");
    setBookRect(bookContainer, sourceRect);

    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            setBookRect(bookContainer, targetRect);
        });
    });

    window.setTimeout(() => {
        finishIntroSequence(selectedBook, bookContainer);
    }, LAUNCH_DURATION + 40);
}

function finishIntroSequence(selectedBook, bookContainer) {
    if (introFinished) {
        return;
    }

    introFinished = true;
    document.body.classList.add("book-revealed");
    document.body.classList.add("cover-previewing");

    window.setTimeout(() => {
        bookContainer.classList.remove("is-launching");
        clearBookRect(bookContainer);
        selectedBook.classList.remove("is-hidden");
    }, 60);

    clearTimeout(autoOpenTimeoutId);
    autoOpenTimeoutId = window.setTimeout(() => {
        openBookFromCover();
    }, COVER_DELAY);
}

function openBookFromCover() {
    const coverPage = document.getElementById("page-1");

    document.body.classList.remove("cover-previewing");

    if (coverPage && !coverPage.classList.contains("flipped")) {
        nextPage(1);
    }
}

function updateIntroFeedback(message, isError) {
    const introFeedback = document.getElementById("intro-feedback");

    if (!introFeedback) {
        return;
    }

    introFeedback.textContent = message;
    introFeedback.classList.toggle("is-error", isError);
}

function setBookRect(bookContainer, rect) {
    bookContainer.style.left = `${rect.left}px`;
    bookContainer.style.top = `${rect.top}px`;
    bookContainer.style.width = `${rect.width}px`;
    bookContainer.style.height = `${rect.height}px`;
}

function clearBookRect(bookContainer) {
    bookContainer.style.left = "";
    bookContainer.style.top = "";
    bookContainer.style.width = "";
    bookContainer.style.height = "";
}

// Lógica da Página 3: Labirinto
function setupMazeChallenge() {
    const mazeBoard = document.getElementById("maze-board");
    const mazePathBase = document.getElementById("maze-path-base");
    const mazeProgressLine = document.getElementById("maze-progress-line");
    const mazeStatus = document.getElementById("maze-status");
    const mazeNextButton = document.getElementById("btn-next-3");

    if (!mazeBoard || !mazePathBase || !mazeProgressLine || !mazeStatus || !mazeNextButton) {
        return;
    }

    const pathPoints = parsePolylinePoints(mazePathBase.getAttribute("points"));
    const pathMetrics = buildPathMetrics(pathPoints);
    const totalLength = mazeProgressLine.getTotalLength();

    mazeProgressLine.style.strokeDasharray = `${totalLength}`;
    mazeProgressLine.style.strokeDashoffset = `${totalLength}`;

    mazeState = {
        board: mazeBoard,
        progressLine: mazeProgressLine,
        status: mazeStatus,
        nextButton: mazeNextButton,
        pathPoints,
        pathMetrics,
        totalLength,
        pointerId: null,
        drawing: false,
        solved: false,
        progress: 0,
        errorTimer: null
    };

    updateMazeStatus("Passe o dedo ou o mouse do INICIO até ela sem sair do caminho.", false, false);

    mazeBoard.addEventListener("pointerdown", handleMazePointerDown);
    mazeBoard.addEventListener("pointermove", handleMazePointerMove);
    mazeBoard.addEventListener("pointerup", handleMazePointerEnd);
    mazeBoard.addEventListener("pointercancel", handleMazePointerEnd);
}

function handleMazePointerDown(event) {
    if (!mazeState || mazeState.solved) {
        return;
    }

    event.preventDefault();

    const point = getSvgPoint(mazeState.board, event);
    const startPoint = mazeState.pathPoints[0];

    if (distanceBetween(point, startPoint) > 22) {
        failMaze("Comece pelo INICIO e siga firme pelo labirinto.");
        return;
    }

    clearTimeout(mazeState.errorTimer);
    mazeState.board.setPointerCapture(event.pointerId);
    mazeState.pointerId = event.pointerId;
    mazeState.drawing = true;
    mazeState.progress = 0;
    mazeState.board.classList.remove("is-error");
    updateMazeProgress(0);
    updateMazeStatus("Já tô indo...", false, false);
}

function handleMazePointerMove(event) {
    if (!mazeState || !mazeState.drawing || mazeState.pointerId !== event.pointerId || mazeState.solved) {
        return;
    }

    event.preventDefault();

    const point = getSvgPoint(mazeState.board, event);
    const projection = getClosestProjectionOnPath(point, mazeState.pathMetrics);

    if (!projection || projection.distance > 18) {
        failMaze("O caminho era perigoso demais. Respira e tenta de novo.");
        return;
    }

    mazeState.progress = Math.max(mazeState.progress, projection.distanceAlong);
    updateMazeProgress(mazeState.progress);

    if (mazeState.progress >= mazeState.pathMetrics.totalLength - 10) {
        solveMaze();
    }
}

function handleMazePointerEnd(event) {
    if (!mazeState || !mazeState.drawing || mazeState.pointerId !== event.pointerId || mazeState.solved) {
        return;
    }

    event.preventDefault();
    failMaze("Quase. Tente sem tirar o dedo ou o mouse do caminho.");
}

function solveMaze() {
    if (!mazeState) {
        return;
    }

    if (mazeState.pointerId !== null && mazeState.board.hasPointerCapture?.(mazeState.pointerId)) {
        mazeState.board.releasePointerCapture(mazeState.pointerId);
    }

    mazeState.drawing = false;
    mazeState.solved = true;
    mazeState.pointerId = null;
    mazeState.progress = mazeState.pathMetrics.totalLength;
    mazeState.board.classList.remove("is-error");
    mazeState.board.classList.add("is-solved");
    updateMazeProgress(mazeState.progress);
    updateMazeStatus("Você chegou até ela. Agora pode avançar.", false, true);
    mazeState.nextButton.classList.remove("hidden");
}

function failMaze(message) {
    if (!mazeState) {
        return;
    }

    if (mazeState.pointerId !== null && mazeState.board.hasPointerCapture?.(mazeState.pointerId)) {
        mazeState.board.releasePointerCapture(mazeState.pointerId);
    }

    mazeState.drawing = false;
    mazeState.pointerId = null;
    mazeState.progress = 0;
    mazeState.board.classList.remove("is-solved");
    mazeState.board.classList.add("is-error");
    updateMazeProgress(0);
    updateMazeStatus(message, true, false);
    mazeState.nextButton.classList.add("hidden");

    clearTimeout(mazeState.errorTimer);
    mazeState.errorTimer = window.setTimeout(() => {
        if (mazeState) {
            mazeState.board.classList.remove("is-error");
            updateMazeStatus("Passe o dedo ou o mouse do INICIO até ela sem sair do caminho.", false, false);
        }
    }, MAZE_MESSAGE_RESET_DELAY);
}

function updateMazeProgress(distanceAlong) {
    if (!mazeState) {
        return;
    }

    const clampedDistance = Math.max(0, Math.min(distanceAlong, mazeState.totalLength));
    mazeState.progressLine.style.strokeDashoffset = `${mazeState.totalLength - clampedDistance}`;
}

function updateMazeStatus(message, isError, isSuccess) {
    if (!mazeState) {
        return;
    }

    mazeState.status.textContent = message;
    mazeState.status.classList.toggle("is-error", isError);
    mazeState.status.classList.toggle("is-success", isSuccess);
}

function parsePolylinePoints(pointsAttribute) {
    return pointsAttribute
        .trim()
        .split(/\s+/)
        .map((pair) => {
            const [x, y] = pair.split(",").map(Number);
            return { x, y };
        });
}

function buildPathMetrics(points) {
    const segments = [];
    let totalLength = 0;

    for (let index = 0; index < points.length - 1; index += 1) {
        const start = points[index];
        const end = points[index + 1];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);

        segments.push({
            start,
            end,
            dx,
            dy,
            length,
            offset: totalLength
        });

        totalLength += length;
    }

    return { segments, totalLength };
}

function getClosestProjectionOnPath(point, pathMetrics) {
    let bestProjection = null;

    pathMetrics.segments.forEach((segment) => {
        const segmentLengthSquared = segment.length * segment.length || 1;
        const t = Math.max(
            0,
            Math.min(
                1,
                ((point.x - segment.start.x) * segment.dx + (point.y - segment.start.y) * segment.dy) / segmentLengthSquared
            )
        );

        const projectedPoint = {
            x: segment.start.x + segment.dx * t,
            y: segment.start.y + segment.dy * t
        };

        const distance = distanceBetween(point, projectedPoint);
        const distanceAlong = segment.offset + segment.length * t;

        if (!bestProjection || distance < bestProjection.distance) {
            bestProjection = { distance, distanceAlong };
        }
    });

    return bestProjection;
}

function getSvgPoint(svg, event) {
    const bounds = svg.getBoundingClientRect();
    const viewBox = svg.viewBox.baseVal;

    return {
        x: ((event.clientX - bounds.left) / bounds.width) * viewBox.width,
        y: ((event.clientY - bounds.top) / bounds.height) * viewBox.height
    };
}

function distanceBetween(pointA, pointB) {
    return Math.hypot(pointA.x - pointB.x, pointA.y - pointB.y);
}

// Lógica de Virar as Páginas
function nextPage(pageNumber) {
    const page = document.getElementById(`page-${pageNumber}`);

    if (page) {
        page.classList.add("flipped");
    }
}

function prevPage(pageNumber) {
    const prevPageNum = pageNumber - 1;
    const pageToUnflip = document.getElementById(`page-${prevPageNum}`);

    if (pageToUnflip) {
        pageToUnflip.classList.remove("flipped");
    }
}

// Lógica da Página 2: Quiz
function checkQuiz() {
    const answer = document.getElementById("quiz-answer").value.toLowerCase().trim();
    const feedback = document.getElementById("quiz-feedback");
    const btnNext = document.getElementById("btn-next-2");
    const respostasCorretas = ["your favorite dress"];

    if (respostasCorretas.some((resp) => answer.includes(resp))) {
        feedback.textContent = "Acertou, amor! Pode avançar. ❤️";
        feedback.className = "feedback-msg success-text";
        btnNext.classList.remove("hidden");
    } else {
        feedback.textContent = "Hum... tem certeza? Tenta de novo!";
        feedback.className = "feedback-msg error-text";
        btnNext.classList.add("hidden");
    }
}

// Lógica da Página 4: Bilhetes
function gerarBilhete() {
    const box = document.getElementById("bilhete-box");
    const randomIndex = Math.floor(Math.random() * frases.length);

    box.style.opacity = 0;

    window.setTimeout(() => {
        box.textContent = `"${frases[randomIndex]}"`;
        box.style.opacity = 1;
        bilhetesLidos++;

        if (bilhetesLidos >= 1) {
            document.getElementById("btn-next-4").classList.remove("hidden");
        }
    }, 300);
}

// Lógica da Página 5: O Contrato
function toggleSignButton() {
    const checkboxMalu = document.getElementById("malu-checkbox");
    const btnAssinar = document.getElementById("btn-assinar");

    if (checkboxMalu.checked) {
        btnAssinar.disabled = false;
        btnAssinar.classList.remove("disabled-btn");
    } else {
        btnAssinar.disabled = true;
        btnAssinar.classList.add("disabled-btn");
    }
}

function assinarContrato() {
    document.getElementById("btn-assinar").classList.add("hidden");
    document.getElementById("success-msg").classList.remove("hidden");

    var duration = 3 * 1000;
    var animationEnd = Date.now() + duration;
    var defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 10 };

    function randomInRange(min, max) {
        return Math.random() * (max - min) + min;
    }

    var interval = setInterval(function() {
        var timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
            return clearInterval(interval);
        }

        var particleCount = 50 * (timeLeft / duration);

        confetti(Object.assign({}, defaults, {
            particleCount,
            origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        }));

        confetti(Object.assign({}, defaults, {
            particleCount,
            origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        }));
    }, 250);
}
