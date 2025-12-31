// --- Configuration & State ---
const state = {
    screen: 'setup', // setup, game, result
    theme: 'light',
    playerCount: 4,
    players: [],
    results: [],
    visualStyle: '3d',
    material: 'metal', // metal, wood, crystal, plastic, nature
    wireframe: false,
    inputMode: 'manual', // manual, demo
    ladderData: [], // { bridges: [] }
    gameStatus: 'idle', // idle, playing, finished
    direction: 'vertical', // vertical, horizontal
    winners: [], // { player: string, result: string, path: [] }
    isPaused: false,
    lang: 'ko' // ko, en
};

const constants = {
    colors: {
        classic: { line: '#334155', active: '#000000', cursor: '#ef4444' },
        neon: { line: 'rgba(255,255,255,0.2)', active: '#00ffff', cursor: '#ff00ff', bg: '#0f172a' },
        pastel: { line: '#cbd5e1', active: '#818cf8', cursor: '#f472b6' },
        ascii: { line: '#00ff00', active: '#00ff00', cursor: '#ffffff', bg: '#000000' }
    },
    demoData: {
        names: ['민준', '서연', '지훈', '수빈', '예준', '하은', '도윤', '지우', '시우', '서현', 'Elsa', 'Anna', 'Moana', 'Ariel', 'Belle', 'Jasmine', 'Mulan', 'Rapunzel', 'Tiana', 'Merida'],
        foods: ['피자', '햄버거', '치킨', '떡볶이', '김밥', '라면', '짜장면', '짬뽕', '불고기', '삼겹살', '비빔밥', '냉면', '칼국수', '만두', '순대', '튀김', '김치찌개', '된장찌개', '부대찌개', '갈비탕'],
        prizes: ['1등 상품권', '2등 영화티켓', '3등 커피쿠폰', '치킨', '아이스크림', '책', '인형', '문구세트', '이어폰', '텀블러', '에코백', '마우스패드', '키링', '스티커', '볼펜세트', '노트', '달력', '파우치', '양말', '수건']
    },
    translations: {
        ko: {
            'main-title': 'Online <span class="thin">사다리!</span> Game',
            'main-subtitle': '긴장감 넘치는 추첨의 순간을 경험하세요.',
            'participants-label': '참여 인원',
            'input-manual': '직접 입력',
            'input-auto': '자동완성',
            'players-title': '참가자',
            'results-title': '결과',
            'visual-style-title': '시각 효과 선택',
            'start-game-btn': '게임 시작',
            'game-indicator': "'START' 버튼을 눌러 전체 추첨을 시작하세요.",
            'result-modal-title': '최종 결과',
            'replay-btn': '다시 추첨',
            'direction-vertical': '세로',
            'direction-horizontal': '가로',
            'alert-empty': '빈 칸이 있습니다. 자동으로 채울까요?',
            'alert-max-participants': '최대 20명까지 참여 가능합니다.',
            'alert-min-participants': '최소 2명 이상 참여해야 합니다.',
            'player-placeholder': '참가자',
            'result-placeholder': '결과',
            'start': 'START',
            'stop': 'STOP'
        },
        en: {
            'main-title': 'Online <span class="thin">Ladder</span> Game',
            'main-subtitle': 'Experience the thrilling moment of the draw.',
            'participants-label': 'Participants',
            'input-manual': 'Manual',
            'input-auto': 'Auto Fill',
            'players-title': 'Players',
            'results-title': 'Results',
            'visual-style-title': 'Visual Style',
            'start-game-btn': 'Start Game',
            'game-indicator': "Press 'START' to begin the draw.",
            'result-modal-title': 'Final Results',
            'replay-btn': 'Replay',
            'direction-vertical': 'Vertical',
            'direction-horizontal': 'Horizontal',
            'alert-empty': 'There are empty fields. Fill them automatically?',
            'alert-max-participants': 'Maximum 20 participants allowed.',
            'alert-min-participants': 'Minimum 2 participants required.',
            'player-placeholder': 'Player',
            'result-placeholder': 'Result',
            'start': 'START',
            'stop': 'STOP'
        }
    }
};

// --- DOM Elements ---
let screens, canvas, ctx, inputArea;

// --- 3D Renderer ---
let ladder3D = null;
let use3DMode = false;
let bgmAudio = null;

function playBGM() {
    if (!bgmAudio) {
        bgmAudio = new Audio('bgm.mp3');
        bgmAudio.loop = true;
    }
    bgmAudio.currentTime = 0;
    bgmAudio.play().catch(e => console.log('BGM play failed:', e));
}

function stopBGM() {
    if (bgmAudio) {
        bgmAudio.pause();
        bgmAudio.currentTime = 0;
    }
}

function pauseBGM() {
    if (bgmAudio && !bgmAudio.paused) {
        bgmAudio.pause();
    }
}

function resumeBGM() {
    if (bgmAudio && bgmAudio.paused && state.visualStyle === 'ascii') {
        bgmAudio.play().catch(e => console.log('BGM resume failed:', e));
    }
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Initialize DOM elements after page load
    screens = {
        setup: document.getElementById('setup-screen'),
        game: document.getElementById('game-screen'),
        result: document.getElementById('result-screen')
    };

    canvas = document.getElementById('ladder-canvas');
    ctx = canvas.getContext('2d');
    inputArea = {
        players: document.getElementById('player-inputs'),
        results: document.getElementById('result-inputs')
    };

    initTheme();
    updateInputFields();
    setupEventListeners();
    setLanguage(state.lang); // Apply initial language
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
});

function setupEventListeners() {
    // Buttons
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    document.querySelector('.btn-minus').addEventListener('click', () => changePlayerCount(-1));
    document.querySelector('.btn-plus').addEventListener('click', () => changePlayerCount(1));
    document.getElementById('player-count').addEventListener('change', (e) => setPlayerCount(e.target.value));

    // Auto Fill Checkbox
    const autoFillCheck = document.getElementById('auto-fill-checkbox');
    if (autoFillCheck) {
        autoFillCheck.addEventListener('change', (e) => {
            state.inputMode = e.target.checked ? 'demo' : 'manual';
            if (state.inputMode === 'demo') {
                populateDemoInputs();
            } else {
                clearInputs();
            }
        });
    }

    // Style Selector
    document.querySelectorAll('.style-option').forEach(opt => {
        opt.addEventListener('click', (e) => {
            document.querySelectorAll('.style-option').forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            state.visualStyle = opt.dataset.style;

            // Show/hide material selector based on 3D mode
            const materialSelector = document.getElementById('material-selector');
            if (materialSelector) {
                if (opt.dataset.style === '3d') {
                    materialSelector.style.display = 'block';
                } else {
                    materialSelector.style.display = 'none';
                }
            }
        });
    });

    // Material Selector (Compact version in game screen)
    document.querySelectorAll('.material-option-compact').forEach(opt => {
        opt.addEventListener('click', (e) => {
            document.querySelectorAll('.material-option-compact').forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            state.material = opt.dataset.material;

            // Update material if 3D scene exists
            if (ladder3D) {
                ladder3D.setMaterial(state.material);
            }
        });
    });

    // Wireframe Toggle (Game screen version)
    document.getElementById('wireframe-toggle-game').addEventListener('change', (e) => {
        state.wireframe = e.target.checked;

        // Update wireframe if 3D scene exists
        if (ladder3D) {
            ladder3D.setWireframe(state.wireframe);
        }
    });

    // Navigation
    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('all-start-btn').addEventListener('click', startAllAnimations);
    document.getElementById('restart-btn').addEventListener('click', resetToSetup);
    document.getElementById('replay-btn').addEventListener('click', replayGame);

    // Splash Modal
    const splashBtn = document.getElementById('splash-btn');
    const splashModal = document.getElementById('splash-modal');
    const splashClose = document.getElementById('splash-close');

    if (splashBtn && splashModal) {
        splashBtn.addEventListener('click', () => {
            splashModal.classList.remove('hidden');
        });

        if (splashClose) {
            splashClose.addEventListener('click', () => {
                splashModal.classList.add('hidden');
            });
        }

        splashModal.querySelector('.modal-backdrop')?.addEventListener('click', () => {
            splashModal.classList.add('hidden');
        });
    }

    // Canvas Interaction
    canvas.addEventListener('click', handleCanvasClick);

    // 3D Controls Listeners
    const cameraBtn = document.getElementById('camera-toggle-btn');
    if (cameraBtn) {
        cameraBtn.addEventListener('click', () => {
            if (ladder3D) {
                const mode = ladder3D.toggleCameraMode();
                cameraBtn.innerHTML = mode === 'perspective' ? '<i class="fas fa-video"></i>' : '<i class="fas fa-cube"></i>';
            }
        });
    }

    const directionBtn = document.getElementById('direction-toggle-btn');
    if (directionBtn) {
        directionBtn.addEventListener('click', () => {
            state.direction = state.direction === 'vertical' ? 'horizontal' : 'vertical';
            directionBtn.innerHTML = state.direction === 'vertical' ? '<i class="fas fa-arrows-alt-v"></i>' : '<i class="fas fa-arrows-alt-h"></i>';
            if (ladder3D) {
                ladder3D.setDirection(state.direction);
            }
        });
    }

    // ASCII Direction Toggle (only before game starts)
    const asciiDirBtn = document.getElementById('ascii-direction-toggle-btn');
    if (asciiDirBtn) {
        asciiDirBtn.addEventListener('click', () => {
            // Disable toggle once animations have started
            if (activeAnimations.length > 0) {
                return;
            }
            state.direction = state.direction === 'vertical' ? 'horizontal' : 'vertical';
            const t = constants.translations[state.lang];
            asciiDirBtn.textContent = state.direction === 'vertical' ? t['direction-vertical'] : t['direction-horizontal'];
            // Redraw the ASCII canvas with new direction
            if (state.visualStyle === 'ascii') {
                drawASCIICanvas(ctx);
            }
        });
    }

    // ASCII Display Interaction
    const asciiDisplay = document.getElementById('ascii-display');
    if (asciiDisplay) {
        asciiDisplay.addEventListener('click', handleCanvasClick);
    }

    // Add hover effect for canvas
    canvas.addEventListener('mousemove', (e) => {
        if (state.gameStatus !== 'playing') {
            canvas.style.cursor = 'default';
            return;
        }

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const margin = 50;
        const colWidth = (canvas.width - margin * 2) / (state.playerCount - 1);
        const hitWidth = Math.max(colWidth / 2, 40);

        let hovering = false;
        if (y < 150) {
            state.players.forEach((_, i) => {
                const cx = margin + i * colWidth;
                if (Math.abs(x - cx) < hitWidth) {
                    hovering = true;
                }
            });
        }
        canvas.style.cursor = hovering ? 'pointer' : 'default';
    });

    // Language Toggle
    const langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
        langBtn.addEventListener('click', () => {
            const nextLang = state.lang === 'ko' ? 'en' : 'ko';
            setLanguage(nextLang);
        });
    }
}

function setLanguage(lang) {
    state.lang = lang;
    const t = constants.translations[lang];
    const langBtn = document.getElementById('lang-toggle');
    if (langBtn) langBtn.textContent = lang === 'ko' ? 'EN' : 'KO';

    // Update all elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const translation = t[key];
        if (translation) {
            // If the translation itself contains HTML tags, we should overwrite the whole thing
            const containsHTML = /<[a-z][\s\S]*>/i.test(translation);

            if (containsHTML) {
                el.innerHTML = translation;
            } else {
                // For simple text, check if we need to preserve icons
                const hasIcon = el.querySelector('i');
                if (hasIcon) {
                    // Find text nodes directly inside the element and replace them
                    Array.from(el.childNodes).forEach(node => {
                        if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '') {
                            node.textContent = translation;
                        }
                    });
                } else {
                    el.textContent = translation;
                }
            }
        }
    });

    // Update dynamic placeholders for participants/results
    const pInputs = inputArea.players.querySelectorAll('input');
    const rInputs = inputArea.results.querySelectorAll('input');
    pInputs.forEach((inp, i) => inp.placeholder = `${t['player-placeholder']} ${i + 1}`);
    rInputs.forEach((inp, i) => inp.placeholder = `${t['result-placeholder']} ${i + 1}`);

    // Update dynamic text
    const startBtn = document.getElementById('all-start-btn');
    if (startBtn && startBtn.textContent !== 'STOP') {
        startBtn.textContent = t['start'];
    }

    const asciiDirBtn = document.getElementById('ascii-direction-toggle-btn');
    if (asciiDirBtn) {
        asciiDirBtn.textContent = state.direction === 'vertical' ? t['direction-vertical'] : t['direction-horizontal'];
    }

    // Update language attribute on html tag
    document.documentElement.lang = lang;
}

// --- Logic: Ladder Generation ---
function generateLadder(cols, rows = 12) {
    // Returns array of bridges: { col, row }
    // Grid: cols vertical lines, rows horizontal steps
    const bridges = [];
    const matrix = Array(rows).fill(0).map(() => Array(cols - 1).fill(0));

    // Fill valid bridges
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols - 1; c++) {
            // Randomly decide to place a bridge
            // Constraints: 
            // 1. Can't place if left neighbor has one at same row
            // 2. Can't place if right neighbor has one at same row (handled by loop order + check)

            // Check left
            if (c > 0 && matrix[r][c - 1] === 1) continue;

            // Random chance (e.g., 40%)
            if (Math.random() < 0.4) {
                matrix[r][c] = 1;
                bridges.push({ c, r });
                // If placed, skip next col to prevent touching bridges effectively
                c++;
            }
        }
    }
    return matrix;
}

function calculatePath(startCol, matrix) {
    let col = startCol;
    const path = []; // Array of {x, y} (normalized 0-1 or similar)
    // Actually easier to store logical steps: { r, c, type }
    // type: 'down', 'right', 'left'

    const rows = matrix.length;

    // Logical Trace
    for (let r = 0; r < rows; r++) {
        // Move down to current row
        path.push({ r, c: col, type: 'down' });

        // Check Bridges
        // Right?
        if (col < matrix[r].length && matrix[r][col] === 1) {
            path.push({ r, c: col, type: 'right' }); // Cross bridge
            col++;
        }
        // Left?
        else if (col > 0 && matrix[r][col - 1] === 1) {
            path.push({ r, c: col, type: 'left' });
            col--;
        }
    }
    // Final segment
    path.push({ r: rows, c: col, type: 'end' });

    return { finalCol: col, path };
}

// Convert logical path to smooth coordinate path
function buildSmoothPath(logicalPath, playerCount, canvasWidth, canvasHeight, matrixRows) {
    const margin = 50;
    const colWidth = (canvasWidth - margin * 2) / (playerCount - 1);
    const rowHeight = (canvasHeight - margin * 2) / matrixRows;

    const getX = (c) => margin + c * colWidth;
    const getY = (r) => margin + r * rowHeight;

    const points = [];

    // Start at the top
    points.push({ x: getX(logicalPath[0].c), y: getY(0) });

    for (let i = 0; i < logicalPath.length - 1; i++) {
        const step = logicalPath[i];
        const nextStep = logicalPath[i + 1];

        // Current column
        const currentCol = step.c;
        const currentRow = step.r;

        // Bridge level (middle of the row)
        const bridgeY = getY(currentRow) + rowHeight / 2;

        // Move down to bridge level
        points.push({ x: getX(currentCol), y: bridgeY });

        // If there's a horizontal move (bridge crossing)
        if (step.type === 'right' || step.type === 'left') {
            const targetCol = nextStep.c;
            // Cross the bridge
            points.push({ x: getX(targetCol), y: bridgeY });
        }

        // Move down to next row top
        const nextRowY = getY(currentRow + 1);
        const finalCol = (step.type === 'right' || step.type === 'left') ? nextStep.c : currentCol;
        points.push({ x: getX(finalCol), y: nextRowY });
    }

    // Final point at the bottom
    const lastStep = logicalPath[logicalPath.length - 1];
    points.push({ x: getX(lastStep.c), y: getY(matrixRows) });

    // Calculate total path length
    let totalLength = 0;
    for (let i = 1; i < points.length; i++) {
        const dx = points[i].x - points[i - 1].x;
        const dy = points[i].y - points[i - 1].y;
        totalLength += Math.sqrt(dx * dx + dy * dy);
    }

    return { points, totalLength };
}

// --- Logic: Game State ---
function startGame() {
    gatherInputs();
    const t = constants.translations[state.lang];
    if (state.players.some(p => !p) || state.results.some(r => !r)) {
        if (!confirm(t['alert-empty'])) return;
        autoFillEmpty();
        gatherInputs();
    }

    // Switch Screen
    switchScreen('game');

    // Apply Visual Classes
    const wrapper = document.querySelector('.canvas-wrapper');
    wrapper.className = 'canvas-wrapper'; // reset
    if (state.visualStyle === '3d') wrapper.classList.add('mode-3d');
    if (state.visualStyle === 'neon') wrapper.classList.add('mode-neon');
    if (state.visualStyle === 'ascii') wrapper.classList.add('mode-ascii');

    // Generate Logic
    state.ladderMatrix = generateLadder(state.playerCount);
    state.winners = [];
    state.gameStatus = 'playing';
    state.soundPlayed = false;
    state.isPaused = false;
    asciiFinishAnimations = [];

    const startBtn = document.getElementById('all-start-btn');
    if (startBtn) startBtn.textContent = 'START';

    // Pre-calculate paths
    state.paths = state.players.map((p, i) => ({
        playerIdx: i,
        ...calculatePath(i, state.ladderMatrix)
    }));

    // Reset Animations
    activeAnimations = [];
    lastTime = 0;

    // Check if 3D mode
    use3DMode = (state.visualStyle === '3d');

    // Init Render
    setTimeout(() => {
        resizeCanvas();

        // Build smooth paths for all modes
        const pathWidth = wrapper.clientWidth || 800;
        const pathHeight = wrapper.clientHeight || 600;

        state.paths.forEach(pathData => {
            // Always build smooth path - needed for distance calculation
            pathData.smoothPath = buildSmoothPath(
                pathData.path,
                state.playerCount,
                pathWidth,
                pathHeight,
                state.ladderMatrix.length
            );
        });

        if (use3DMode) {
            // Dispose previous 3D renderer if exists
            if (ladder3D) {
                ladder3D.dispose();
            }

            // Hide 2D canvas
            canvas.style.display = 'none';

            // Initialize 3D renderer
            ladder3D = new Ladder3D(
                wrapper,
                state.playerCount,
                state.ladderMatrix.length,
                state.ladderMatrix
            );

            // Add text labels for players and results
            ladder3D.addTextLabels(state.players, state.results);

            // Show material controls, hide ASCII direction button
            document.getElementById('material-controls').style.display = 'block';
            document.getElementById('ascii-direction-toggle-btn').style.display = 'none';

            // Show start button for 3D mode as well
            if (startBtn) {
                startBtn.style.display = 'inline-block';
            }
        } else {
            // Show 2D canvas
            canvas.style.display = 'block';

            // Dispose 3D renderer if exists
            if (ladder3D) {
                ladder3D.dispose();
                ladder3D = null;
            }

            // Hide material controls, show ASCII direction button if in ASCII mode
            document.getElementById('material-controls').style.display = 'none';
            const asciiDirBtn = document.getElementById('ascii-direction-toggle-btn');
            if (asciiDirBtn) {
                asciiDirBtn.style.display = state.visualStyle === 'ascii' ? 'inline-block' : 'none';
                asciiDirBtn.textContent = state.direction === 'vertical' ? '세로' : '가로';
            }

            // Apply ASCII retro styling to buttons
            if (startBtn) {
                startBtn.style.display = 'inline-block';
            }

            const themeBtn = document.getElementById('theme-toggle');
            if (state.visualStyle === 'ascii') {
                startBtn.classList.add('ascii-retro');
                startBtn.classList.remove('style-3d');
                if (asciiDirBtn) asciiDirBtn.classList.add('ascii-retro');
                if (themeBtn) themeBtn.classList.add('ascii-retro');
            } else if (state.visualStyle === '3d') {
                startBtn.classList.add('style-3d');
                startBtn.classList.remove('ascii-retro');
                if (asciiDirBtn) asciiDirBtn.classList.remove('ascii-retro');
                if (themeBtn) themeBtn.classList.remove('ascii-retro');
            } else {
                startBtn.classList.remove('ascii-retro');
                startBtn.classList.remove('style-3d');
                if (asciiDirBtn) asciiDirBtn.classList.remove('ascii-retro');
                if (themeBtn) themeBtn.classList.remove('ascii-retro');
            }
        }

        if (!use3DMode) {
            if (state.visualStyle === 'ascii') {
                drawASCIICanvas(ctx); // Draw initial ASCII ladder
            } else {
                drawCanvas(ctx); // Draw static ladder first for 2D mode
            }
        }

        requestAnimationFrame(gameLoop);
    }, 100);
}

function gatherInputs() {
    state.players = Array.from(inputArea.players.querySelectorAll('input')).map(i => i.value);
    state.results = Array.from(inputArea.results.querySelectorAll('input')).map(i => i.value);
}

function autoFillEmpty() {
    const inputs = [...inputArea.players.querySelectorAll('input'), ...inputArea.results.querySelectorAll('input')];
    inputs.forEach((input, i) => {
        if (!input.value.trim()) input.value = `Item ${i + 1}`;
    });
}

function switchScreen(name) {
    if (!screens) return;

    Object.values(screens).forEach(s => {
        if (s) s.classList.remove('active');
    });

    if (screens[name]) {
        screens[name].classList.add('active');
    }

    state.screen = name;

    if (name === 'game') {
        // resize
        setTimeout(resizeCanvas, 50);
    }
}

// --- Animation Engine ---
let activeAnimations = []; // { playerIdx, progress: 0.0-1.0, currentStep: 0, t: 0, color }
let lastTime = 0;

function startAllAnimations() {
    const btn = document.getElementById('all-start-btn');

    // If animations have already started, toggle pause
    if (activeAnimations.length > 0) {
        state.isPaused = !state.isPaused;
        if (btn) {
            btn.textContent = state.isPaused ? 'START' : 'STOP';
        }

        // Pause/Resume BGM based on pause state
        if (state.visualStyle === 'ascii' || use3DMode) {
            if (state.isPaused) pauseBGM();
            else resumeBGM();
        }
        return;
    }

    // Start everyone who hasn't started yet
    state.players.forEach((_, i) => {
        startPlayerAnimation(i);
    });

    if (btn) {
        btn.textContent = 'STOP';
    }

    // Play BGM if ASCII or 3D mode and not already playing
    if (state.visualStyle === 'ascii' || use3DMode) {
        playBGM();
    }
}

function startPlayerAnimation(idx) {
    if (activeAnimations.find(a => a.playerIdx === idx)) return;

    // Safety check for path data
    if (!state.paths || !state.paths[idx] || !state.paths[idx].smoothPath) {
        console.error('Path data not ready for player', idx);
        return;
    }

    const color = getRandomColor();
    const colorHex = parseInt(color.replace('#', '0x'));

    // Update global start button to STOP when any animation starts
    const btn = document.getElementById('all-start-btn');
    if (btn && btn.textContent === 'START') {
        btn.textContent = 'STOP';
    }

    // Play BGM if ASCII or 3D mode
    if (state.visualStyle === 'ascii' || use3DMode) {
        playBGM();
    }

    const anim = {
        playerIdx: idx,
        distance: 0, // Current distance traveled along path
        totalDistance: state.paths[idx].smoothPath.totalLength,
        finished: false,
        color: color,
        trail: [] // Store position history for trail effect
    };

    // Create 3D player object if in 3D mode
    if (use3DMode && ladder3D) {
        anim.player3D = ladder3D.createPlayer(idx, colorHex);
    }

    activeAnimations.push(anim);
}

function getRandomColor() {
    const colors = ['#f472b6', '#22d3ee', '#34d399', '#facc15', '#a78bfa', '#ef4444', '#8b5cf6'];
    return colors[Math.floor(Math.random() * colors.length)];
}

function gameLoop(timestamp) {
    if (state.screen !== 'game') return;

    // Initialize lastTime on first frame
    if (lastTime === 0) {
        lastTime = timestamp;
    }

    const dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    updatePhysics(dt);

    const renderMethods = {
        '3d': () => update3DPositions(),
        'ascii': () => drawASCIICanvas(ctx),
        'default': () => drawCanvas(ctx)
    };

    const renderMethod = renderMethods[state.visualStyle] || renderMethods['default'];
    renderMethod();

    requestAnimationFrame(gameLoop);
}

function updatePhysics(dt) {
    if (state.isPaused) return;

    // Use dt but clamp it to avoid jumps on tab switch
    const safeDt = Math.min(dt, 0.1);

    // Constant speed in pixels per second
    const speed = 300;

    activeAnimations.forEach(anim => {
        if (anim.finished) return;

        // Check for collisions with other animations
        let canMove = true;
        const pathData = state.paths[anim.playerIdx];
        if (!pathData || !pathData.smoothPath) return;

        const { points } = pathData.smoothPath;

        // Calculate current position
        let accumulatedDistance = 0;
        let myX = points[0].x;
        let myY = points[0].y;

        for (let i = 1; i < points.length; i++) {
            const dx = points[i].x - points[i - 1].x;
            const dy = points[i].y - points[i - 1].y;
            const segmentLength = Math.sqrt(dx * dx + dy * dy);

            if (accumulatedDistance + segmentLength >= anim.distance) {
                const localDistance = anim.distance - accumulatedDistance;
                const t = localDistance / segmentLength;
                myX = points[i - 1].x + dx * t;
                myY = points[i - 1].y + dy * t;
                break;
            }
            accumulatedDistance += segmentLength;
        }

        // Check collision with other players (within 15 pixels)
        const collisionRadius = 15;
        for (let other of activeAnimations) {
            if (other === anim || other.finished) continue;

            const otherPathData = state.paths[other.playerIdx];
            if (!otherPathData || !otherPathData.smoothPath) continue;

            const otherPoints = otherPathData.smoothPath.points;
            let otherX = otherPoints[0].x;
            let otherY = otherPoints[0].y;

            let otherAccDist = 0;
            for (let i = 1; i < otherPoints.length; i++) {
                const dx = otherPoints[i].x - otherPoints[i - 1].x;
                const dy = otherPoints[i].y - otherPoints[i - 1].y;
                const segLen = Math.sqrt(dx * dx + dy * dy);

                if (otherAccDist + segLen >= other.distance) {
                    const localDist = other.distance - otherAccDist;
                    const t = localDist / segLen;
                    otherX = otherPoints[i - 1].x + dx * t;
                    otherY = otherPoints[i - 1].y + dy * t;
                    break;
                }
                otherAccDist += segLen;
            }

            // Calculate distance between players
            const dist = Math.sqrt((myX - otherX) ** 2 + (myY - otherY) ** 2);

            // If too close and the other is ahead, wait
            if (dist < collisionRadius && other.distance > anim.distance) {
                canMove = false;
                break;
            }
        }

        // Only move if no collision
        if (canMove) {
            anim.distance += speed * safeDt;
        }

        if (anim.distance >= anim.totalDistance) {
            anim.distance = anim.totalDistance;
            anim.finished = true;
            handleFinish(anim);
        }
    });

    // Stop BGM just before the LAST player finishes in ASCII or 3D mode (approx 1 second before)
    if ((state.visualStyle === 'ascii' || use3DMode) && bgmAudio && !bgmAudio.paused) {
        const movingAnims = activeAnimations.filter(a => !a.finished);
        if (movingAnims.length > 0) {
            // Find the maximum remaining distance among all moving players
            const maxRemaining = Math.max(...movingAnims.map(a => a.totalDistance - a.distance));
            if (maxRemaining < 300) { // 300px is roughly 1 second at speed 300
                stopBGM();
            }
        }
    }
}

function handleFinish(anim) {
    // Check if all active animations are finished

    const totalFinished = activeAnimations.filter(a => a.finished).length;

    if (totalFinished === state.playerCount) {
        const btn = document.getElementById('all-start-btn');
        if (btn) btn.textContent = 'START';

        // Trigger 3D Grand Finale fireworks
        if (use3DMode && ladder3D) {
            ladder3D.triggerGrandFinale();
        }

        // Play celebration music (4 seconds)
        playCelebrationMusic();

        // Wait 4 seconds (music duration) before showing results
        setTimeout(showResults, 4000);
    }
}

// 4-second celebration music
function playCelebrationMusic() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        // Joyful celebration melody (~4 seconds)
        const melody = [
            // Triumphant intro
            { freq: 523, duration: 0.2 },  // C5
            { freq: 659, duration: 0.2 },  // E5
            { freq: 784, duration: 0.2 },  // G5
            { freq: 1047, duration: 0.4 }, // C6
            { freq: 0, duration: 0.1 },    // Rest

            // Rising phrase
            { freq: 880, duration: 0.15 },  // A5
            { freq: 988, duration: 0.15 },  // B5
            { freq: 1047, duration: 0.3 }, // C6
            { freq: 0, duration: 0.1 },    // Rest

            // Fanfare
            { freq: 784, duration: 0.2 },  // G5
            { freq: 880, duration: 0.2 },  // A5
            { freq: 784, duration: 0.2 },  // G5
            { freq: 659, duration: 0.4 },  // E5
            { freq: 0, duration: 0.15 },   // Rest

            // Victory finale
            { freq: 523, duration: 0.15 }, // C5
            { freq: 659, duration: 0.15 }, // E5
            { freq: 784, duration: 0.15 }, // G5
            { freq: 1047, duration: 0.25 },// C6
            { freq: 1175, duration: 0.25 },// D6
            { freq: 1319, duration: 0.6 }, // E6 (long finale)
        ];

        let time = audioCtx.currentTime;

        melody.forEach(note => {
            if (note.freq === 0) {
                time += note.duration;
                return;
            }

            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.type = 'sine';
            oscillator.frequency.value = note.freq;

            // Smooth envelope
            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(0.25, time + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + note.duration);

            oscillator.start(time);
            oscillator.stop(time + note.duration);

            time += note.duration;
        });

        // Add harmony layer for richness
        const harmonyNotes = [
            { freq: 262, duration: 0.8 },  // C4
            { freq: 330, duration: 0.8 },  // E4
            { freq: 392, duration: 0.8 },  // G4
            { freq: 523, duration: 1.6 },  // C5 (sustained)
        ];

        let harmonyTime = audioCtx.currentTime;
        harmonyNotes.forEach(note => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = 'triangle';
            osc.frequency.value = note.freq;

            gain.gain.setValueAtTime(0.1, harmonyTime);
            gain.gain.exponentialRampToValueAtTime(0.01, harmonyTime + note.duration);

            osc.start(harmonyTime);
            osc.stop(harmonyTime + note.duration);

            harmonyTime += note.duration;
        });

    } catch (e) {
        console.log('Audio not supported');
    }
}


// 8-bit sound generator
function play8BitSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        // Victory melody notes (frequencies in Hz)
        const melody = [
            { freq: 523, duration: 0.15 },  // C5
            { freq: 659, duration: 0.15 },  // E5
            { freq: 784, duration: 0.15 },  // G5
            { freq: 1047, duration: 0.3 },  // C6
            { freq: 784, duration: 0.15 },  // G5
            { freq: 1047, duration: 0.5 },  // C6
            // Repeat pattern
            { freq: 587, duration: 0.15 },  // D5
            { freq: 740, duration: 0.15 },  // F#5
            { freq: 880, duration: 0.15 },  // A5
            { freq: 1175, duration: 0.3 },  // D6
            { freq: 880, duration: 0.15 },  // A5
            { freq: 1175, duration: 0.5 },  // D6
            // Final flourish
            { freq: 1047, duration: 0.2 },  // C6
            { freq: 1175, duration: 0.2 },  // D6
            { freq: 1319, duration: 0.2 },  // E6
            { freq: 1568, duration: 0.8 },  // G6
        ];

        let time = audioCtx.currentTime;

        melody.forEach(note => {
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.type = 'square'; // 8-bit sound
            oscillator.frequency.value = note.freq;

            // Envelope for retro feel
            gainNode.gain.setValueAtTime(0.3, time);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + note.duration);

            oscillator.start(time);
            oscillator.stop(time + note.duration);

            time += note.duration;
        });
    } catch (e) {
        console.log('Audio not supported');
    }
}

// ASCII arrival sound (1 second chime)
function playASCIIArrivalSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        // Retro chime melody (1 second total)
        const notes = [
            { freq: 880, duration: 0.1 },   // A5
            { freq: 1047, duration: 0.1 },  // C6
            { freq: 1319, duration: 0.15 }, // E6
            { freq: 1568, duration: 0.15 }, // G6
            { freq: 1760, duration: 0.5 },  // A6 (sustained)
        ];

        let time = audioCtx.currentTime;
        notes.forEach(note => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = 'square'; // 8-bit retro sound
            osc.frequency.value = note.freq;

            gain.gain.setValueAtTime(0.2, time);
            gain.gain.exponentialRampToValueAtTime(0.01, time + note.duration);

            osc.start(time);
            osc.stop(time + note.duration);

            time += note.duration;
        });
    } catch (e) {
        console.log('Audio not supported');
    }
}

// ASCII 5-second celebration music
function playASCII5SecCelebration() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        // Epic 8-bit victory theme (~5 seconds)
        const melody = [
            // Fanfare intro
            { freq: 523, duration: 0.15 }, // C5
            { freq: 659, duration: 0.15 }, // E5
            { freq: 784, duration: 0.15 }, // G5
            { freq: 1047, duration: 0.3 }, // C6
            { freq: 0, duration: 0.1 },

            // Rising phrase
            { freq: 880, duration: 0.15 },  // A5
            { freq: 988, duration: 0.15 },  // B5
            { freq: 1047, duration: 0.2 },  // C6
            { freq: 1175, duration: 0.3 },  // D6
            { freq: 0, duration: 0.1 },

            // Triumphant melody
            { freq: 784, duration: 0.15 },  // G5
            { freq: 880, duration: 0.15 },  // A5
            { freq: 1047, duration: 0.15 }, // C6
            { freq: 1175, duration: 0.15 }, // D6
            { freq: 1319, duration: 0.4 },  // E6
            { freq: 0, duration: 0.15 },

            // Building section
            { freq: 523, duration: 0.1 },  // C5
            { freq: 659, duration: 0.1 },  // E5
            { freq: 784, duration: 0.1 },  // G5
            { freq: 880, duration: 0.1 },  // A5
            { freq: 1047, duration: 0.1 }, // C6
            { freq: 1175, duration: 0.1 }, // D6
            { freq: 1319, duration: 0.1 }, // E6
            { freq: 1568, duration: 0.2 }, // G6
            { freq: 0, duration: 0.1 },

            // Grand Finale
            { freq: 1047, duration: 0.15 }, // C6
            { freq: 1319, duration: 0.15 }, // E6
            { freq: 1568, duration: 0.15 }, // G6
            { freq: 2093, duration: 0.6 },  // C7 (big finish)
            { freq: 0, duration: 0.15 },

            // Victory arpeggio
            { freq: 2093, duration: 0.1 },  // C7
            { freq: 1568, duration: 0.1 },  // G6
            { freq: 1319, duration: 0.1 },  // E6
            { freq: 1047, duration: 0.1 },  // C6
            { freq: 1319, duration: 0.1 },  // E6
            { freq: 1568, duration: 0.1 },  // G6
            { freq: 2093, duration: 0.8 },  // C7 (final sustained)
        ];

        let time = audioCtx.currentTime;
        melody.forEach(note => {
            if (note.freq === 0) {
                time += note.duration;
                return;
            }

            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = 'square'; // 8-bit sound
            osc.frequency.value = note.freq;

            gain.gain.setValueAtTime(0.25, time);
            gain.gain.exponentialRampToValueAtTime(0.01, time + note.duration);

            osc.start(time);
            osc.stop(time + note.duration);

            time += note.duration;
        });

        // Add bass harmony
        const bassNotes = [
            { freq: 131, duration: 1.0 },  // C3
            { freq: 165, duration: 1.0 },  // E3
            { freq: 196, duration: 1.0 },  // G3
            { freq: 262, duration: 2.0 },  // C4 (sustained)
        ];

        let bassTime = audioCtx.currentTime;
        bassNotes.forEach(note => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = 'triangle';
            osc.frequency.value = note.freq;

            gain.gain.setValueAtTime(0.15, bassTime);
            gain.gain.exponentialRampToValueAtTime(0.01, bassTime + note.duration);

            osc.start(bassTime);
            osc.stop(bassTime + note.duration);

            bassTime += note.duration;
        });
    } catch (e) {
        console.log('Audio not supported');
    }
}

// Generate ASCII sparkle characters for animation
function generateASCIISparkles() {
    const chars = ['*', '✦', '★', '✧', '◆', '◇', '●', '○', '♦', '♢'];
    const sparkles = [];
    for (let i = 0; i < 12; i++) {
        sparkles.push({
            char: chars[Math.floor(Math.random() * chars.length)],
            offsetX: (Math.random() - 0.5) * 200,
            offsetY: (Math.random() - 0.5) * 100,
            speed: 0.5 + Math.random() * 1.5,
            phase: Math.random() * Math.PI * 2
        });
    }
    return sparkles;
}

// ASCII finish animation state
let asciiFinishAnimations = [];


function drawASCIICanvas(ctx) {
    // Draw ASCII style using Canvas for proper scaling
    const W = canvas.width;
    const H = canvas.height;
    const isHorizontal = state.direction === 'horizontal';

    // Clear with black background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    // ASCII style settings - NO BLUR for clarity
    ctx.lineCap = 'square';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#00ff00';
    ctx.shadowBlur = 0;

    const margin = 60;

    if (isHorizontal) {
        // HORIZONTAL MODE: Left to Right
        // Main lines go horizontally, bridges go vertically
        const marginX = W * 0.1; // 10% left/right margin
        const marginY = 60;
        const rowSpacing = (H - marginY * 2) / (state.playerCount - 1);
        const colWidth = (W - marginX * 2) / state.ladderMatrix.length;

        const getX = (r) => marginX + r * colWidth;
        const getY = (c) => marginY + c * rowSpacing;

        // Draw horizontal main lines
        for (let i = 0; i < state.playerCount; i++) {
            const y = getY(i);
            ctx.beginPath();
            ctx.setLineDash([8, 4]);
            ctx.moveTo(getX(0), y);
            ctx.lineTo(getX(state.ladderMatrix.length), y);
            ctx.stroke();
            ctx.setLineDash([]);

            // Player names on LEFT
            ctx.font = 'bold 14px "Courier New", monospace';
            ctx.textAlign = 'right';
            ctx.fillStyle = '#ff00ff';
            ctx.fillText(state.players[i], getX(0) - 15, y + 5);

            // Result names on RIGHT
            ctx.textAlign = 'left';
            ctx.fillStyle = '#00ffff';
            ctx.fillText(state.results[i], getX(state.ladderMatrix.length) + 15, y + 5);
        }

        // Draw vertical bridges
        ctx.strokeStyle = '#00ff00';
        for (let r = 0; r < state.ladderMatrix.length; r++) {
            for (let c = 0; c < state.ladderMatrix[r].length; c++) {
                if (state.ladderMatrix[r][c] === 1) {
                    const x = getX(r) + colWidth / 2;
                    const y1 = getY(c);
                    const y2 = getY(c + 1);

                    ctx.beginPath();
                    ctx.moveTo(x, y1);
                    ctx.lineTo(x, y2);
                    ctx.stroke();

                    ctx.fillStyle = '#00ff00';
                    ctx.fillRect(x - 3, y1 - 3, 6, 6);
                    ctx.fillRect(x - 3, y2 - 3, 6, 6);
                }
            }
        }
    } else {
        // VERTICAL MODE: Top to Bottom (default)
        const colWidth = (W - margin * 2) / (state.playerCount - 1);
        const rowHeight = (H - margin * 2) / state.ladderMatrix.length;

        const getX = (c) => margin + c * colWidth;
        const getY = (r) => margin + r * rowHeight;

        // Draw vertical main lines
        for (let i = 0; i < state.playerCount; i++) {
            const x = getX(i);
            ctx.beginPath();
            ctx.setLineDash([8, 4]);
            ctx.moveTo(x, getY(0));
            ctx.lineTo(x, getY(state.ladderMatrix.length));
            ctx.stroke();
            ctx.setLineDash([]);

            // Player names at TOP
            ctx.font = 'bold 16px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ff00ff';
            ctx.fillText(state.players[i], x, getY(0) - 25);

            // Result names at BOTTOM
            ctx.fillStyle = '#00ffff';
            ctx.fillText(state.results[i], x, getY(state.ladderMatrix.length) + 35);
        }

        // Draw horizontal bridges
        ctx.strokeStyle = '#00ff00';
        for (let r = 0; r < state.ladderMatrix.length; r++) {
            for (let c = 0; c < state.ladderMatrix[r].length; c++) {
                if (state.ladderMatrix[r][c] === 1) {
                    const y = getY(r) + rowHeight / 2;
                    const x1 = getX(c);
                    const x2 = getX(c + 1);

                    ctx.beginPath();
                    ctx.moveTo(x1, y);
                    ctx.lineTo(x2, y);
                    ctx.stroke();

                    ctx.fillStyle = '#00ff00';
                    ctx.fillRect(x1 - 3, y - 3, 6, 6);
                    ctx.fillRect(x2 - 3, y - 3, 6, 6);
                }
            }
        }
    }

    // Draw active animations
    activeAnimations.forEach(anim => {
        const pathData = state.paths[anim.playerIdx];
        if (!pathData || !pathData.smoothPath) return;

        const isHorizontal = state.direction === 'horizontal';
        const { points } = pathData.smoothPath;
        const currentDistance = anim.distance;

        // Find position along path using distance (ensures constant speed)
        let accumulatedDistance = 0;
        let pathX = points[0].x;
        let pathY = points[0].y;

        for (let i = 1; i < points.length; i++) {
            const dx = points[i].x - points[i - 1].x;
            const dy = points[i].y - points[i - 1].y;
            const segmentLength = Math.sqrt(dx * dx + dy * dy);

            if (accumulatedDistance + segmentLength >= currentDistance) {
                const localDistance = currentDistance - accumulatedDistance;
                const t = localDistance / segmentLength;
                pathX = points[i - 1].x + dx * t;
                pathY = points[i - 1].y + dy * t;
                break;
            }
            accumulatedDistance += segmentLength;
        }

        if (currentDistance >= pathData.smoothPath.totalLength) {
            pathX = points[points.length - 1].x;
            pathY = points[points.length - 1].y;
        }

        // Transform coordinates for horizontal mode
        let targetX, targetY;
        if (isHorizontal) {
            // In horizontal mode: Y becomes X (progress), X becomes Y (lane)
            // Original path: X = lane position (spread), Y = progress (top to bottom)
            // Transformed: X = progress (left to right), Y = lane position (spread)
            const marginX = W * 0.1; // 10% left/right margin
            const marginY = 60;
            const rowSpacing = (H - marginY * 2) / (state.playerCount - 1);
            const colWidth = (W - marginX * 2) / state.ladderMatrix.length;

            // Normalize original coordinates
            const origMargin = 60;
            const origColWidth = (W - origMargin * 2) / (state.playerCount - 1);
            const origRowHeight = (H - origMargin * 2) / state.ladderMatrix.length;

            // Get normalized position (0-1)
            const normalizedLane = (pathX - origMargin) / (origColWidth * (state.playerCount - 1));
            const normalizedProgress = (pathY - origMargin) / (origRowHeight * state.ladderMatrix.length);

            // Apply to horizontal layout with 10% margins
            targetX = marginX + normalizedProgress * (colWidth * state.ladderMatrix.length);
            targetY = marginY + normalizedLane * (rowSpacing * (state.playerCount - 1));
        } else {
            targetX = pathX;
            targetY = pathY;
        }

        // Store trail with transformed coordinates
        anim.trail = anim.trail || [];
        anim.trail.push({ x: targetX, y: targetY });
        if (anim.trail.length > 20) anim.trail.shift();

        // Draw trail - NO BLUR
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        for (let i = 1; i < anim.trail.length; i++) {
            const alpha = i / anim.trail.length;
            ctx.globalAlpha = alpha * 0.5;
            ctx.beginPath();
            ctx.moveTo(anim.trail[i - 1].x, anim.trail[i - 1].y);
            ctx.lineTo(anim.trail[i].x, anim.trail[i].y);
            ctx.stroke();
        }
        ctx.globalAlpha = 1.0;

        // Check if just finished
        if (anim.finished && !anim.celebrationStarted) {
            anim.celebrationStarted = true;
            anim.celebrationTime = Date.now();

            // Get result for this player
            const resultIdx = pathData.finalCol;
            const resultText = state.results[resultIdx];

            // Play individual arrival sound (1 second)
            playASCIIArrivalSound();

            // Add finish animation with enhanced effects
            asciiFinishAnimations.push({
                x: targetX,
                y: targetY - 50,
                playerName: state.players[anim.playerIdx],
                resultText: resultText,
                startTime: Date.now(),
                duration: 5000,
                sparkles: generateASCIISparkles()
            });

            // Play 5-second celebration music when all finish
            const allFinished = activeAnimations.every(a => a.finished);
            if (allFinished && !state.soundPlayed) {
                state.soundPlayed = true;
                playASCII5SecCelebration();
            }
        }

        // Draw player marker (@) - NO BLUR
        ctx.font = 'bold 24px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('@', targetX, targetY);

        // Draw player name - NO BLUR
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffff00';
        ctx.fillText(state.players[anim.playerIdx], targetX + 15, targetY);
    });

    // Draw finish animations - Enhanced ASCII celebration (no text, just effects)
    const now = Date.now();
    asciiFinishAnimations = asciiFinishAnimations.filter(anim => {
        const elapsed = now - anim.startTime;
        if (elapsed > anim.duration) return false;

        const progress = elapsed / anim.duration;

        // Draw expanding ASCII burst effect
        ctx.save();
        ctx.font = 'bold 20px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Multiple expanding rings of ASCII characters
        const burstChars = ['*', '✦', '★', '◆', '●', '✧', '◇', '○'];
        const ringCount = 3;

        for (let ring = 0; ring < ringCount; ring++) {
            const ringProgress = Math.max(0, progress - ring * 0.1);
            if (ringProgress <= 0) continue;

            const ringRadius = 30 + ringProgress * 150 + ring * 40;
            const fadeOut = 1 - Math.pow(ringProgress, 0.5);

            // Draw characters around the ring
            const charCount = 8 + ring * 4;
            for (let i = 0; i < charCount; i++) {
                const angle = (i / charCount) * Math.PI * 2 + elapsed / 500;
                const x = anim.x + Math.cos(angle) * ringRadius;
                const y = anim.y + Math.sin(angle) * ringRadius;

                // Color cycling
                const hue = (elapsed / 10 + i * 30) % 360;
                ctx.fillStyle = `hsla(${hue}, 100%, 60%, ${fadeOut})`;

                const charIndex = (i + Math.floor(elapsed / 100)) % burstChars.length;
                ctx.fillText(burstChars[charIndex], x, y);
            }
        }

        // Draw sparkles from the animation data
        if (anim.sparkles) {
            anim.sparkles.forEach((sparkle, idx) => {
                const sparkleProgress = (elapsed / 1000 + sparkle.phase) % 1;
                const alpha = Math.sin(sparkleProgress * Math.PI) * (1 - progress);

                const sx = anim.x + sparkle.offsetX * (1 + progress);
                const sy = anim.y + sparkle.offsetY * (1 + progress) - elapsed * 0.02;

                const hue = (elapsed / 5 + idx * 50) % 360;
                ctx.fillStyle = `hsla(${hue}, 100%, 70%, ${alpha})`;
                ctx.font = `bold ${16 + Math.sin(elapsed / 100 + idx) * 4}px "Courier New", monospace`;
                ctx.fillText(sparkle.char, sx, sy);
            });
        }

        // Central pulsing glow effect
        const pulseScale = 1 + Math.sin(elapsed / 80) * 0.3;
        const centerAlpha = Math.max(0, 1 - progress * 1.5);

        ctx.font = `bold ${24 * pulseScale}px "Courier New", monospace`;
        ctx.fillStyle = `rgba(255, 255, 0, ${centerAlpha})`;
        ctx.fillText('★', anim.x, anim.y);

        ctx.fillStyle = `rgba(0, 255, 255, ${centerAlpha * 0.8})`;
        ctx.fillText('✦', anim.x - 30, anim.y - 20);
        ctx.fillText('✦', anim.x + 30, anim.y - 20);
        ctx.fillText('✦', anim.x, anim.y + 30);

        ctx.restore();

        return true;
    });

    // CRT scanline effect (subtle)
    ctx.fillStyle = 'rgba(0, 255, 0, 0.015)';
    for (let i = 0; i < H; i += 3) {
        ctx.fillRect(0, i, W, 1);
    }
}

function drawCanvas(ctx) {
    const W = canvas.width;
    const H = canvas.height;

    // Clear
    ctx.clearRect(0, 0, W, H);

    // Theme Config
    const theme = constants.colors[state.visualStyle] || constants.colors.classic;

    // Background (handled by CSS except for custom draws if needed)

    // Metrics
    const margin = 50;
    const colWidth = (W - margin * 2) / (state.playerCount - 1);
    const rowHeight = (H - margin * 2) / state.ladderMatrix.length;

    const getX = (c) => margin + c * colWidth;
    const getY = (r) => margin + r * rowHeight;

    // Draw Static Ladder
    ctx.lineCap = 'round';
    ctx.lineWidth = state.visualStyle === 'pastel' ? 6 : 4;
    ctx.strokeStyle = state.visualStyle === 'neon' ? '#0ff' : theme.line;

    if (state.visualStyle === 'neon') {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#0ff';
    } else {
        ctx.shadowBlur = 0;
    }

    // Vertical Lines
    for (let i = 0; i < state.playerCount; i++) {
        ctx.beginPath();
        ctx.moveTo(getX(i), getY(0));
        ctx.lineTo(getX(i), getY(state.ladderMatrix.length));
        ctx.stroke();

        // Reset shadow for text
        ctx.shadowBlur = 0;

        // Header Text (Players)
        const playerText = state.players[i];
        ctx.font = 'bold 18px Outfit';
        ctx.textAlign = 'center';

        // Measure text for background
        const playerMetrics = ctx.measureText(playerText);
        const playerTextWidth = playerMetrics.width;
        const playerTextHeight = 18;

        // Draw background box for better visibility
        ctx.fillStyle = state.theme === 'dark' ? 'rgba(30, 41, 59, 0.9)' : 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(
            getX(i) - playerTextWidth / 2 - 8,
            getY(0) - 38,
            playerTextWidth + 16,
            playerTextHeight + 12
        );

        // Draw text
        ctx.fillStyle = state.theme === 'dark' || state.visualStyle === 'neon' ? '#fff' : '#000';
        ctx.fillText(playerText, getX(i), getY(0) - 20);

        // Footer Text (Results)
        const resultText = state.results[i];
        ctx.font = 'bold 18px Outfit';

        // Measure text for background
        const resultMetrics = ctx.measureText(resultText);
        const resultTextWidth = resultMetrics.width;
        const resultTextHeight = 18;

        // Draw background box
        ctx.fillStyle = state.theme === 'dark' ? 'rgba(30, 41, 59, 0.9)' : 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(
            getX(i) - resultTextWidth / 2 - 8,
            getY(state.ladderMatrix.length) + 18,
            resultTextWidth + 16,
            resultTextHeight + 12
        );

        // Draw text
        ctx.fillStyle = state.theme === 'dark' || state.visualStyle === 'neon' ? '#fff' : '#000';
        ctx.fillText(resultText, getX(i), getY(state.ladderMatrix.length) + 30);
    }

    // Horizontal Bridges
    for (let r = 0; r < state.ladderMatrix.length; r++) {
        for (let c = 0; c < state.ladderMatrix[r].length; c++) {
            if (state.ladderMatrix[r][c] === 1) {
                const y = getY(r) + rowHeight / 2;
                ctx.beginPath();
                ctx.moveTo(getX(c), y);
                ctx.lineTo(getX(c + 1), y);
                ctx.stroke();
            }
        }
    }

    // Draw Active Animations
    activeAnimations.forEach(anim => {
        const pathData = state.paths[anim.playerIdx];
        if (!pathData || !pathData.smoothPath) return;

        const { points } = pathData.smoothPath;
        const currentDistance = anim.distance;

        // Find position along path based on distance
        let accumulatedDistance = 0;
        let targetX = points[0].x;
        let targetY = points[0].y;

        for (let i = 1; i < points.length; i++) {
            const dx = points[i].x - points[i - 1].x;
            const dy = points[i].y - points[i - 1].y;
            const segmentLength = Math.sqrt(dx * dx + dy * dy);

            if (accumulatedDistance + segmentLength >= currentDistance) {
                // Current position is in this segment
                const localDistance = currentDistance - accumulatedDistance;
                const t = localDistance / segmentLength;

                targetX = points[i - 1].x + dx * t;
                targetY = points[i - 1].y + dy * t;
                break;
            }

            accumulatedDistance += segmentLength;
        }

        // If we've reached the end
        if (currentDistance >= pathData.smoothPath.totalLength) {
            targetX = points[points.length - 1].x;
            targetY = points[points.length - 1].y;
        }

        // 3D player position is updated in update3DPositions() called from gameLoop

        // Store position in trail (keep last 30 positions for smoother trail)
        anim.trail.push({ x: targetX, y: targetY });
        if (anim.trail.length > 30) {
            anim.trail.shift();
        }

        // Only draw 2D graphics if not in 3D mode
        if (!use3DMode) {
            // Draw Trail
            if (anim.trail.length > 1) {
                ctx.strokeStyle = anim.color;
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';

                // Gradient opacity for trail
                for (let i = 1; i < anim.trail.length; i++) {
                    const alpha = i / anim.trail.length;
                    ctx.globalAlpha = alpha * 0.4;
                    ctx.beginPath();
                    ctx.moveTo(anim.trail[i - 1].x, anim.trail[i - 1].y);
                    ctx.lineTo(anim.trail[i].x, anim.trail[i].y);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1.0;
            }

            // Draw Head
            ctx.fillStyle = anim.color;
            ctx.shadowColor = anim.color;

            // Effect specific styles
            if (state.visualStyle === 'neon') {
                ctx.shadowBlur = 20;
            } else if (state.visualStyle === 'speed') {
                ctx.shadowBlur = 10;
            } else {
                ctx.shadowBlur = 5;
            }

            ctx.beginPath();
            const r = state.visualStyle === 'pastel' ? 10 : 8;
            ctx.arc(targetX, targetY, r, 0, Math.PI * 2);
            ctx.fill();

            // Reset shadow for text
            ctx.shadowBlur = 0;

            // Text Name tooltip
            ctx.fillStyle = state.theme === 'dark' ? '#fff' : '#000';
            ctx.font = 'bold 13px sans-serif';
            ctx.fillText(state.players[anim.playerIdx], targetX + 12, targetY - 2);
        }
    });
}

function update3DPositions() {
    if (!ladder3D) return;

    const wrapper = document.querySelector('.canvas-wrapper');
    const W = wrapper ? wrapper.clientWidth : 800;
    const H = wrapper ? wrapper.clientHeight : 600;
    if (W === 0 || H === 0) return;

    activeAnimations.forEach(anim => {
        if (anim.finished || !anim.player3D) return;

        try {
            const pathData = state.paths[anim.playerIdx];
            if (!pathData || !pathData.smoothPath) return;
            const points = pathData.smoothPath.points;
            if (!points || points.length === 0) return;

            let currentDistance = anim.distance;
            let accumulatedDistance = 0;
            let targetX = points[0].x;
            let targetY = points[0].y;

            // Find current position on path
            for (let i = 1; i < points.length; i++) {
                const dx = points[i].x - points[i - 1].x;
                const dy = points[i].y - points[i - 1].y;
                const segmentLength = Math.sqrt(dx * dx + dy * dy);

                if (accumulatedDistance + segmentLength >= currentDistance) {
                    const localDistance = currentDistance - accumulatedDistance;
                    const t = segmentLength > 0 ? localDistance / segmentLength : 0;
                    targetX = points[i - 1].x + dx * t;
                    targetY = points[i - 1].y + dy * t;
                    break;
                }
                accumulatedDistance += segmentLength;
            }

            // Clamp to end
            if (currentDistance >= pathData.smoothPath.totalLength) {
                targetX = points[points.length - 1].x;
                targetY = points[points.length - 1].y;
            }

            // 3D coordinate conversion
            const margin = 50;
            const width = ladder3D.ladderWidth;
            const height = ladder3D.ladderHeight;

            // Normalize to 0-1
            const normalizedX = (targetX - margin) / (W - margin * 2);
            const normalizedY = (targetY - margin) / (H - margin * 2);

            let x3D = 0, y3D = 0, z3D = 0;

            // 3D model is always vertical (Top to Bottom)
            x3D = -width / 2 + normalizedX * width;
            y3D = height - normalizedY * height;

            const playerName = state.players[anim.playerIdx];
            const progress = (anim.totalDistance > 0) ? (anim.distance / anim.totalDistance) : 0;

            ladder3D.updatePlayerPosition(anim.player3D, x3D, y3D, z3D, playerName, progress, state.direction || 'vertical');

        } catch (error) {
            console.error("Error in update3DPositions:", error);
        }
    });
}

function handleCanvasClick(e) {
    // Individual start disabled per user request
    return;
}

// --- Helpers ---
function setPlayerCount(n) {
    let count = parseInt(n);
    if (count < 2) count = 2;
    if (count > 20) count = 20;
    state.playerCount = count;
    document.getElementById('player-count').value = count;
    updateInputFields();
}

function changePlayerCount(delta) {
    setPlayerCount(state.playerCount + delta);
}

function updateInputFields() {
    inputArea.players.innerHTML = '';
    inputArea.results.innerHTML = '';

    const t = constants.translations[state.lang];

    for (let i = 0; i < state.playerCount; i++) {
        const pInput = document.createElement('input');
        pInput.placeholder = `${t['player-placeholder']} ${i + 1}`;
        inputArea.players.appendChild(pInput);

        const rInput = document.createElement('input');
        rInput.placeholder = `${t['result-placeholder']} ${i + 1}`;
        inputArea.results.appendChild(rInput);
    }

    if (state.inputMode === 'demo') populateDemoInputs();
}

function populateDemoInputs() {
    const pInputs = inputArea.players.querySelectorAll('input');
    const rInputs = inputArea.results.querySelectorAll('input');

    const names = shuffle([...constants.demoData.names]);
    const prizes = shuffle([...constants.demoData.prizes, ...constants.demoData.foods]);

    pInputs.forEach((inp, i) => inp.value = names[i % names.length]);
    rInputs.forEach((inp, i) => inp.value = prizes[i % prizes.length]);
}

function clearInputs() {
    inputArea.players.querySelectorAll('input').forEach(i => i.value = '');
    inputArea.results.querySelectorAll('input').forEach(i => i.value = '');
}

function shuffle(array) {
    return array.sort(() => Math.random() - 0.5);
}

function resizeCanvas() {
    const wrapper = document.querySelector('.canvas-wrapper');
    if (wrapper) {
        canvas.width = wrapper.clientWidth;
        canvas.height = wrapper.clientHeight;
        // Redraw static if playing
        if (state.gameStatus === 'playing') {
            drawCanvas(ctx);
        }
    }
}

function initTheme() {
    // Always start with dark mode
    setTheme('dark');
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    state.theme = theme;

    // Update 3D scene theme if it exists
    if (ladder3D) {
        ladder3D.setTheme(theme);
    }
}

function toggleTheme() {
    const newTheme = state.theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

function showResults() {
    // Show modal instead of switching screen
    const modal = document.getElementById('result-modal');
    modal.classList.remove('hidden');

    const list = document.getElementById('result-list');
    list.innerHTML = '';

    state.players.forEach((p, i) => {
        const path = state.paths[i];
        const resultIdx = path.finalCol;
        const resultVal = state.results[resultIdx];

        const item = document.createElement('div');
        item.className = 'result-item';
        item.innerHTML = `<span>${p}</span> <strong>${resultVal}</strong>`;
        list.appendChild(item);
    });
}

function hideResultModal() {
    const modal = document.getElementById('result-modal');
    modal.classList.add('hidden');
}

function finishGameInstant() {
    state.gameStatus = 'finished';
    showResults();
}

function resetToSetup() {
    stopBGM();
    hideResultModal();
    switchScreen('setup');
    activeAnimations = [];
    // Remove any visual style classes from wrapper
    const wrapper = document.querySelector('.canvas-wrapper');
    wrapper.className = 'canvas-wrapper'; // reset
    // Hide material controls
    document.getElementById('material-controls').style.display = 'none';

    const startBtn = document.getElementById('all-start-btn');
    if (startBtn) {
        startBtn.textContent = 'START';
        startBtn.style.display = 'none';
    }
    const asciiDirBtn = document.getElementById('ascii-direction-toggle-btn');
    if (asciiDirBtn) {
        asciiDirBtn.style.display = 'none';
        asciiDirBtn.classList.remove('ascii-retro');
    }
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        themeBtn.classList.remove('ascii-retro');
    }
}

function replayGame() {
    hideResultModal();
    state.gameStatus = 'playing';
    activeAnimations = [];

    // Reset player landing states
    if (ladder3D) {
        ladder3D.dispose();
        ladder3D = null;
    }

    // Restart game
    startGame();
}

function captureResults() {
    const resultCard = document.querySelector('.result-card');

    // Use html2canvas library (we'll add it via CDN)
    if (typeof html2canvas === 'undefined') {
        // Fallback: simple alert
        alert('결과를 스크린샷으로 저장하려면 페이지를 새로고침해주세요.');
        return;
    }

    html2canvas(resultCard, {
        backgroundColor: state.theme === 'dark' ? '#0f172a' : '#f8fafc',
        scale: 2 // Higher quality
    }).then(canvas => {
        // Convert to blob and download
        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
            link.download = `SADARI_결과_${timestamp}.png`;
            link.href = url;
            link.click();
            URL.revokeObjectURL(url);
        });
    });
}
