class EcosystemGrid {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    
    this.config = {
      cellSize: 5,
      gridWidth: 120,
      gridHeight: 80,
      speed: 1,
      growthRate: 0.65,
      mutationRate: 0.02,
      competition: 0.4
    };

    this.canvas.width = this.config.gridWidth * this.config.cellSize;
    this.canvas.height = this.config.gridHeight * this.config.cellSize;

    this.grid = new Array(this.config.gridHeight);
    this.nutrients = new Map();
    this.frameCount = 0;
    this.lastFpsTime = 0;
    this.fps = 0;
    this.isPaused = false;
    this.eventLog = [];
    this.lastEventTime = 0;

    this.initializeGrid();
    this.seedEcosystem();
    this.animate();
  }

  initializeGrid() {
    for (let y = 0; y < this.config.gridHeight; y++) {
      this.grid[y] = new Array(this.config.gridWidth);
      for (let x = 0; x < this.config.gridWidth; x++) {
        this.grid[y][x] = new MossCell(x, y);
      }
    }
  }
  
  getCell(x, y) {
    if (x >= 0 && x < this.config.gridWidth && y >= 0 && y < this.config.gridHeight) {
      return this.grid[y][x];
    }
    return null;
  }

  seedEcosystem() {
    const roles = Object.values(roleTypes);
    const seedCount = 15;
    
    for (let i = 0; i < seedCount; i++) {
      const x = Math.floor(Math.random() * this.config.gridWidth);
      const y = Math.floor(Math.random() * this.config.gridHeight);
      const role = roles[Math.floor(Math.random() * roles.length)];
      
      this.grid[y][x].setRole(role, 0.8 + Math.random() * 0.2);
    }
    
    // Add initial nutrients
    this.addNutrientPatch(20);
  }

  getNeighbors(x, y, radius = 1) {
    const neighbors = [];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < this.config.gridWidth && ny >= 0 && ny < this.config.gridHeight) {
          neighbors.push(this.grid[ny][nx]);
        }
      }
    }
    return neighbors;
  }

  addNutrient(x, y, amount) {
    const key = `${x},${y}`;
    this.nutrients.set(key, (this.nutrients.get(key) || 0) + amount);
  }

  getNutrient(x, y) {
    return this.nutrients.get(`${x},${y}`) || 0;
  }

  consumeNutrient(x, y, amount) {
    const key = `${x},${y}`;
    const current = this.nutrients.get(key) || 0;
    const remaining = Math.max(0, current - amount);
    if (remaining === 0) {
      this.nutrients.delete(key);
    } else {
      this.nutrients.set(key, remaining);
    }
  }

  addNutrientPatch(intensity = 10) {
    for (let i = 0; i < intensity; i++) {
      const x = Math.floor(Math.random() * this.config.gridWidth);
      const y = Math.floor(Math.random() * this.config.gridHeight);
      const amount = Math.random() * 0.8 + 0.2;
      this.addNutrient(x, y, amount);
      
      // Spread nutrients to nearby cells
      const neighbors = this.getNeighbors(x, y, 2);
      neighbors.forEach(neighbor => {
        if (Math.random() < 0.6) {
          this.addNutrient(neighbor.x, neighbor.y, amount * 0.5);
        }
      });
    }
  }

  triggerRandomEvent() {
    const events = [
      this.nutrientBloom.bind(this),
      this.environmentalStress.bind(this),
      this.seedNewSpecies.bind(this),
      this.createDeadZone.bind(this),
      this.mutationBurst.bind(this)
    ];
    
    const event = events[Math.floor(Math.random() * events.length)];
    event();
  }

  nutrientBloom() {
    this.addNutrientPatch(50);
    this.logEvent("Nutrient bloom spreads across the ecosystem!", "event-opportunity");
    
    // Boost all cells slightly
    for (let y = 0; y < this.config.gridHeight; y++) {
      for (let x = 0; x < this.config.gridWidth; x++) {
        const cell = this.grid[y][x];
        if (cell.role) {
          cell.energy += Math.random() * 0.3;
        }
      }
    }
  }

  environmentalStress() {
    this.logEvent("Environmental stress wave hits the ecosystem!", "event-crisis");
    
    // Random stress affects all cells
    for (let y = 0; y < this.config.gridHeight; y++) {
      for (let x = 0; x < this.config.gridWidth; x++) {
        const cell = this.grid[y][x];
        if (cell.role && Math.random() < 0.4) {
          cell.energy -= Math.random() * 0.4;
          if (cell.energy <= 0) {
            cell.die(this, true);
          }
        }
      }
    }
  }

  seedNewSpecies() {
    const roles = Object.values(roleTypes);
    const seedCount = Math.floor(Math.random() * 8) + 3;
    let placed = 0;
    
    for (let attempts = 0; attempts < 50 && placed < seedCount; attempts++) {
      const x = Math.floor(Math.random() * this.config.gridWidth);
      const y = Math.floor(Math.random() * this.config.gridHeight);
      const cell = this.grid[y][x];
      
      if (!cell.role && !cell.dying && !cell.dead) {
        const role = roles[Math.floor(Math.random() * roles.length)];
        cell.setRole(role, 0.9);
        placed++;
      }
    }
    
    this.logEvent(`New species colonization: ${placed} pioneers arrive!`, "event-opportunity");
  }

  createDeadZone() {
    const centerX = Math.floor(Math.random() * this.config.gridWidth);
    const centerY = Math.floor(Math.random() * this.config.gridHeight);
    const radius = Math.floor(Math.random() * 8) + 3;
    
    let affected = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx*dx + dy*dy <= radius*radius) {
          const x = centerX + dx;
          const y = centerY + dy;
          if (x >= 0 && x < this.config.gridWidth && y >= 0 && y < this.config.gridHeight) {
            const cell = this.grid[y][x];
            if (cell.role) {
              cell.die(this, true);
              affected++;
            }
          }
        }
      }
    }
    
    this.logEvent(`Toxic dead zone appears, killing ${affected} cells!`, "event-crisis");
  }

  mutationBurst() {
    let mutations = 0;
    const originalRate = this.config.mutationRate;
    this.config.mutationRate = Math.min(0.8, this.config.mutationRate * 10);
    
    // Force some mutations
    for (let y = 0; y < this.config.gridHeight; y++) {
      for (let x = 0; x < this.config.gridWidth; x++) {
        const cell = this.grid[y][x];
        if (cell.role && Math.random() < 0.15) {
          const newRole = cell.mutateRole();
          cell.setRole(newRole, cell.energy);
          mutations++;
        }
      }
    }
    
    this.config.mutationRate = originalRate;
    this.logEvent(`Mutation burst causes ${mutations} species changes!`, "event-balance");
  }

  logEvent(message, cssClass = "event-log") {
    this.eventLog.unshift({ message, cssClass, time: Date.now() });
    if (this.eventLog.length > 10) {
      this.eventLog.pop();
    }
    
    const logElement = document.getElementById('eventLog');
    if (logElement) {
      logElement.innerHTML = this.eventLog
        .map(event => `<div class="${event.cssClass}">${event.message}</div>`)
        .join('');
    }
  }

  update() {
    if (this.isPaused) return;

    // Update all cells and remove inactive ones
    for (let y = 0; y < this.config.gridHeight; y++) {
      for (let x = 0; x < this.config.gridWidth; x++) {
        const cell = this.grid[y][x];
        cell.update(this, this.config);
      }
    }

    // Trigger random events periodically
    if (this.frameCount - this.lastEventTime > 600 + Math.random() * 1200) {
      if (Math.random() < 0.3) {
        this.triggerRandomEvent();
      }
      this.lastEventTime = this.frameCount;
    }

    // Regular nutrient addition
    if (this.frameCount % 200 === 0) {
      this.addNutrientPatch(Math.floor(Math.random() * 15) + 5);
    }

    // Population control - prevent total extinction
    const livingCells = this.getLivingCells();
    if (livingCells.length < 5) {
      this.logEvent("Emergency reseeding - ecosystem near collapse!", "event-opportunity");
      this.seedEcosystem();
    }

    this.frameCount++;
  }

  getLivingCells() {
    const living = [];
    for (let y = 0; y < this.config.gridHeight; y++) {
      for (let x = 0; x < this.config.gridWidth; x++) {
        const cell = this.grid[y][x];
        if (cell.isAlive()) {
          living.push(cell);
        }
      }
    }
    return living;
  }

  render() {
    this.ctx.fillStyle = '#050a05';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    const size = this.config.cellSize;
    
    // Render nutrients first (subtle glow)
    this.nutrients.forEach((amount, key) => {
      const [x, y] = key.split(',').map(Number);
      const alpha = Math.min(0.3, amount);
      this.ctx.fillStyle = `rgba(100, 150, 100, ${alpha})`;
      this.ctx.fillRect(x * size, y * size, size, size);
    });
    
    // Render cells
    for (let y = 0; y < this.config.gridHeight; y++) {
      for (let x = 0; x < this.config.gridWidth; x++) {
        const cell = this.grid[y][x];
        if (!cell.role && !cell.dying && !cell.dead) continue;
        
        const px = x * size;
        const py = y * size;
        let r, g, b;
        
        if (cell.dead) {
          r = g = b = 80;
        } else if (cell.role) {
          [r, g, b] = cell.role.color;
        } else {
          r = g = b = 40;
        }
        
        let alpha = 1;
        if (cell.role) {
          const ageAlpha = 1 - (cell.age / cell.maxAge) * 0.6;
          alpha = Math.max(0.2, Math.min(1, cell.energy * ageAlpha));
        } else if (cell.dead) {
          alpha = 0.2;
        }
        
        if (cell.dying) alpha *= cell.fade;
        
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.arc(px + size/2, py + size/2, size/2 - 0.5, 0, 2 * Math.PI);
        this.ctx.closePath();
        this.ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        this.ctx.fill();
        this.ctx.restore();
      }
    }
    
    this.updateStats();
  }

  updateStats() {
    const now = performance.now();
    if (now - this.lastFpsTime > 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsTime));
      this.frameCount = 0;
      this.lastFpsTime = now;
    }

    const roleCounts = {};
    let totalPop = 0;
    const livingCells = this.getLivingCells();
    
    livingCells.forEach(cell => {
      roleCounts[cell.role.name] = (roleCounts[cell.role.name] || 0) + 1;
      totalPop++;
    });

    const diversity = Object.keys(roleCounts).length;
    
    // Calculate balance (how evenly distributed the populations are)
    let balance = 0;
    if (diversity > 1) {
      const counts = Object.values(roleCounts);
      const maxCount = Math.max(...counts);
      const minCount = Math.min(...counts);
      balance = Math.round((minCount / maxCount) * 100);
    }

    document.getElementById('population').textContent = `Population: ${totalPop}`;
    document.getElementById('diversity').textContent = `Diversity: ${diversity}/5`;
    document.getElementById('balance').textContent = `Balance: ${balance}%`;
    document.getElementById('fps').textContent = `FPS: ${this.fps}`;
    
    Object.keys(roleTypes).forEach(role => {
      const element = document.getElementById(role + 'Count');
      if (element) {
        element.textContent = `${roleTypes[role].name}: ${roleCounts[role] || 0}`;
      }
    });
  }

  animate() {
    this.update();
    this.render();
    requestAnimationFrame(() => this.animate());
  }

  reset() {
    this.nutrients.clear();
    this.frameCount = 0;
    this.eventLog = [];
    this.lastEventTime = 0;
    
    this.grid = new Array(this.config.gridHeight);
    this.initializeGrid();
    
    this.canvas.width = this.config.gridWidth * this.config.cellSize;
    this.canvas.height = this.config.gridHeight * this.config.cellSize;
    
    this.seedEcosystem();
    this.logEvent("Ecosystem reset - new world begins!", "event-balance");
  }

  pause() {
    this.isPaused = !this.isPaused;
    document.getElementById('pause').textContent = this.isPaused ? 'Resume' : 'Pause';
  }
}