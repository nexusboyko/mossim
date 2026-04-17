class MossCell {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.role = null;
    this.energy = 0;
    this.age = 0;
    this.maxAge = 1000 + Math.random() * 500;
    this.reproductionCooldown = 0;
    this.dying = false;
    this.dead = false;
    this.fade = 1;
    this.deadTimer = 0;
    this.isActive = false;
  }

  setRole(role, energy = 0.8) {
    this.role = role;
    this.energy = Math.min(1, energy);
    this.age = 0;
    this.reproductionCooldown = role.reproductionDelay || 0;
    this.dying = false;
    this.dead = false;
    this.fade = 1;
    this.deadTimer = 0;
    this.isActive = true;
  }

  update(grid, config) {
    if (!this.role && !this.dying && !this.dead) {
      this.isActive = false;
      return false;
    }
    
    if (this.dying) {
      this.fade -= 0.12;
      if (this.fade <= 0) {
        this.dying = false;
        this.dead = true;
        this.role = null; // Clear role when fully dead
        this.deadTimer = 25;
        this.isActive = false;
      }
      return this.isActive;
    }
    
    if (this.dead) {
      this.deadTimer--;
      if (this.deadTimer <= 0) {
        this.dead = false;
        this.isActive = false;
        return false;
      }
      
      // Allow decomposers and aggressive to reclaim dead cells
      const neighbors = grid.getNeighbors(this.x, this.y);
      for (const neighbor of neighbors) {
        if (neighbor.role && (neighbor.role.name === "decomposer" || neighbor.role.name === "aggressive") 
            && neighbor.canReproduce() && Math.random() < 0.3) {
          neighbor.reproduce(this, config);
          this.dead = false;
          this.isActive = true;
          return true;
        }
      }
      
      return this.isActive;
    }
    
    // Regular cell update
    this.age++;
    this.reproductionCooldown = Math.max(0, this.reproductionCooldown - 1);
    this.energy -= this.role.energyDecay * config.speed;
    
    // Population density effects
    const neighbors = grid.getNeighbors(this.x, this.y);
    const sameType = neighbors.filter(n => n.role && n.role.name === this.role.name);
    const crowdingPenalty = Math.max(0, sameType.length - 3) * 0.01;
    this.energy -= crowdingPenalty * config.speed;
    
    // Isolation bonus for sparse populations
    if (sameType.length <= 2) {
      this.energy += 0.015 * config.speed;
    }
    
    // Random environmental stress
    if (Math.random() < 0.001 * config.speed) {
      this.energy -= Math.random() * 0.2;
    }
    
    // Age-based decline
    if (this.age > this.maxAge * 0.7) {
      const ageFactor = (this.age - this.maxAge * 0.7) / (this.maxAge * 0.3);
      this.energy -= ageFactor * 0.005 * config.speed;
      
      if (Math.random() < ageFactor * 0.02) {
        this.die(grid, true);
        return this.isActive;
      }
    }
    
    // Role-specific behavior
    if (this.role) {
      this.role.update(this, grid, config);
    }
    
    // Death conditions
    if (this.energy <= 0 || this.age > this.maxAge) {
      this.die(grid, true);
      return this.isActive;
    }
    
    return this.isActive;
  }

  die(grid, fadeOut = false) {
    if (Math.random() < 0.4) {
      grid.addNutrient(this.x, this.y, this.energy * 0.6);
    }
    
    if (fadeOut) {
      this.dying = true;
      this.fade = 1;
    } else {
      this.role = null;
      this.energy = 0;
      this.dead = false;
      this.dying = false;
      this.isActive = false;
    }
  }

  canReproduce() {
    return this.role && this.energy > 0.3 && this.reproductionCooldown <= 0 && 
           this.age > 8 && this.age < this.maxAge * 0.8 && !this.dying && !this.dead;
  }

  reproduce(targetCell, config) {
    if (!this.canReproduce() || targetCell.role || targetCell.dying) return false;

    let newRole = this.role;
    
    if (Math.random() < config.mutationRate) {
      newRole = this.mutateRole();
    }

    targetCell.setRole(newRole, this.energy * 0.7);
    this.energy *= 0.85;
    this.reproductionCooldown = this.role.reproductionDelay || 20;
    
    return true;
  }

  mutateRole() {
    const roles = Object.values(roleTypes);
    return roles[Math.floor(Math.random() * roles.length)];
  }
  
  isAlive() {
    return this.role && !this.dying && !this.dead;
  }
}