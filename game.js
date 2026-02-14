// ==============================
// CANVAS SETUP
// ==============================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Tile size (smaller for more visible movement)
const TILE_SIZE = 48;

// Full window canvas
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Maze dimensions
const COLS = Math.floor(canvas.width / TILE_SIZE);
const ROWS = Math.floor(canvas.height / TILE_SIZE);

// ==============================
// GAME STATE
// ==============================
let map = [];
let heartsRemaining = 0;
let showValentinePopup = false;
let valentineAnswered = false;
let message = "";
let gameStarted = false;

// ==============================
// LOAD SPRITES
// ==============================
const playerImg = new Image();
playerImg.src = "player.png";

const valentineImg = new Image();
valentineImg.src = "valentine.png";

// ==============================
// MAZE GENERATION
// ==============================
function generateMaze() {
    map = Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => 1)
    );

    function carve(x, y) {
        const directions = shuffle([
            [0, -2],
            [0, 2],
            [-2, 0],
            [2, 0]
        ]);

        for (let [dx, dy] of directions) {
            let nx = x + dx;
            let ny = y + dy;

            if (ny > 0 && ny < ROWS - 1 &&
                nx > 0 && nx < COLS - 1 &&
                map[ny][nx] === 1) {

                map[ny][nx] = 0;
                map[y + dy / 2][x + dx / 2] = 0;

                if (dx !== 0) map[y][x + dx / 2] = 0;
                if (dy !== 0) map[y + dy / 2][x] = 0;

                carve(nx, ny);
            }
        }
    }

    map[1][1] = 0;
    carve(1, 1);

    placeHearts();
    placeExit();
}

function shuffle(array) {
    return array.sort(() => Math.random() - 0.5);
}

// ==============================
// HEARTS + EXIT
// ==============================
function placeHearts() {
    heartsRemaining = 0;
    for (let i = 0; i < 6; i++) {
        let placed = false;
        while (!placed) {
            let r = Math.floor(Math.random() * ROWS);
            let c = Math.floor(Math.random() * COLS);
            if (map[r][c] === 0 && !(r === 1 && c === 1)) {
                map[r][c] = 2;
                heartsRemaining++;
                placed = true;
            }
        }
    }
}

function placeExit() {
    for (let r = ROWS - 2; r > 1; r--) {
        for (let c = COLS - 2; c > 1; c--) {
            if (map[r][c] === 0) {
                map[r][c] = 3;
                return;
            }
        }
    }
}

generateMaze();

// ==============================
// PLAYER
// ==============================
let player = {
    x: TILE_SIZE,
    y: TILE_SIZE,
    size: TILE_SIZE * 0.7,
    speed: Math.floor(TILE_SIZE / 8) // faster speed relative to tile size
};

// ==============================
// INPUT
// ==============================
let keys = {};
document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

// ==============================
// COLLISION
// ==============================
function isWall(x, y) {
    let col = Math.floor(x / TILE_SIZE);
    let row = Math.floor(y / TILE_SIZE);
    if (row < 0 || col < 0 || row >= ROWS || col >= COLS) return true;
    return map[row][col] === 1;
}

// ==============================
// HEART DRAW (PULSING & GLIMMER)
// ==============================
let pulse = 0;
function drawHeart(x, y) {
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2;

    const dx = player.x + player.size / 2 - cx;
    const dy = player.y + player.size / 2 - cy;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const size = 12 + Math.sin(pulse) * 3 + (distance < TILE_SIZE * 2 ? 3 : 0);

    ctx.fillStyle = "red";
    ctx.beginPath();
    ctx.moveTo(cx, cy + size / 2);
    ctx.bezierCurveTo(cx + size, cy - size / 2,
        cx + size * 1.4, cy + size / 2,
        cx, cy + size * 1.4);
    ctx.bezierCurveTo(cx - size * 1.4, cy + size / 2,
        cx - size, cy - size / 2,
        cx, cy + size / 2);
    ctx.fill();
}

// ==============================
// UPDATE
// ==============================
let namePulse = 0;
let idlePulse = 0;

function update() {
    message = "";
    if (!gameStarted || showValentinePopup) return;

    let newX = player.x;
    let newY = player.y;

    if (keys["ArrowUp"]) newY -= player.speed;
    if (keys["ArrowDown"]) newY += player.speed;
    if (keys["ArrowLeft"]) newX -= player.speed;
    if (keys["ArrowRight"]) newX += player.speed;

    if (!isWall(newX, player.y) &&
        !isWall(newX + player.size, player.y) &&
        !isWall(newX, player.y + player.size) &&
        !isWall(newX + player.size, player.y + player.size)) {
        player.x = newX;
    }

    if (!isWall(player.x, newY) &&
        !isWall(player.x + player.size, newY) &&
        !isWall(player.x, newY + player.size) &&
        !isWall(player.x + player.size, newY + player.size)) {
        player.y = newY;
    }

    let col = Math.floor((player.x + player.size / 2) / TILE_SIZE);
    let row = Math.floor((player.y + player.size / 2) / TILE_SIZE);

    if (map[row][col] === 2) {
        map[row][col] = 0;
        heartsRemaining--;
    }

    if (map[row][col] === 3) {
        if (heartsRemaining === 0) {
            showValentinePopup = true;
        } else {
            message = "Collect all the hearts first!";
        }
    }

    pulse += 0.1;
    namePulse += 0.05;
    idlePulse += 0.05;
}

// ==============================
// VALENTINE POPUP
// ==============================
let noButton = { x: canvas.width / 2 + 40, y: canvas.height / 2 + 40, w: 100, h: 40 };

canvas.addEventListener("mousemove", (e) => {
    if (!showValentinePopup || valentineAnswered) return;

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (
        mx > noButton.x &&
        mx < noButton.x + noButton.w &&
        my > noButton.y &&
        my < noButton.y + noButton.h
    ) {
        noButton.x = Math.random() * (canvas.width - noButton.w);
        noButton.y = Math.random() * (canvas.height - noButton.h);
    }
});

canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (!gameStarted) {
        // Play button on start screen
        if (mx > canvas.width / 2 - 80 && mx < canvas.width / 2 + 80 &&
            my > canvas.height / 2 + 40 && my < canvas.height / 2 + 100) {
            gameStarted = true;
        }
        return;
    }

    if (showValentinePopup) {
        if (
            mx > canvas.width / 2 - 120 &&
            mx < canvas.width / 2 - 20 &&
            my > canvas.height / 2 + 40 &&
            my < canvas.height / 2 + 80
        ) {
            valentineAnswered = true;
        }
    }
});

// ==============================
// DRAW
// ==============================
function drawStartScreen() {
    ctx.fillStyle = "rgba(255, 192, 203, 0.95)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ff1493";
    ctx.font = "32px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Hey Arya,", canvas.width / 2, canvas.height / 2 - 60);
    ctx.fillText("collect all the hearts and bring them back to Eshu for a surprise!", canvas.width / 2, canvas.height / 2 - 20);

    // Play button
    ctx.fillStyle = "#ff69b4";
    ctx.fillRect(canvas.width / 2 - 80, canvas.height / 2 + 40, 160, 60);
    ctx.fillStyle = "white";
    ctx.font = "28px Arial";
    ctx.fillText("PLAY 💘", canvas.width / 2, canvas.height / 2 + 82);
}

function draw() {
    if (!gameStarted) {
        drawStartScreen();
        return;
    }

    ctx.fillStyle = "#ffe6f2"; // light pink background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Maze walls & collectibles
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (map[r][c] === 1) {
                ctx.fillStyle = "#FF1493"; // hot pink walls
                ctx.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            }
            if (map[r][c] === 2) drawHeart(c * TILE_SIZE, r * TILE_SIZE);

            if (map[r][c] === 3) {
                const yOffset = Math.sin(idlePulse) * 3;
                ctx.drawImage(valentineImg, c * TILE_SIZE, r * TILE_SIZE + yOffset, TILE_SIZE, TILE_SIZE);
                for (let i = 0; i < 3; i++) {
                    ctx.fillStyle = "white";
                    ctx.fillRect(c * TILE_SIZE + Math.random() * TILE_SIZE, r * TILE_SIZE + yOffset + Math.random() * TILE_SIZE, 2, 2);
                }
            }
        }
    }

    // Player
    const playerYOffset = Math.sin(idlePulse) * 3;
    ctx.drawImage(playerImg, player.x, player.y + playerYOffset, player.size, player.size);

    // Floating names
    const floatOffset = Math.sin(namePulse) * 5;
    ctx.fillStyle = "black";
    ctx.font = "16px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Arya", player.x + player.size / 2, player.y - 8 + floatOffset + playerYOffset);

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (map[r][c] === 3) {
                ctx.fillText("Eshu", c * TILE_SIZE + TILE_SIZE / 2, r * TILE_SIZE - 8 + floatOffset + Math.sin(idlePulse) * 3);
            }
        }
    }

    if (message) {
        ctx.fillStyle = "red";
        ctx.font = "20px Arial";
        ctx.fillText(message, canvas.width / 2, 40);
    }

    // Valentine popup
    if (showValentinePopup) {
        ctx.fillStyle = "rgba(255,192,203,0.95)";
        ctx.fillRect(canvas.width / 2 - 250, canvas.height / 2 - 150, 500, 250);

        ctx.fillStyle = "#ff1493";
        ctx.font = "26px Arial";
        ctx.textAlign = "center";

        if (!valentineAnswered) {
            ctx.fillText("You found all the hearts! 💖", canvas.width / 2, canvas.height / 2 - 50);
            ctx.fillText("Will you be my Valentine?", canvas.width / 2, canvas.height / 2 - 20);

            ctx.fillStyle = "#ff69b4";
            ctx.fillRect(canvas.width / 2 - 120, canvas.height / 2 + 40, 100, 40);
            ctx.fillStyle = "white";
            ctx.fillText("YES 💘", canvas.width / 2 - 70, canvas.height / 2 + 67);

            ctx.fillStyle = "#ff4d6d";
            ctx.fillRect(noButton.x, noButton.y, noButton.w, noButton.h);
            ctx.fillStyle = "white";
            ctx.fillText("NO 💔", noButton.x + 50, noButton.y + 25);
        } else {
            ctx.fillText("YAY!!! I love you 💕💞💓", canvas.width / 2, canvas.height / 2);
        }
    }
}

// ==============================
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();
