class Particle {
  constructor(x, y, role, size, color, growthPotential, opacity) {
    this.x = x;
    this.y = y;
    this.role = role; // "aggressive", "defensive", "symbiotic"
    this.size = size;
    this.color = color; // "r,g,b"
    this.growthPotential = growthPotential;
    this.opacity = opacity;
    this.age = 0;
  }
}

class MossSimulation {
  constructor(canvasId, config = {}) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    
    // Use config canvas size or full window
    this.canvas.width = config.canvasWidth || window.innerWidth;
    this.canvas.height = config.canvasHeight || window.innerHeight;

    this.config = Object.assign({
      particleCount: 100,
      maxParticleSize: 5,
      growthProbability: 0.4,
      clumpProbability: 0.6,
      alphaFade: 0.005,
      jitter: 1.5,
      spawnRate: 2,
    }, config);

    this.particles = [];
    this.roles = ["aggressive","defensive","symbiotic"];
    this.initParticles();
    this.animate();
  }

  initParticles() {
    for (let i = 0; i < this.config.particleCount; i++) {
      this.particles.push(this.createParticle());
    }
  }

  createParticle(x, y) {
    const role = this.roles[Math.floor(Math.random()*this.roles.length)];
    const size = Math.random() * this.config.maxParticleSize;
    const color = this.getRoleColor(role);
    const growthPotential = Math.random();
    const opacity = Math.random() * 0.8 + 0.2;
    return new Particle(x ?? Math.random()*this.canvas.width, y ?? Math.random()*this.canvas.height, role, size, color, growthPotential, opacity);
  }

  getRoleColor(role) {
    switch(role){
      case "aggressive": return "34,55,20";
      case "defensive": return "100,160,60";
      case "symbiotic": return "80,120,80";
    }
  }

  updateParticles() {
    const newParticles = [];
    for (const p of this.particles) {
      // Jitter movement
      p.x += (Math.random()-0.5)*this.config.jitter;
      p.y += (Math.random()-0.5)*this.config.jitter;

      // Role interactions
      this.roleInteraction(p);

      // Growth
      if(Math.random() < this.config.growthProbability * p.growthPotential){
        for(let i=0;i<this.config.spawnRate;i++){
          const angle = Math.random()*2*Math.PI;
          const distance = Math.random()*p.size*2;
          const nx = p.x + Math.cos(angle)*distance;
          const ny = p.y + Math.sin(angle)*distance;
          if(Math.random() < this.config.clumpProbability){
            newParticles.push(this.createParticle(nx, ny));
          }
        }
      }

      // Fade & age
      p.opacity -= this.config.alphaFade;
      if(p.opacity>0) newParticles.push(p);
    }
    this.particles = newParticles;
  }

  roleInteraction(p) {
    for (const n of this.particles) {
      if(n === p) continue;
      const dx = n.x - p.x;
      const dy = n.y - p.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if(dist < (p.size + n.size)){
        switch(p.role){
          case "aggressive": n.color = p.color; break;
          case "defensive": p.opacity = Math.min(1, p.opacity+0.02); break;
          case "symbiotic": n.color = this.mixColors(p.color,n.color); break;
        }
      }
    }
  }

  mixColors(c1,c2){
    const rgb1 = c1.split(",").map(Number);
    const rgb2 = c2.split(",").map(Number);
    const r = Math.floor((rgb1[0]+rgb2[0])/2);
    const g = Math.floor((rgb1[1]+rgb2[1])/2);
    const b = Math.floor((rgb1[2]+rgb2[2])/2);
    return `${r},${g},${b}`;
  }

  drawParticles() {
    this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    for(const p of this.particles){
      this.ctx.beginPath();
      this.ctx.arc(p.x,p.y,p.size,0,2*Math.PI);
      this.ctx.fillStyle = `rgba(${p.color},${p.opacity})`;
      this.ctx.fill();
    }
  }

  animate() {
    this.updateParticles();
    this.drawParticles();
    requestAnimationFrame(this.animate.bind(this));
  }
}

// Export globally
window.MossSimulation = MossSimulation;
