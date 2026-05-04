const WIDTH = 1536;
const HEIGHT = 864;
const FLOOR_Y = 662;
const WORLD_WIDTH = 3780;

const COLOR = {
  ink: 0x111219,
  panel: 0x15161e,
  panelLight: 0xd7d5cf,
  gold: 0xf0cf64,
  red: 0xf01c2a,
  blue: 0x2a91d8,
  stone: 0x77746e,
  stoneDark: 0x484844,
  skin: 0xd89a62,
  hair: 0x111111,
};

const clamp = Phaser.Math.Clamp;

class MainScene extends Phaser.Scene {
  constructor() {
    super("main");
    this.cvDodged = 0;
    this.health = 100;
    this.exp = 0;
    this.invulnerableUntil = 0;
    this.gameState = "intro";
  }

  preload() {
    this.makeTextures();
    this.load.image("hoodieSheetAsset", "assets/enemigo-hoodie.png");
    this.load.image("playerSheetAsset", "assets/personaje-principal.png");
    this.load.image("cvSheetAsset", "assets/proyectil-cv.png");
    this.load.image("hrSheetAsset", "assets/agente-rrhh.png");
    this.load.image("buttonAsset", "assets/boton-contratar.png");
    this.load.image("cafeAsset", "assets/cafe-edificio.png");
    this.load.image("lampAsset", "assets/farola.png");
    this.load.image("barcelonaBgAsset", "assets/fondo-barcelona.png");
    this.load.image("hudPortraitAsset", "assets/hud-retrato.png");
    this.load.image("objectivePanelAsset", "assets/panel-objetivo.png");
    this.load.image("baseSheetAsset", "assets/base.png");
    this.load.image("floorTilesAsset", "assets/tiles-suelo.png");
    this.load.image("balustradeSheetAsset", "assets/barandilla.png");
  }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, HEIGHT);
    this.cameras.main.setBackgroundColor("#4c90d0");

    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      r: Phaser.Input.Keyboard.KeyCodes.R,
    });

    this.makeImportedAssetTextures();
    this.buildWorld();
    this.buildPlayer();
    this.buildCrowd();
    this.buildGoal();
    this.buildHud();
    this.buildDialog();

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08, -180, 110);
    this.physics.add.overlap(this.player, this.cvGroup, this.hitByCv, null, this);
    this.physics.add.overlap(this.player, this.seekers, this.bumpSeeker, null, this);
  }

  update(time, delta) {
    const dt = delta / 1000;
    if (this.gameState === "intro") {
      this.player.setVelocity(0, 0);
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.left) ||
        Phaser.Input.Keyboard.JustDown(this.keys.right) ||
        Phaser.Input.Keyboard.JustDown(this.keys.up) ||
        Phaser.Input.Keyboard.JustDown(this.keys.down) ||
        Phaser.Input.Keyboard.JustDown(this.keys.a) ||
        Phaser.Input.Keyboard.JustDown(this.keys.d) ||
        Phaser.Input.Keyboard.JustDown(this.keys.w) ||
        Phaser.Input.Keyboard.JustDown(this.keys.s)
      ) {
        this.dialog.setVisible(false);
        this.gameState = "playing";
      }
      return;
    }

    if (this.gameState === "won" || this.gameState === "lost") {
      this.player.setVelocity(0, 0);
      if (Phaser.Input.Keyboard.JustDown(this.keys.r)) {
        this.scene.restart();
      }
      return;
    }

    this.updatePlayer(time);
    this.updateSeekers(time, dt);
    this.updateCvPapers(time);
    this.updateGoal(time);
    this.updateHud();
  }

  makeTextures() {
    this.drawPersonTexture("player", {
      hair: "#101114",
      shirt: "#16181b",
      pants: "#121317",
      shoes: "#0b0b0d",
      face: "#d99a63",
      accent: "#2b2d32",
    });
    this.drawPersonTexture("hoodie", {
      hair: "#151515",
      shirt: "#24262a",
      pants: "#1f405c",
      shoes: "#f0f0ec",
      face: "#c98652",
      accent: "#050505",
      beard: true,
      glasses: true,
    });
    this.drawPersonTexture("runner", {
      hair: "#4a2818",
      shirt: "#111111",
      pants: "#1a1a1d",
      shoes: "#f1eee7",
      face: "#d99a63",
      accent: "#7b3f25",
    });
    this.drawPersonTexture("cap", {
      hair: "#0f1013",
      shirt: "#68717b",
      pants: "#17324c",
      shoes: "#0b0b0e",
      face: "#d39a64",
      accent: "#0b0e14",
      cap: true,
    });
    this.drawPersonTexture("hr", {
      hair: "#5b321e",
      shirt: "#24314d",
      pants: "#20222b",
      shoes: "#101014",
      face: "#dca06a",
      accent: "#f4d27a",
    });
    this.drawCvTexture();
    this.drawButtonTexture();
  }

  makeImportedAssetTextures() {
    this.makePlayerAssetFrames();
    this.makeHoodieAssetFrames();
    this.makeCvAssetFrames();
    this.makeHrAssetFrames();
    this.createCleanTexture("hireButtonAsset", "buttonAsset", 40, 145, 1070, 330);
    this.createCleanTexture("hudPortraitClean", "hudPortraitAsset", 260, 55, 620, 570);
    this.createCleanTexture("objectivePanelClean", "objectivePanelAsset", 40, 125, 1075, 405);
    this.createCleanTexture("cafeClean", "cafeAsset", 65, 35, 1540, 850);
    this.createCleanTexture("lampClean", "lampAsset", 720, 35, 245, 870);
    this.createCroppedTexture("floorStrip", "floorTilesAsset", 0, 150, 1672, 635);
    this.createCleanTexture("balustradeClean", "balustradeSheetAsset", 0, 205, 1152, 235, null, true);
  }

  makePlayerAssetFrames() {
    if (this.textures.exists("playerAsset0")) return;

    const frameW = 209;
    for (let i = 0; i < 8; i += 1) {
      this.createCleanTexture(`playerAsset${i}`, "playerSheetAsset", i * frameW, 250, frameW, 440);
    }
  }

  makeHoodieAssetFrames() {
    if (this.textures.exists("hoodieAssetRun0")) return;

    const source = this.textures.get("hoodieSheetAsset").getSourceImage();
    const frameW = 418;
    const frameH = 470;
    const runRegions = [0, 1, 2, 3].map((i) => ({
      key: `hoodieAssetRun${i}`,
      sx: i * frameW,
      sy: 0,
      sw: frameW,
      sh: frameH,
    }));
    const throwRegions = [
      { key: "hoodieAssetThrow0", sx: 225, sy: 470, sw: 455, sh: 470 },
      { key: "hoodieAssetThrow1", sx: 650, sy: 470, sw: 650, sh: 470 },
    ];

    [...runRegions, ...throwRegions].forEach((region) => {
      this.createCleanTexture(region.key, "hoodieSheetAsset", region.sx, region.sy, region.sw, region.sh, source);
    });
  }

  makeCvAssetFrames() {
    if (this.textures.exists("cvAsset0")) return;

    const frameW = 418;
    const frameH = 470;
    for (let y = 0; y < 2; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        const index = y * 4 + x;
        this.createCleanTexture(`cvAsset${index}`, "cvSheetAsset", x * frameW, y * frameH, frameW, frameH);
      }
    }
  }

  makeHrAssetFrames() {
    if (this.textures.exists("hrAsset0")) return;

    const frameW = 288;
    for (let i = 0; i < 4; i += 1) {
      this.createCleanTexture(`hrAsset${i}`, "hrSheetAsset", i * frameW, 0, frameW, 640);
    }
  }

  createCleanTexture(key, sourceKey, sx, sy, sw, sh, sourceOverride = null, clearAllChecker = false) {
    if (this.textures.exists(key)) return;

    const source = sourceOverride || this.textures.get(sourceKey).getSourceImage();
    const texture = this.textures.createCanvas(key, sw, sh);
    const ctx = texture.getContext();
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
    this.clearCheckerBackground(ctx, sw, sh, clearAllChecker);
    texture.refresh();
  }

  createCroppedTexture(key, sourceKey, sx, sy, sw, sh) {
    if (this.textures.exists(key)) return;

    const source = this.textures.get(sourceKey).getSourceImage();
    const texture = this.textures.createCanvas(key, sw, sh);
    const ctx = texture.getContext();
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
    texture.refresh();
  }

  clearCheckerBackground(ctx, width, height, clearAllChecker = false) {
    const image = ctx.getImageData(0, 0, width, height);
    const data = image.data;
    const seen = new Uint8Array(width * height);
    const queue = [];
    const isBackground = (index) => {
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      return r > 214 && g > 214 && b > 214 && max - min < 20;
    };
    if (clearAllChecker) {
      for (let p = 0; p < width * height; p += 1) {
        const i = p * 4;
        if (isBackground(i)) data[i + 3] = 0;
      }
      ctx.putImageData(image, 0, 0);
      return;
    }
    const push = (x, y) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const p = y * width + x;
      if (seen[p]) return;
      const i = p * 4;
      if (!isBackground(i)) return;
      seen[p] = 1;
      queue.push([x, y]);
    };

    for (let x = 0; x < width; x += 1) {
      push(x, 0);
      push(x, height - 1);
    }
    for (let y = 0; y < height; y += 1) {
      push(0, y);
      push(width - 1, y);
    }

    while (queue.length) {
      const [x, y] = queue.pop();
      const p = y * width + x;
      data[p * 4 + 3] = 0;
      push(x + 1, y);
      push(x - 1, y);
      push(x, y + 1);
      push(x, y - 1);
    }

    ctx.putImageData(image, 0, 0);
  }

  drawPersonTexture(key, colors) {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x000000, 0.28);
    g.fillEllipse(39, 124, 70, 12);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(colors.pants).color);
    g.fillRect(25, 72, 13, 38);
    g.fillRect(43, 73, 13, 40);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(colors.shoes).color);
    g.fillRect(19, 107, 22, 8);
    g.fillRect(42, 110, 23, 8);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(colors.shirt).color);
    g.fillRect(20, 39, 38, 38);
    g.fillRect(17, 46, 9, 30);
    g.fillRect(55, 47, 9, 28);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(colors.face).color);
    g.fillRect(25, 18, 27, 25);
    g.fillRect(16, 74, 9, 10);
    g.fillRect(59, 73, 9, 10);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(colors.hair).color);
    g.fillRect(20, 13, 34, 14);
    g.fillRect(17, 23, 10, 22);
    g.fillRect(46, 23, 10, 18);
    if (colors.cap) {
      g.fillStyle(0x0b0e14);
      g.fillRect(17, 9, 37, 11);
      g.fillRect(48, 15, 20, 7);
    }
    g.fillStyle(0x0a0a0d);
    g.fillRect(33, 29, 4, 4);
    g.fillRect(47, 29, 4, 4);
    if (colors.glasses) {
      g.lineStyle(3, 0x070708, 1);
      g.strokeRect(29, 27, 9, 7);
      g.strokeRect(43, 27, 9, 7);
    }
    if (colors.beard) {
      g.fillStyle(0x0a0a0a);
      g.fillRect(30, 35, 23, 9);
    }
    g.lineStyle(4, Phaser.Display.Color.HexStringToColor(colors.accent).color, 1);
    g.strokeRect(22, 40, 34, 36);
    g.generateTexture(key, 78, 130);
    g.destroy();
  }

  drawCvTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff);
    g.fillRect(5, 4, 46, 55);
    g.fillStyle(0xd9d9d9);
    g.fillTriangle(39, 4, 51, 4, 51, 16);
    g.lineStyle(3, 0x242424);
    g.strokeRect(5, 4, 46, 55);
    g.fillStyle(0x101010);
    g.fillRect(12, 19, 31, 5);
    g.fillRect(12, 33, 25, 4);
    g.fillRect(12, 43, 30, 4);
    g.generateTexture("cv", 58, 66);
    g.destroy();
  }

  drawButtonTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x1f2130);
    g.fillRect(0, 0, 210, 76);
    g.lineStyle(6, 0xe8e3d6);
    g.strokeRect(4, 4, 202, 68);
    g.lineStyle(3, 0x6b6d79);
    g.strokeRect(11, 11, 188, 54);
    g.generateTexture("hireButton", 210, 76);
    g.destroy();
  }

  buildWorld() {
    this.add.rectangle(WORLD_WIDTH / 2, HEIGHT / 2, WORLD_WIDTH, HEIGHT, 0x559bd7).setScrollFactor(0.15);

    const bgSource = this.textures.get("barcelonaBgAsset").getSourceImage();
    const bgScale = 0.82;
    const bgWidth = bgSource.width * bgScale;
    for (let x = 0; x < WORLD_WIDTH + bgWidth; x += bgWidth - 8) {
      this.add.image(x - 55, -8, "barcelonaBgAsset").setOrigin(0, 0).setScale(bgScale).setScrollFactor(0.35).setDepth(0).setAlpha(0.92);
    }

    this.add.image(-400, FLOOR_Y - 50, "cafeClean").setOrigin(0, 1).setScale(0.43).setDepth(4);
    this.add.image(WORLD_WIDTH - 690, FLOOR_Y - 50, "cafeClean").setOrigin(0, 1).setScale(0.43).setDepth(4);

    [390, 1285, 2200, 3290].forEach((x, index) => {
      const foreground = index % 2 === 0;
      this.add.image(x, foreground ? FLOOR_Y + 104 : FLOOR_Y - 82, "lampClean")
        .setOrigin(0.5, 1)
        .setScale(foreground ? 0.44 : 0.37)
        .setDepth(foreground ? 16 : 5)
        .setAlpha(foreground ? 1 : 0.86);
    });

    this.addBalustradeAsset();

    const floorScale = 0.52;
    const floorWidth = 1672 * floorScale;
    for (let x = 0; x < WORLD_WIDTH + floorWidth; x += floorWidth - 2) {
      this.add.image(x, FLOOR_Y - 96, "floorStrip").setOrigin(0, 0).setScale(floorScale).setDepth(3).setAlpha(0.82);
    }
    this.add.rectangle(WORLD_WIDTH / 2, FLOOR_Y + 91, WORLD_WIDTH, 145, 0x0f1015, 0.48).setDepth(7);
  }

  addBalustradeAsset() {
    const railScale = 0.62;
    const railWidth = 1152 * railScale;
    for (let x = -20; x < WORLD_WIDTH + railWidth; x += railWidth - 2) {
      this.add.image(x, FLOOR_Y - 210, "balustradeClean").setOrigin(0, 0).setScale(railScale).setDepth(2);
    }
  }

  makeBalustrade() {
    const y = FLOOR_Y - 118;
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x8b7d68, 0.94);
    g.fillRect(0, y, WORLD_WIDTH, 15);
    g.fillRect(0, y + 81, WORLD_WIDTH, 16);
    g.fillStyle(0x594f44, 0.9);
    g.fillRect(0, y + 96, WORLD_WIDTH, 7);
    for (let x = -20; x < WORLD_WIDTH + 60; x += 45) {
      g.fillStyle(0xb0a18a, 0.95);
      g.fillRect(x + 12, y + 17, 14, 63);
      g.fillStyle(0x6f6253, 0.95);
      g.fillRect(x + 10, y + 17, 18, 7);
      g.fillRect(x + 9, y + 72, 20, 8);
      g.fillStyle(0xd1c0a3, 0.75);
      g.fillRect(x + 15, y + 24, 4, 44);
    }
  }

  makeClouds() {
    const clouds = [
      [1040, 155, 1.1],
      [1445, 208, 0.78],
      [2180, 146, 0.95],
      [2630, 230, 0.7],
      [3270, 178, 1],
    ];
    clouds.forEach(([x, y, s]) => {
      const g = this.add.graphics().setScrollFactor(0.2);
      g.fillStyle(0xd9edf6, 0.65);
      g.fillRect(x, y, 90 * s, 12 * s);
      g.fillRect(x + 34 * s, y - 22 * s, 60 * s, 34 * s);
      g.fillRect(x + 86 * s, y - 9 * s, 70 * s, 20 * s);
    });
  }

  makeSkyline() {
    for (let x = 450; x < WORLD_WIDTH; x += 80) {
      const h = Phaser.Math.Between(72, 150);
      const c = Phaser.Math.RND.pick([0xba8960, 0xd1a06a, 0x8f7460, 0xc5a27b]);
      this.add.rectangle(x, 535 - h / 2, 58, h, c).setScrollFactor(0.35);
      this.add.rectangle(x + 20, 537 - h, 16, 18, 0x8b3d32).setScrollFactor(0.35);
    }
    this.add.rectangle(1830, 475, 1140, 88, 0x5d8150, 0.9).setScrollFactor(0.42);
  }

  makeSagradaFamilia(x, y, scale) {
    const g = this.add.graphics().setScrollFactor(0.28);
    const base = 0xc6a06d;
    [0, 64, 128, 210, 282].forEach((off, i) => {
      const h = [350, 425, 385, 315, 370][i] * scale;
      const w = [36, 42, 38, 34, 36][i] * scale;
      g.fillStyle(base, 1);
      g.fillRect(x + off * scale, y - h, w, h);
      g.fillStyle(0x6e594c, 1);
      g.fillTriangle(x + off * scale - 8, y - h, x + off * scale + w / 2, y - h - 80 * scale, x + off * scale + w + 8, y - h);
      g.fillStyle(0xd9b582, 1);
      for (let yy = y - h + 35 * scale; yy < y - 20 * scale; yy += 36 * scale) {
        g.fillRect(x + off * scale + 9 * scale, yy, 8 * scale, 18 * scale);
        g.fillRect(x + off * scale + 23 * scale, yy, 8 * scale, 18 * scale);
      }
    });
    g.fillStyle(0x765e4c, 1);
    g.fillRect(x + 10 * scale, y - 120 * scale, 355 * scale, 125 * scale);
    g.fillStyle(0xe7d2a8, 1);
    g.fillRect(x + 72 * scale, y - 94 * scale, 44 * scale, 94 * scale);
    g.fillRect(x + 168 * scale, y - 110 * scale, 52 * scale, 110 * scale);
    g.fillRect(x + 268 * scale, y - 88 * scale, 42 * scale, 88 * scale);
  }

  makeTorreGlories(x, y) {
    const g = this.add.graphics().setScrollFactor(0.3);
    g.fillStyle(0x5f788c, 0.9);
    g.fillEllipse(x, y - 82, 90, 210);
    g.fillRect(x - 45, y - 190, 90, 112);
    g.fillStyle(0x9fc0ce, 0.35);
    for (let yy = y - 175; yy < y - 15; yy += 20) {
      for (let xx = x - 30; xx <= x + 25; xx += 18) {
        g.fillRect(xx, yy, 8, 5);
      }
    }
  }

  makeCafe(x) {
    const g = this.add.graphics();
    g.fillStyle(0x7a5635);
    g.fillRect(x, 0, 315, 560);
    g.fillStyle(0x3a2c22);
    for (let yy = 0; yy < 520; yy += 34) {
      for (let xx = x + 10; xx < x + 300; xx += 56) {
        g.fillRect(xx + Phaser.Math.Between(-4, 4), yy + Phaser.Math.Between(-3, 3), 46, 20);
      }
    }
    g.fillStyle(0x10181a);
    g.fillRect(x + 55, 340, 155, 210);
    g.lineStyle(5, 0x24535b);
    g.strokeRect(x + 60, 346, 145, 198);
    g.fillStyle(0x3b2516);
    g.fillRect(x + 38, 311, 205, 56);
    this.add.text(x + 54, 322, "CAFE DE L'OPERA", {
      fontFamily: "Courier New",
      fontSize: "26px",
      fontStyle: "bold",
      color: "#e6c45c",
    }).setResolution(1);
    g.fillStyle(0x4b2f1d);
    g.fillRect(x + 74, 190, 170, 74);
    g.fillStyle(0x5f743e);
    for (let i = 0; i < 26; i++) {
      g.fillRect(x + 72 + i * 7, 176 + Phaser.Math.Between(0, 22), 9, 16);
    }
    g.fillStyle(0x7c522f);
    g.fillRect(x + 32, 545, 60, 12);
    g.fillRect(x + 50, 502, 12, 53);
    g.fillRect(x + 110, 505, 44, 54);
    g.fillRect(x + 102, 522, 62, 12);
  }

  makePromenade() {
    const g = this.add.graphics();
    g.fillStyle(0x8d8172);
    g.fillRect(0, 545, WORLD_WIDTH, 130);
    g.fillStyle(0x4b514f);
    for (let x = 0; x < WORLD_WIDTH; x += 46) {
      g.fillRect(x, 565, 15, 88);
    }
    g.fillRect(0, 545, WORLD_WIDTH, 16);
    g.fillRect(0, 640, WORLD_WIDTH, 18);
    g.fillStyle(0x5f5b56);
    g.fillRect(0, FLOOR_Y, WORLD_WIDTH, 75);
  }

  makeLamps() {
    [395, 1290, 2260, 3380].forEach((x) => {
      const g = this.add.graphics();
      g.fillStyle(0x101318);
      g.fillRect(x, 235, 16, 425);
      g.fillRect(x - 30, 288, 76, 15);
      g.fillRect(x - 18, 195, 52, 92);
      g.fillStyle(0xe7eef2, 0.8);
      g.fillRect(x - 9, 208, 34, 62);
      g.lineStyle(5, 0x0d1014);
      g.strokeRect(x - 18, 195, 52, 92);
    });
  }

  makeCobblestones() {
    const g = this.add.graphics();
    for (let x = 0; x < WORLD_WIDTH; x += 42) {
      for (let y = 672; y < 762; y += 22) {
        g.lineStyle(2, 0x8f8b84, 0.55);
        g.strokeRect(x + Phaser.Math.Between(-8, 8), y + Phaser.Math.Between(-3, 3), 38, 18);
      }
    }
  }

  buildPlayer() {
    this.player = this.physics.add.sprite(565, FLOOR_Y - 66, "playerAsset0").setDepth(10);
    this.player.setScale(0.5).setOrigin(0.5, 0.72);
    this.player.body.setSize(72, 230).setOffset(69, 158);
    this.player.setCollideWorldBounds(true);
    this.player.setDrag(1300, 1300);
    this.player.setMaxVelocity(360, 285);
    this.player.lane = FLOOR_Y - 66;
    this.playerControlX = this.player.x;
    this.playerControlY = FLOOR_Y - 52;
    this.jumpUntil = 0;
  }

  buildCrowd() {
    this.seekers = this.physics.add.group();
    this.cvGroup = this.physics.add.group();
    const setup = [
      [1030, "hoodie", 1040, 1.0],
      [1375, "hoodie", 1260, 0.9],
      [1685, "hoodie", 1510, 1.04],
      [2035, "hoodie", 1810, 1.1],
      [2365, "hoodie", 2130, 0.95],
      [2700, "hoodie", 2460, 1.03],
      [3060, "hoodie", 2810, 1.12],
    ];
    setup.forEach(([x, key, trigger, speed], index) => {
      const textureKey = key === "hoodie" ? "hoodieAssetRun0" : key;
      const seeker = this.seekers.create(x, FLOOR_Y - 66, textureKey);
      if (key === "hoodie") {
        seeker.setScale(0.41).setOrigin(0.5, 0.67);
        seeker.body.setSize(88, 188).setOffset(151, 190);
      } else {
        seeker.body.setSize(40, 92).setOffset(19, 27);
      }
      seeker.setDepth(9);
      seeker.baseX = x;
      seeker.triggerX = trigger;
      seeker.speedFactor = speed;
      seeker.nextThrow = Phaser.Math.Between(2100, 3600);
      seeker.kind = key;
      seeker.lastThrowAt = 0;
      seeker.wave = index * 0.9;
    });
  }

  buildGoal() {
    this.button = this.add.image(WORLD_WIDTH - 258, 492, "hireButtonAsset").setScale(0.22).setDepth(9);
    this.hr = this.physics.add.sprite(WORLD_WIDTH - 215, FLOOR_Y - 50, "hrAsset0").setDepth(15);
    this.hr.setScale(0.32).setOrigin(0.5, 0.72).setFlipX(true);
    this.hr.body.enable = false;
    this.add.text(WORLD_WIDTH - 375, 405, "RR. HH.", {
      fontFamily: "Verdana, Arial, sans-serif",
      fontSize: "26px",
      fontStyle: "bold",
      color: "#1d1e27",
      backgroundColor: "#f0d778",
      padding: { x: 12, y: 7 },
    }).setDepth(8);
  }

  buildHud() {
    this.hud = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    const portraitBg = this.add.rectangle(76, 88, 118, 118, COLOR.panel).setStrokeStyle(5, COLOR.panelLight);
    const portrait = this.add.image(76, 95, "hudPortraitClean").setScale(0.18);
    const name = this.add.text(148, 43, "Andrés Gómez", this.textStyle(24, "#ffffff", true));
    this.heart = this.add.text(143, 79, "♥", this.textStyle(42, "#f21d2b", true));
    this.healthBack = this.add.rectangle(250, 92, 205, 28, 0x101116).setOrigin(0, 0.5).setStrokeStyle(4, 0xd4d4d4);
    this.healthBar = this.add.rectangle(254, 92, 186, 20, COLOR.red).setOrigin(0, 0.5);
    this.expLabel = this.add.text(148, 116, "EXP", this.textStyle(24, "#2aa3e8", true));
    this.expBack = this.add.rectangle(206, 129, 150, 20, 0x0e1015).setOrigin(0, 0.5).setStrokeStyle(3, 0x232733);
    this.expBar = this.add.rectangle(209, 129, 42, 12, COLOR.blue).setOrigin(0, 0.5);

    const objBox = this.add.image(WIDTH - 420, 91, "objectivePanelClean").setScale(0.37, 0.34);
    this.objTitle = this.add.text(WIDTH - 585, 35, "OBJETIVO", this.textStyle(31, "#f0cf64", true));
    this.objText = this.add.text(WIDTH - 585, 78, "Llega a RR. HH.", this.textStyle(25, "#ffffff"));
    this.cvText = this.add.text(WIDTH - 585, 118, "0/10 CV.pdf esquivados", this.textStyle(25, "#ffffff"));
    this.prompt = this.add.text(WIDTH - 430, HEIGHT - 54, "MOVER  WASD/FLECHAS    SALTAR  SPACE    REINICIAR  R", this.textStyle(22, "#ffffff", true));
    this.hud.add([portraitBg, portrait, name, this.heart, this.healthBack, this.healthBar, this.expLabel, this.expBack, this.expBar, objBox, this.objTitle, this.objText, this.cvText, this.prompt]);
  }

  buildDialog() {
    this.dialog = this.add.container(0, 0).setScrollFactor(0).setDepth(120);
    const box = this.add.rectangle(465, HEIGHT - 90, 610, 120, COLOR.panel, 0.96).setStrokeStyle(5, 0xd9d6ce);
    const faceBox = this.add.rectangle(80, HEIGHT - 93, 118, 118, COLOR.panel).setStrokeStyle(5, 0xd9d6ce);
    const face = this.add.image(80, HEIGHT - 86, "hudPortraitClean").setScale(0.18);
    const txt = this.add.text(165, HEIGHT - 132, "Otro dia en Barcelona...\nEsquiva 10 CV.pdf y llega a RR. HH.", this.textStyle(25, "#ffffff"));
    const hint = this.add.text(575, HEIGHT - 58, "SPACE", this.textStyle(22, "#ffffff", true));
    this.dialog.add([box, faceBox, face, txt, hint]);
  }

  updatePlayer(time) {
    const speed = 285;
    let vx = 0;
    let vy = 0;
    if (this.keys.left.isDown || this.keys.a.isDown) vx -= speed;
    if (this.keys.right.isDown || this.keys.d.isDown) vx += speed;
    if (this.keys.up.isDown || this.keys.w.isDown) vy -= speed * 0.7;
    if (this.keys.down.isDown || this.keys.s.isDown) vy += speed * 0.7;
    this.player.setVelocity(0, 0);

    if (Phaser.Input.Keyboard.JustDown(this.keys.space) && time > this.jumpUntil) {
      this.jumpUntil = time + 700;
      this.invulnerableUntil = time + 560;
      this.tweens.add({ targets: this.player, alpha: 0.45, duration: 70, yoyo: true, repeat: 3 });
    }
    const dt = this.game.loop.delta / 1000;
    this.playerControlX = clamp(this.playerControlX + vx * dt, 0, WORLD_WIDTH);
    this.playerControlY = clamp(this.playerControlY + vy * dt, FLOOR_Y - 102, FLOOR_Y + 2);
    this.player.flipX = vx < 0;
    const moving = Math.abs(vx) > 5 || Math.abs(vy) > 5;
    const playerFrame = time < this.jumpUntil ? 7 : moving ? 1 + Math.floor((time / 115) % 6) : 0;
    this.player.setTexture(`playerAsset${playerFrame}`);
    const jumpLift = time < this.jumpUntil ? Math.sin(((this.jumpUntil - time) / 700) * Math.PI) * -96 : 0;
    this.player.x = this.playerControlX;
    this.player.y = this.playerControlY + jumpLift;
    this.player.body.updateFromGameObject();
    this.player.angle = Math.sin(time * 0.012) * (moving ? 2.5 : 0.8);
  }

  updateSeekers(time, dt) {
    this.seekers.children.iterate((seeker) => {
      if (!seeker) return;
      const active = this.player.x + 720 > seeker.triggerX && this.player.x < seeker.x + 500;
      const targetX = active ? this.player.x + 105 : seeker.baseX;
      const dir = Math.sign(targetX - seeker.x);
      seeker.setVelocityX(dir * 58 * seeker.speedFactor);
      seeker.y = FLOOR_Y - 66 + Math.sin(time * 0.004 + seeker.wave) * 18;
      seeker.flipX = dir < 0;
      if (seeker.kind === "hoodie") {
        const isThrowing = time - seeker.lastThrowAt < 300;
        const frame = isThrowing ? `hoodieAssetThrow${Math.floor((time / 150) % 2)}` : `hoodieAssetRun${Math.floor((time / 125 + seeker.wave) % 4)}`;
        seeker.setTexture(frame);
      }
      if (active && time > seeker.nextThrow) {
        this.throwCv(seeker, time);
        seeker.lastThrowAt = time;
        seeker.nextThrow = time + Phaser.Math.Between(2750, 4600);
      }
    });
  }

  throwCv(seeker, time) {
    const cv = this.cvGroup.create(seeker.x - 35, seeker.y - 36, `cvAsset${Phaser.Math.Between(0, 7)}`);
    cv.setScale(0.13);
    cv.setDepth(12);
    cv.body.setSize(190, 125).setOffset(112, 178);
    const angle = Phaser.Math.Angle.Between(seeker.x, seeker.y, this.player.x, this.player.y);
    const speed = Phaser.Math.Between(118, 178);
    cv.setVelocity(Math.cos(angle) * speed - 32, Math.sin(angle) * speed);
    cv.setAngularVelocity(Phaser.Math.Between(-130, 130));
    cv.birth = time;
    cv.counted = false;
  }

  updateCvPapers(time) {
    this.cvGroup.children.iterate((cv) => {
      if (!cv) return;
      if (!cv.counted && cv.x < this.player.x - 110) {
        cv.counted = true;
        this.cvDodged += 1;
        this.exp = clamp(this.exp + 10, 0, 100);
      }
      if (time - cv.birth > 4300 || cv.y > HEIGHT + 80 || cv.x < this.cameras.main.scrollX - 180) {
        cv.destroy();
      }
    });
    this.children.list.forEach((child) => {
      const paper = child.getData && child.getData("paper");
      if (paper && paper.active) {
        child.setPosition(paper.x - 22, paper.y + 10).setAngle(paper.angle);
      } else if (paper) {
        child.destroy();
      }
    });
  }

  updateGoal(time) {
    const nearGoal = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.hr.x, this.hr.y) < 145;
    this.button.setScale(nearGoal ? 0.22 + Math.sin(time * 0.012) * 0.01 : 0.22);
    this.hr.setTexture(nearGoal ? `hrAsset${1 + Math.floor((time / 260) % 3)}` : "hrAsset0");
    if (nearGoal && this.cvDodged >= 10) {
      this.win();
    } else if (nearGoal) {
      this.objText.setText("Faltan CVs por esquivar");
    } else {
      this.objText.setText("Llega a RR. HH.");
    }
  }

  hitByCv(player, cv) {
    if (this.time.now < this.invulnerableUntil) return;
    const sameLane = Math.abs(cv.y - this.playerControlY) < 44;
    if (!sameLane) return;
    cv.destroy();
    this.damage(11);
  }

  bumpSeeker(player, seeker) {
    if (this.time.now < this.invulnerableUntil) return;
    const sameLane = Math.abs(seeker.y - this.playerControlY) < 58;
    if (!sameLane) return;
    this.damage(5);
    const push = player.x < seeker.x ? -240 : 240;
    player.setVelocityX(push);
  }

  damage(amount) {
    this.health = clamp(this.health - amount, 0, 100);
    this.invulnerableUntil = this.time.now + 780;
    this.cameras.main.shake(110, 0.004);
    this.tweens.add({ targets: this.player, tint: 0xff3333, duration: 80, yoyo: true, repeat: 3, onComplete: () => this.player.clearTint() });
    if (this.health <= 0) this.lose();
  }

  win() {
    this.gameState = "won";
      this.showEndPanel("CONTRATADO", "Enhorabuena, has llegado a RR.HH.\nPulsa R para jugar otra vez.");
  }

  lose() {
    this.gameState = "lost";
    this.showEndPanel("GAME OVER", "Demasiado networking agresivo.\nPulsa R para intentarlo de nuevo.");
  }

  showEndPanel(title, body) {
    const panel = this.add.container(WIDTH / 2, HEIGHT / 2).setScrollFactor(0).setDepth(150);
    panel.add(this.add.rectangle(0, 0, 620, 230, COLOR.panel, 0.97).setStrokeStyle(6, 0xe0ddd6));
    panel.add(this.add.text(-245, -82, title, this.textStyle(46, "#f0cf64", true)));
    panel.add(this.add.text(-245, -18, body, this.textStyle(26, "#ffffff")));
  }

  updateHud() {
    this.healthBar.width = 186 * (this.health / 100);
    this.expBar.width = 134 * (this.exp / 100);
    this.cvText.setText(`${Math.min(this.cvDodged, 10)}/10 CV.pdf esquivados`);
  }

  textStyle(size, color, bold = false) {
    return {
      fontFamily: "Verdana, Arial, sans-serif",
      fontSize: `${size}px`,
      fontStyle: bold ? "bold" : "normal",
      color,
      stroke: "#000000",
      strokeThickness: bold ? 3 : 2,
    };
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: WIDTH,
  height: HEIGHT,
  pixelArt: true,
  roundPixels: true,
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: MainScene,
});
