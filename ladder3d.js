// 3D Ladder Renderer using Three.js
class Ladder3D {
    constructor(canvasWrapper, playerCount, matrixRows, ladderMatrix) {
        this.canvasWrapper = canvasWrapper;
        this.playerCount = playerCount;
        this.matrixRows = matrixRows;
        this.ladderMatrix = ladderMatrix;

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.ladderGroup = null;
        this.animatedObjects = [];
        this.fireworks = []; // Store active firework particles

        this.init();
    }

    init() {
        this.isActive = true;
        this.cameraMode = 'perspective'; // perspective or isometric
        this.direction = 'vertical'; // vertical or horizontal
        this.theme = 'dark'; // default theme
        this.wireframeEnabled = false; // Store wireframe state
        this.fireworks = [];
        this.confetti = [];
        this.isFinaleRunning = false;
        this.finaleTimer = 0;

        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0a0a);
        this.scene.fog = new THREE.Fog(0x0a0a0a, 10, 50);

        // Camera setup
        const aspect = this.canvasWrapper.clientWidth / this.canvasWrapper.clientHeight;
        this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
        // Position camera to look at the center of the ladder
        this.camera.position.set(0, 6, 18);
        this.camera.lookAt(0, 6, 0);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(this.canvasWrapper.clientWidth, this.canvasWrapper.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.canvasWrapper.appendChild(this.renderer.domElement);

        // OrbitControls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 5;
        this.controls.maxDistance = 50;
        this.controls.target.set(0, 6, 0); // Center of rotation
        this.controls.maxPolarAngle = Math.PI; // Allow full rotation

        // Lighting
        this.setupLighting();

        // Build 3D ladder
        this.buildLadder();

        // Start animation loop
        this.animate();

        // Handle resize
        window.addEventListener('resize', () => this.onWindowResize());
    }


    setupLighting() {
        // Ambient light - increased for better general visibility
        const ambientLight = new THREE.AmbientLight(0x404040, 0.7);
        this.scene.add(ambientLight);

        // Main directional light - increased intensity
        const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
        mainLight.position.set(5, 12, 8);
        mainLight.castShadow = true;
        mainLight.shadow.camera.left = -15;
        mainLight.shadow.camera.right = 15;
        mainLight.shadow.camera.top = 15;
        mainLight.shadow.camera.bottom = -15;
        mainLight.shadow.mapSize.width = 2048;
        mainLight.shadow.mapSize.height = 2048;
        this.scene.add(mainLight);

        // Fill light to brighten dark sides (important for Isometric)
        const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
        fillLight.position.set(-5, 5, -5);
        this.scene.add(fillLight);

        // Rim light
        const rimLight = new THREE.DirectionalLight(0x6366f1, 0.6);
        rimLight.position.set(-5, 8, -5);
        this.scene.add(rimLight);

        // Point lights for dramatic effect
        const pointLight1 = new THREE.PointLight(0x00ffff, 0.6, 20);
        pointLight1.position.set(-8, 5, 2);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0xff00ff, 0.6, 20);
        pointLight2.position.set(8, 5, 2);
        this.scene.add(pointLight2);
    }

    buildLadder() {
        this.ladderGroup = new THREE.Group();

        // Create ladder with a more vertical aspect ratio
        const spacing = 2.5;
        const width = (this.playerCount - 1) * spacing;
        const height = Math.max(width * 0.8, 10); // Taller than previous version
        const stepHeight = height / this.matrixRows;

        // Materials
        const poleMaterial = new THREE.MeshStandardMaterial({
            color: this.getAdjustedColor(0x6366f1),
            metalness: 0.7,
            roughness: 0.3,
            emissive: this.getAdjustedColor(0x6366f1),
            emissiveIntensity: 0.2
        });

        const bridgeMaterial = new THREE.MeshStandardMaterial({
            color: this.getAdjustedColor(0x22d3ee),
            metalness: 0.6,
            roughness: 0.4,
            emissive: this.getAdjustedColor(0x22d3ee),
            emissiveIntensity: 0.1
        });

        // Create vertical poles
        const poleGeometry = new THREE.CylinderGeometry(0.08, 0.08, height, 16);

        for (let i = 0; i < this.playerCount; i++) {
            const pole = new THREE.Mesh(poleGeometry, poleMaterial);
            pole.position.x = -width / 2 + i * spacing;
            pole.position.y = height / 2;
            pole.castShadow = true;
            pole.receiveShadow = true;
            this.ladderGroup.add(pole);

            // Add glow effect at top and bottom
            const glowGeometry = new THREE.SphereGeometry(0.15, 16, 16);
            const glowMaterial = new THREE.MeshBasicMaterial({
                color: 0x6366f1,
                transparent: true,
                opacity: 0.6
            });

            const topGlow = new THREE.Mesh(glowGeometry, glowMaterial);
            topGlow.position.copy(pole.position);
            topGlow.position.y = height;
            this.ladderGroup.add(topGlow);

            const bottomGlow = new THREE.Mesh(glowGeometry, glowMaterial);
            bottomGlow.position.copy(pole.position);
            bottomGlow.position.y = 0;
            this.ladderGroup.add(bottomGlow);
        }

        // Create horizontal bridges
        const bridgeGeometry = new THREE.CylinderGeometry(0.06, 0.06, spacing, 16);

        for (let r = 0; r < this.matrixRows; r++) {
            for (let c = 0; c < this.ladderMatrix[r].length; c++) {
                if (this.ladderMatrix[r][c] === 1) {
                    const bridge = new THREE.Mesh(bridgeGeometry, bridgeMaterial);
                    bridge.rotation.z = Math.PI / 2;
                    bridge.position.x = -width / 2 + c * spacing + spacing / 2;
                    bridge.position.y = height - (r * stepHeight + stepHeight / 2);
                    bridge.castShadow = true;
                    bridge.receiveShadow = true;
                    this.ladderGroup.add(bridge);

                    // Add particles around bridge
                    this.addBridgeParticles(bridge.position);
                }
            }
        }

        // Add platform at bottom
        const platformGeometry = new THREE.BoxGeometry(width + 2, 0.2, 3);
        const platformMaterial = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            metalness: 0.5,
            roughness: 0.5
        });
        const platform = new THREE.Mesh(platformGeometry, platformMaterial);
        platform.position.y = 0;
        platform.receiveShadow = true;
        platform.visible = false; // Hide bottom platform
        this.ladderGroup.add(platform);

        // Store dimensions for text positioning
        this.ladderWidth = width;
        this.ladderHeight = height;
        this.ladderSpacing = spacing;

        // Add grid floor
        this.addGridPlane(width, height);

        this.scene.add(this.ladderGroup);
    }

    addGridPlane(width, height) {
        const gridSize = Math.max(width, height) + 4;
        const divisions = 20;

        // Floor grid
        const gridColor = this.theme === 'dark' ? 0xaaaaaa : 0x444444;
        this.floorGrid = new THREE.GridHelper(gridSize, divisions, 0x6366f1, gridColor);
        this.floorGrid.position.y = 0;
        this.floorGrid.material.opacity = this.theme === 'dark' ? 0.15 : 0.3;
        this.floorGrid.material.transparent = true;
        this.scene.add(this.floorGrid);
    }

    addTextLabels(players, results) {
        // Store for re-layout on direction change
        this.players = players;
        this.results = results;

        // Remove old labels if they exist
        if (this.textLabels) {
            this.textLabels.forEach(label => this.scene.remove(label));
        }
        this.textLabels = [];

        const width = this.ladderWidth;
        const height = this.ladderHeight;
        const spacing = this.ladderSpacing;

        if (this.direction === 'horizontal') {
            // Horizontal Mode: Left to Right
            // Ladder Center is at (0, Height/2).
            // Players at Left (-Height/2), Results at Right (Height/2).
            // Vertical Ladder X (width spread) maps to Y (Height/2 + spread).

            // Add player names at Left
            for (let i = 0; i < players.length; i++) {
                // Original X (spread) was: -width/2 + i * spacing
                const xOrigin = -width / 2 + i * spacing;

                // Rotated (+90): (x, H) -> (-H, x). Shifted (+H/2,+H/2): (-H/2, x + H/2)

                const y = height / 2 + xOrigin;
                const x = -height / 2 - 0.75; // Left of start (closer)
                const z = 0;

                const sprite = this.createTextSprite(players[i], {
                    fontsize: 40
                });
                sprite.position.set(x, y, z);
                sprite.scale.set(4, 2, 1);
                this.scene.add(sprite);
                this.textLabels.push(sprite);
            }

            // Add result names at Right
            for (let i = 0; i < results.length; i++) {
                const xOrigin = -width / 2 + i * spacing;
                const y = height / 2 + xOrigin;
                const x = height / 2 + 0.75; // Right of end (closer)
                const z = 0;

                const sprite = this.createTextSprite(results[i], {
                    fontsize: 40
                });
                sprite.position.set(x, y, z);
                sprite.scale.set(4, 2, 1);
                this.scene.add(sprite);
                this.textLabels.push(sprite);
            }
        } else {
            // Vertical Mode: Top to Bottom
            // Add player names at top
            for (let i = 0; i < players.length; i++) {
                const x = -width / 2 + i * spacing;
                const y = height + 0.8;
                const z = 0;

                const sprite = this.createTextSprite(players[i], {
                    fontsize: 40
                });
                sprite.position.set(x, y, z);
                sprite.scale.set(4, 2, 1);
                this.scene.add(sprite);
                this.textLabels.push(sprite);
            }

            // Add result names at bottom
            for (let i = 0; i < results.length; i++) {
                const x = -width / 2 + i * spacing;
                const y = -0.3; // Just below the floor
                const z = 0;

                const sprite = this.createTextSprite(results[i], {
                    fontsize: 40
                });
                sprite.position.set(x, y, z);
                sprite.scale.set(4, 2, 1);
                this.scene.add(sprite);
                this.textLabels.push(sprite);
            }
        }
    }

    createTextSprite(text, parameters = {}) {
        const fontface = parameters.fontface || 'Noto Sans KR, Arial';
        const fontsize = parameters.fontsize || 70;
        const defaultColor = this.theme === 'light' ? { r: 50, g: 50, b: 50, a: 1.0 } : { r: 255, g: 255, b: 255, a: 1.0 };
        const textColor = parameters.textColor || defaultColor;

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 512;
        canvas.height = 256;

        context.font = `${fontsize}px ${fontface}`;

        // Clear canvas (transparent background)
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Text with shadow for better visibility (only in dark mode)
        if (this.theme === 'dark') {
            context.shadowColor = 'rgba(0, 0, 0, 0.8)';
            context.shadowBlur = 10;
            context.shadowOffsetX = 2;
            context.shadowOffsetY = 2;
        }

        context.fillStyle = `rgba(${textColor.r},${textColor.g},${textColor.b},${textColor.a})`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, canvas.width / 2, canvas.height / 2);

        // Create sprite
        const texture = new THREE.Texture(canvas);
        texture.needsUpdate = true;

        const spriteMaterial = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthTest: false,
            depthWrite: false
        });
        const sprite = new THREE.Sprite(spriteMaterial);

        return sprite;
    }

    addBridgeParticles(position) {
        const particleCount = 20;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = position.x + (Math.random() - 0.5) * 2;
            positions[i * 3 + 1] = position.y + (Math.random() - 0.5) * 0.5;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: 0x22d3ee,
            size: 0.05,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.ladderGroup.add(particles);
    }

    createPlayer(playerIdx, color) {
        // Create a glowing sphere for the player
        const geometry = new THREE.SphereGeometry(0.2, 32, 32);
        const material = new THREE.MeshStandardMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.5,
            metalness: 0.8,
            roughness: 0.2
        });

        const sphere = new THREE.Mesh(geometry, material);
        sphere.castShadow = true;

        // Add outer glow
        const glowGeometry = new THREE.SphereGeometry(0.3, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        sphere.add(glow);

        // Add point light
        const light = new THREE.PointLight(color, 1, 3);
        sphere.add(light);

        // Store player index for name label
        sphere.userData.playerIdx = playerIdx;

        // Add trail particles
        const trailGeometry = new THREE.BufferGeometry();
        const trailPositions = new Float32Array(30 * 3);
        trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));

        const trailMaterial = new THREE.PointsMaterial({
            color: color,
            size: 0.1,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });

        const trail = new THREE.Points(trailGeometry, trailMaterial);
        sphere.userData.trail = trail;
        sphere.userData.trailPositions = [];
        this.scene.add(trail);

        this.scene.add(sphere);
        return sphere;
    }

    updatePlayerPosition(player, x, y, z, playerName, progress = 1, direction = 'vertical') {
        const landingHeight = 1.2;
        // For horizontal, landing limit is large X. 
        // But better to use progress for logic triggering.

        // Track previous position
        const prevX = player.userData.prevX || x;
        const prevY = player.userData.prevY || y;

        let isMovingDown = false;
        let isMovingHorizontally = false;
        let isLanding = false;

        if (direction === 'horizontal') {
            // Horizontal Logic: Moving Right (+X)
            isMovingDown = x - prevX > 0.01; // "Down" is +X
            isMovingHorizontally = Math.abs(y - prevY) > 0.01; // "Side" is Y

            // Landing when progress high and moving "Down" (+X)
            // x grows from -H/2 to H/2. End is H/2.
            // Check closeness to end
            const endX = this.ladderHeight / 2;
            isLanding = (endX - x) < landingHeight && !player.userData.landed && progress >= 0.95 && !isMovingHorizontally;
        } else {
            // Vertical Logic
            isMovingDown = prevY - y > 0.01;
            isMovingHorizontally = Math.abs(x - prevX) > 0.01;
            isLanding = y < landingHeight && !player.userData.landed && progress >= 0.95 && !isMovingHorizontally;
        }

        player.userData.prevX = x;
        player.userData.prevY = y;

        // Create name label if not exists
        if (!player.userData.nameLabel && playerName) {
            player.userData.nameLabel = this.createPlayerNameLabel(playerName);
            player.add(player.userData.nameLabel);
        }

        // Landing pad removed per user request
        // if (isLanding && !player.userData.landingPad) {
        //     player.userData.landingPad = this.createLandingPad(x, y, direction);
        //     this.scene.add(player.userData.landingPad);
        // }

        // Create thruster
        if (isLanding && !player.userData.thruster) {
            player.userData.thruster = this.createThruster(player, direction);
            player.add(player.userData.thruster);
        }

        // Slow landing effect
        if (isLanding) {
            let offset = 0;
            if (direction === 'horizontal') {
                const endX = this.ladderHeight / 2;
                const distRemaining = endX - x;
                const landingProgress = 1 - (distRemaining / landingHeight);
                // Currently simplified: let's trust x/y passed are correct physics wise from script.js,
                // but if we want "Slow down" effect, we artificially hold them back?
                // script.js `update3DPositions` calculates position based on linear distance.
                // To slow down, script.js animation logic needs modification or we offset visual here.
                // Let's just use the position directly for now to avoid desync with logic.
                // But for "visual impact", the vertical code had `Math.max(slowY...)`.
                player.position.set(x, y, z);
            } else {
                const landingProgress = 1 - (y / landingHeight);
                const slowY = landingHeight * (1 - Math.pow(landingProgress, 4));
                player.position.set(x, Math.max(slowY, 0.25), z);
            }

            if (player.userData.thruster) {
                // Fade thruster
                // Simplified fading
            }
        } else {
            player.position.set(x, y, z);
        }

        // Mark as landed
        let hasLanded = false;
        if (direction === 'horizontal') {
            // End is H/2. Check deviation.
            const endX = this.ladderHeight / 2;
            if (Math.abs(x - endX) < 0.3 && progress >= 0.99) hasLanded = true;
        } else {
            if (y <= 0.25 && progress >= 0.99) hasLanded = true;
        }

        if (hasLanded && !player.userData.landed) {
            player.userData.landed = true;
            if (player.userData.thruster) {
                player.remove(player.userData.thruster);
                player.userData.thruster = null;
            }
            this.createFireworks(x, y, z, player.material.color);
            this.playLandSound();
        }

        // Update trail
        const trail = player.userData.trail;
        const trailPositions = player.userData.trailPositions;
        trailPositions.push(x, y, z);
        if (trailPositions.length > 90) trailPositions.splice(0, 3);
        const positions = trail.geometry.attributes.position.array;
        for (let i = 0; i < trailPositions.length && i < positions.length; i++) {
            positions[i] = trailPositions[i];
        }
        trail.geometry.attributes.position.needsUpdate = true;

        if (player.children[0]) {
            player.children[0].rotation.y += 0.05;
        }
    }

    createLandingPad(x, y, direction = 'vertical') {
        const group = new THREE.Group();

        // Main pad
        const padGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.05, 32);
        const padMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            metalness: 0.8,
            roughness: 0.2
        });
        const pad = new THREE.Mesh(padGeometry, padMaterial);

        // Target
        const targetGeometry = new THREE.RingGeometry(0.15, 0.2, 32);
        const targetMaterial = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            side: THREE.DoubleSide
        });
        const target = new THREE.Mesh(targetGeometry, targetMaterial);
        target.position.y = 0.01;
        target.rotation.x = -Math.PI / 2;
        pad.add(target);

        group.add(pad);

        // Position Group
        group.position.set(x, y, 0);

        if (direction === 'horizontal') {
            // On right wall. Face Left.
            // Right wall normal is -X.
            // Pad normal is +Y.
            // Rotate Z +90 -> -X.
            group.rotation.z = Math.PI / 2;
            group.position.x += 0.15; // Offset
        } else {
            group.position.y += 0.15;
        }

        return group;
    }

    createThruster(player, direction = 'vertical') {
        const thrusterGroup = new THREE.Group();

        // Create multiple flame particles
        for (let i = 0; i < 20; i++) {
            const flameGeometry = new THREE.SphereGeometry(0.1 + Math.random() * 0.1, 8, 8);
            const flameMaterial = new THREE.MeshBasicMaterial({
                color: i < 10 ? 0xff6600 : 0xffaa00,
                transparent: true,
                opacity: 0.8,
                blending: THREE.AdditiveBlending
            });
            const flame = new THREE.Mesh(flameGeometry, flameMaterial);

            const angle = (i / 20) * Math.PI * 2;
            const radius = 0.1;

            if (direction === 'horizontal') {
                // Flames go Left (-X)
                flame.position.y = Math.cos(angle) * radius;
                flame.position.z = Math.sin(angle) * radius;
                flame.position.x = -0.3 - Math.random() * 0.2;
            } else {
                // Flames go Down (-Y)
                flame.position.x = Math.cos(angle) * radius;
                flame.position.z = Math.sin(angle) * radius;
                flame.position.y = -0.3 - Math.random() * 0.2;
            }
            thrusterGroup.add(flame);
        }
        return thrusterGroup;
    }

    createPlayerNameLabel(name) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 128;

        // 50% of top label size (fontsize 48 -> 24)
        context.font = '500 24px Noto Sans KR, Arial';

        // Clear canvas
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Text with shadow (only in dark mode)
        if (this.theme === 'dark') {
            context.shadowColor = 'rgba(0, 0, 0, 0.8)';
            context.shadowBlur = 8;
            context.shadowOffsetX = 2;
            context.shadowOffsetY = 2;
        }

        const textColor = this.theme === 'light' ? 'rgba(50, 50, 50, 1.0)' : 'rgba(255, 255, 255, 1.0)';
        context.fillStyle = textColor;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(name, canvas.width / 2, canvas.height / 2);

        // Create sprite
        const texture = new THREE.Texture(canvas);
        texture.needsUpdate = true;

        const spriteMaterial = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthTest: false,
            depthWrite: false
        });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(2.0, 1.0, 1); // 100% larger (2x)
        sprite.position.set(0, 0.5, 0); // Above the player

        return sprite;
    }

    setDirection(direction) {
        this.direction = direction;

        if (this.ladderGroup) {
            if (direction === 'horizontal') {
                this.ladderGroup.rotation.z = Math.PI / 2; // +90 deg
                this.ladderGroup.position.set(this.ladderHeight / 2, this.ladderHeight / 2, 0); // Center at (0, H/2)
            } else {
                this.ladderGroup.rotation.z = 0;
                this.ladderGroup.position.set(0, 0, 0);
            }
        }

        // Re-layout text labels
        if (this.players && this.results) {
            this.addTextLabels(this.players, this.results);
        }
    }

    createConfetti(x, y, z) {
        const particleCount = 40 + Math.floor(Math.random() * 30);
        const colors = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0xff00ff, 0x00ffff, 0xffa500];

        for (let i = 0; i < particleCount; i++) {
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = 0.15 + Math.random() * 0.2;
            const geometry = new THREE.PlaneGeometry(size, size);
            const material = new THREE.MeshBasicMaterial({
                color: color,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 1
            });

            const p = new THREE.Mesh(geometry, material);
            p.position.set(x, y, z);

            // Initial burst velocity
            const phi = Math.random() * Math.PI * 2;
            const theta = Math.random() * Math.PI * 0.5; // Mostly upwards
            const speed = 0.1 + Math.random() * 0.2;

            const velocity = {
                x: Math.sin(theta) * Math.cos(phi) * speed,
                y: Math.cos(theta) * speed,
                z: Math.sin(theta) * Math.sin(phi) * speed
            };

            const rotationSpeed = {
                x: Math.random() * 0.2,
                y: Math.random() * 0.2,
                z: Math.random() * 0.2
            };

            this.scene.add(p);
            this.confetti.push({
                mesh: p,
                velocity: velocity,
                rotationSpeed: rotationSpeed,
                age: 0,
                maxAge: 120 + Math.random() * 60
            });
        }
    }

    createFireworks(x, y, z, color) {
        // More spectacular particle-based fireworks
        const particleCount = 80 + Math.floor(Math.random() * 50);
        const particles = [];
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        const baseColor = new THREE.Color(color);

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;

            // Random vibrant colors based on base color
            const pColor = baseColor.clone();
            if (Math.random() > 0.5) {
                pColor.offsetHSL(Math.random() * 0.2 - 0.1, 0, Math.random() * 0.2);
            }
            colors[i * 3] = pColor.r;
            colors[i * 3 + 1] = pColor.g;
            colors[i * 3 + 2] = pColor.b;

            // Sphere distribution
            const phi = Math.random() * Math.PI * 2;
            const theta = Math.random() * Math.PI;
            const speed = 0.05 + Math.random() * 0.15;

            particles.push({
                vx: Math.sin(theta) * Math.cos(phi) * speed,
                vy: Math.sin(theta) * Math.sin(phi) * speed,
                vz: Math.cos(theta) * speed,
                life: 60 + Math.random() * 40
            });
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.15,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true
        });

        const points = new THREE.Points(geometry, material);
        this.scene.add(points);

        this.fireworks = this.fireworks || [];
        this.fireworks.push({
            mesh: points,
            particles: particles,
            age: 0,
            life: 100
        });

        // Also add the soft glow for that premium feel
        this.createSoftGlow(x, y, z, color);
    }

    createSoftGlow(x, y, z, color) {
        // Create multiple expanding rings of soft light
        for (let ring = 0; ring < 3; ring++) {
            const ringGeometry = new THREE.RingGeometry(0.1, 0.15, 32);
            const ringMaterial = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.8,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending
            });
            const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
            ringMesh.position.set(x, y, z);
            ringMesh.lookAt(this.camera.position); // Face camera
            this.scene.add(ringMesh);

            // Add to glow effects array for animation
            this.glowEffects = this.glowEffects || [];
            this.glowEffects.push({
                mesh: ringMesh,
                startScale: 0.1,
                maxScale: 3 + ring * 1.5,
                age: -ring * 10, // Stagger start
                life: 80,
                color: color
            });
        }

        // Create central glow sphere
        const glowGeometry = new THREE.SphereGeometry(0.3, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });
        const glowSphere = new THREE.Mesh(glowGeometry, glowMaterial);
        glowSphere.position.set(x, y, z);
        this.scene.add(glowSphere);

        this.glowEffects.push({
            mesh: glowSphere,
            startScale: 0.5,
            maxScale: 2.5,
            age: 0,
            life: 60,
            isSphere: true
        });

        // Add point light for ambient glow
        const pointLight = new THREE.PointLight(color, 2, 5);
        pointLight.position.set(x, y, z);
        this.scene.add(pointLight);

        this.glowEffects.push({
            mesh: pointLight,
            startIntensity: 2,
            age: 0,
            life: 60,
            isLight: true
        });
    }

    updateFireworks() {
        // Update spectacular particles
        if (this.fireworks) {
            for (let i = this.fireworks.length - 1; i >= 0; i--) {
                const fw = this.fireworks[i];
                fw.age++;

                const positions = fw.mesh.geometry.attributes.position.array;
                const opacity = 1 - (fw.age / fw.life);

                for (let j = 0; j < fw.particles.length; j++) {
                    const p = fw.particles[j];
                    // Move
                    positions[j * 3] += p.vx;
                    positions[j * 3 + 1] += p.vy;
                    positions[j * 3 + 2] += p.vz;

                    // Gravity
                    p.vy -= 0.002;

                    // Drag
                    p.vx *= 0.98;
                    p.vy *= 0.98;
                    p.vz *= 0.98;
                }

                fw.mesh.geometry.attributes.position.needsUpdate = true;
                fw.mesh.material.opacity = Math.max(0, opacity);

                if (fw.age >= fw.life) {
                }
            }
        }

        // Update confetti
        if (this.confetti) {
            for (let i = this.confetti.length - 1; i >= 0; i--) {
                const c = this.confetti[i];
                c.age++;

                // Move
                c.mesh.position.x += c.velocity.x;
                c.mesh.position.y += c.velocity.y;
                c.mesh.position.z += c.velocity.z;

                // Rotate
                c.mesh.rotation.x += c.rotationSpeed.x;
                c.mesh.rotation.y += c.rotationSpeed.y;
                c.mesh.rotation.z += c.rotationSpeed.z;

                // Physics
                c.velocity.y -= 0.005; // Gravity
                c.velocity.x *= 0.99;  // Air resistance
                c.velocity.z *= 0.99;

                // Fade out
                const opacity = 1 - (c.age / c.maxAge);
                c.mesh.material.opacity = Math.max(0, opacity);

                if (c.age >= c.maxAge) {
                    this.scene.remove(c.mesh);
                    c.mesh.geometry.dispose();
                    c.mesh.material.dispose();
                    this.confetti.splice(i, 1);
                }
            }
        }

        // Update soft glow effects
        if (!this.glowEffects) return;

        for (let i = this.glowEffects.length - 1; i >= 0; i--) {
            const glow = this.glowEffects[i];
            glow.age++;

            // Skip if not yet started (staggered rings)
            if (glow.age < 0) continue;

            const progress = glow.age / glow.life;

            if (glow.isLight) {
                // Fade out point light
                glow.mesh.intensity = glow.startIntensity * (1 - progress);
            } else if (glow.isSphere) {
                // Expand and fade sphere
                const scale = glow.startScale + (glow.maxScale - glow.startScale) * Math.pow(progress, 0.5);
                glow.mesh.scale.setScalar(scale);
                glow.mesh.material.opacity = 0.6 * (1 - progress);
            } else {
                // Expand rings
                const scale = glow.startScale + (glow.maxScale - glow.startScale) * Math.pow(progress, 0.3);
                glow.mesh.scale.setScalar(scale);
                glow.mesh.material.opacity = 0.8 * (1 - Math.pow(progress, 2));
            }

            if (glow.age >= glow.life) {
                this.scene.remove(glow.mesh);
                if (glow.mesh.geometry) glow.mesh.geometry.dispose();
                if (glow.mesh.material) glow.mesh.material.dispose();
                this.glowEffects.splice(i, 1);
            }
        }
    }

    playLandSound() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

            // Soft chime sound (pleasant arrival tone)
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
            osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.3);

            gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

            osc.start();
            osc.stop(audioCtx.currentTime + 0.5);

            // Soft shimmer overlay
            const osc2 = audioCtx.createOscillator();
            const gain2 = audioCtx.createGain();

            osc2.connect(gain2);
            gain2.connect(audioCtx.destination);

            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(1320, audioCtx.currentTime); // E6
            osc2.frequency.linearRampToValueAtTime(660, audioCtx.currentTime + 0.4);

            gain2.gain.setValueAtTime(0.15, audioCtx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);

            osc2.start();
            osc2.stop(audioCtx.currentTime + 0.4);

        } catch (e) {
            // Audio context might be blocked
        }
    }

    playFireworkSound() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const masterGain = audioCtx.createGain();
            masterGain.connect(audioCtx.destination);
            masterGain.gain.setValueAtTime(0.3, audioCtx.currentTime);

            // 1. Low thud (the boom)
            const boomOsc = audioCtx.createOscillator();
            const boomGain = audioCtx.createGain();
            boomOsc.connect(boomGain);
            boomGain.connect(masterGain);

            boomOsc.type = 'sine';
            boomOsc.frequency.setValueAtTime(100 + Math.random() * 50, audioCtx.currentTime);
            boomOsc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

            boomGain.gain.setValueAtTime(0.8, audioCtx.currentTime);
            boomGain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

            boomOsc.start();
            boomOsc.stop(audioCtx.currentTime + 0.3);

            // 2. High sparkle crackle
            const noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.5, audioCtx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let i = 0; i < noiseBuffer.length; i++) {
                output[i] = Math.random() * 2 - 1;
            }

            const noiseSource = audioCtx.createBufferSource();
            noiseSource.buffer = noiseBuffer;

            const noiseFilter = audioCtx.createBiquadFilter();
            noiseFilter.type = 'highpass';
            noiseFilter.frequency.setValueAtTime(1000 + Math.random() * 2000, audioCtx.currentTime);

            const noiseGain = audioCtx.createGain();
            noiseSource.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(masterGain);

            noiseGain.gain.setValueAtTime(0, audioCtx.currentTime);
            noiseGain.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.05);
            noiseGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.4);

            noiseSource.start();
        } catch (e) { }
    }

    playPopSound() {
        if (typeof window === 'undefined' || !window.AudioContext && !window.webkitAudioContext) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            const audioCtx = new AudioContext();
            const masterGain = audioCtx.createGain();
            masterGain.connect(audioCtx.destination);
            masterGain.gain.setValueAtTime(0.2, audioCtx.currentTime);

            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(masterGain);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(400 + Math.random() * 200, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);

            gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

            osc.start();
            osc.stop(audioCtx.currentTime + 0.1);
        } catch (e) { }
    }

    triggerGrandFinale() {
        this.isFinaleRunning = true;
        this.finaleTimer = 240; // ~4 seconds at 60fps
    }

    animate() {
        if (!this.isActive) return;
        requestAnimationFrame(() => this.animate());

        // Update controls
        this.controls.update();

        // Update fireworks
        this.updateFireworks();

        // Handle Grand Finale logic
        if (this.isFinaleRunning && this.finaleTimer > 0) {
            this.finaleTimer--;

            // Extra spectacular effects during the finale!
            if (this.finaleTimer % 6 === 0) { // Every 0.1s
                const x = (Math.random() - 0.5) * (this.ladderWidth + 15);
                const y = 8 + Math.random() * 12;
                const z = (Math.random() - 0.5) * 15;

                if (this.theme === 'dark') {
                    const colors = [0xffffff, 0xffff00, 0xff00ff, 0x00ffff, 0x00ff00, 0xff8800, 0xff0000];
                    const color = colors[Math.floor(Math.random() * colors.length)];
                    this.createFireworks(x, y, z, color);
                    this.playFireworkSound();
                } else {
                    this.createConfetti(x, y, z);
                    this.playPopSound();
                }
            }

            if (this.finaleTimer === 0) {
                this.isFinaleRunning = false;
            }
        }

        // Rotate ladder group slightly for dynamic effect
        if (this.ladderGroup) {
            this.ladderGroup.rotation.y = Math.sin(Date.now() * 0.0003) * 0.1;
        }

        // Render
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        const width = this.canvasWrapper.clientWidth;
        const height = this.canvasWrapper.clientHeight;
        const aspect = width / height;

        if (this.cameraMode === 'perspective') {
            this.camera.aspect = aspect;
            this.camera.updateProjectionMatrix();
        } else {
            // Isometric (Orthographic)
            const viewSize = 30; // Adjust based on scene size
            this.camera.left = -viewSize * aspect / 2;
            this.camera.right = viewSize * aspect / 2;
            this.camera.top = viewSize / 2;
            this.camera.bottom = -viewSize / 2;
            this.camera.updateProjectionMatrix();
        }

        this.renderer.setSize(width, height);
    }

    toggleCameraMode() {
        const width = this.canvasWrapper.clientWidth;
        const height = this.canvasWrapper.clientHeight;
        const aspect = width / height;

        if (this.cameraMode === 'perspective') {
            // Switch to Isometric
            this.cameraMode = 'isometric';
            const viewSize = 30; // 30 units wide scene coverage roughly
            this.camera = new THREE.OrthographicCamera(
                -viewSize * aspect / 2,
                viewSize * aspect / 2,
                viewSize / 2,
                -viewSize / 2,
                1,
                1000
            );
            this.camera.position.set(20, 20, 20); // Isometric typical angle
            this.camera.lookAt(0, 0, 0);
        } else {
            // Switch to Perspective
            this.cameraMode = 'perspective';
            this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
            this.camera.position.set(0, 8, 15);
            this.camera.lookAt(0, 0, 0);
        }

        // Update controls to use new camera
        this.controls.object = this.camera;
        this.controls.update();

        return this.cameraMode;
    }

    getAdjustedColor(hex) {
        if (this.theme === 'dark') {
            const color = new THREE.Color(hex);
            // Brighten by 30% (increase lightness)
            color.offsetHSL(0, 0, 0.15); // Offset by 0.15 is a substantial brightening for dark backgrounds
            return color.getHex();
        }
        return hex;
    }

    setTheme(theme) {
        this.theme = theme;
        // Change scene colors based on theme
        if (theme === 'dark') {
            this.scene.background = new THREE.Color(0x0a0a0a);
            this.scene.fog = new THREE.Fog(0x0a0a0a, 10, 50);
        } else {
            this.scene.background = new THREE.Color(0xf8fafc);
            this.scene.fog = new THREE.Fog(0xf8fafc, 10, 50);
        }

        // Refresh grid colors
        if (this.floorGrid) {
            this.scene.remove(this.floorGrid);
            this.addGridPlane(this.ladderWidth, this.ladderHeight);
        }

        // Refresh materials to apply brightness adjustment
        if (this.currentMaterialType) {
            this.setMaterial(this.currentMaterialType);
        } else {
            this.updateLadderColors();
        }

        // Re-apply wireframe if active to update colors based on theme
        if (this.wireframeEnabled) {
            this.setWireframe(true);
        }

        // Update existing text labels for theme
        if (this.players && this.results) {
            this.addTextLabels(this.players, this.results);
        }

        // Update player name labels if they exist
        this.animatedObjects.forEach(obj => {
            if (obj.userData && obj.userData.nameLabel && obj.userData.playerName) {
                obj.remove(obj.userData.nameLabel);
                obj.userData.nameLabel = this.createPlayerNameLabel(obj.userData.playerName);
                obj.add(obj.userData.nameLabel);
            }
        });
    }

    updateLadderColors() {
        if (!this.ladderGroup) return;
        this.ladderGroup.traverse((child) => {
            if (child.isMesh && child.material.type === 'MeshStandardMaterial') {
                const color = child.material.color.getHex();
                child.material.color.setHex(this.getAdjustedColor(color));
                if (child.material.emissive) {
                    child.material.emissive.setHex(this.getAdjustedColor(color));
                }
                child.material.needsUpdate = true;
            }
        });
    }

    setMaterial(materialType) {
        // Create procedural textures for different materials
        const createBumpMap = (type) => {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');

            if (type === 'wood') {
                // Wood grain pattern
                for (let i = 0; i < canvas.height; i++) {
                    const noise = Math.sin(i * 0.1) * 20 + Math.random() * 10;
                    ctx.fillStyle = `rgb(${139 + noise}, ${69 + noise}, ${19 + noise})`;
                    ctx.fillRect(0, i, canvas.width, 1);
                }
            } else if (type === 'nature') {
                // Organic texture
                for (let y = 0; y < canvas.height; y++) {
                    for (let x = 0; x < canvas.width; x++) {
                        const noise = Math.random() * 50;
                        ctx.fillStyle = `rgb(${34 + noise}, ${139 + noise}, ${34 + noise})`;
                        ctx.fillRect(x, y, 1, 1);
                    }
                }
            } else if (type === 'crystal') {
                // Crystalline facets
                ctx.fillStyle = '#88ccff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                for (let i = 0; i < 20; i++) {
                    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.random() * 0.5})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
                    ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
                    ctx.stroke();
                }
            }

            const texture = new THREE.Texture(canvas);
            texture.needsUpdate = true;
            return texture;
        };

        // Material properties for different types
        const materials = {
            metal: {
                color: 0x6366f1,
                metalness: 0.9,
                roughness: 0.1,
                bumpScale: 0.02
            },
            wood: {
                color: 0x8B4513,
                metalness: 0.1,
                roughness: 0.9,
                bumpScale: 0.1,
                hasTexture: true
            },
            crystal: {
                color: 0x88ccff,
                metalness: 0.2,
                roughness: 0.0,
                transparent: true,
                opacity: 0.7,
                bumpScale: 0.05,
                hasTexture: true
            },
            plastic: {
                color: 0xff6b9d,
                metalness: 0.3,
                roughness: 0.4,
                bumpScale: 0.01
            },
            nature: {
                color: 0x228B22,
                metalness: 0.0,
                roughness: 1.0,
                bumpScale: 0.15,
                hasTexture: true
            }
        };

        const mat = materials[materialType] || materials.metal;
        this.currentMaterialType = materialType;

        const adjustedColor = this.getAdjustedColor(mat.color);
        if (this.ladderGroup) {
            this.ladderGroup.traverse((child) => {
                if (child.isMesh && child.material.type === 'MeshStandardMaterial') {
                    child.material.color.setHex(adjustedColor);
                    child.material.metalness = mat.metalness;
                    child.material.roughness = mat.roughness;
                    if (child.material.emissive) {
                        child.material.emissive.setHex(adjustedColor);
                    }

                    // Add texture and bump map
                    if (mat.hasTexture) {
                        const bumpMap = createBumpMap(materialType);
                        child.material.map = bumpMap;
                        child.material.bumpMap = bumpMap;
                        child.material.bumpScale = mat.bumpScale;
                    } else {
                        child.material.map = null;
                        child.material.bumpMap = null;
                    }

                    if (mat.transparent) {
                        child.material.transparent = true;
                        child.material.opacity = mat.opacity;
                    } else {
                        child.material.transparent = false;
                        child.material.opacity = 1.0;
                    }
                    child.material.needsUpdate = true;
                }
            });
        }
    }

    setWireframe(enabled) {
        this.wireframeEnabled = enabled;
        // Toggle wireframe mode
        if (this.ladderGroup) {
            this.ladderGroup.traverse((child) => {
                if (child.isMesh) {
                    child.material.wireframe = enabled;

                    // Adjust colors for better visibility in wireframe mode
                    if (enabled) {
                        if (!child.userData.originalColor) {
                            child.userData.originalColor = child.material.color.clone();
                        }
                        if (this.theme === 'dark') {
                            child.material.color.setHex(0xaaaaaa); // Light gray for dark theme
                        } else {
                            child.material.color.setHex(0x444444); // Dark gray for light theme
                        }
                    } else if (!enabled && child.userData.originalColor) {
                        child.material.color.copy(child.userData.originalColor);
                    }

                    child.material.needsUpdate = true;
                }
            });
        }
    }

    dispose() {
        this.isActive = false;
        // Clean up
        if (this.renderer) {
            this.canvasWrapper.removeChild(this.renderer.domElement);
            this.renderer.dispose();
        }
        if (this.controls) {
            this.controls.dispose();
        }
    }
}
