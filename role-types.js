const roleTypes = {
  aggressive: {
    name: "aggressive",
    color: [255, 107, 107],
    energyDecay: 0.0006,
    reproductionDelay: 12,
    spreadRate: 0.7,
    baseEnergyGain: 0.008,
    update: function(cell, grid, config) {
      const neighbors = grid.getNeighbors(cell.x, cell.y);
      cell.energy += this.baseEnergyGain * config.speed;
      
      // Aggressive behavior - attack weaker neighbors
      for (const neighbor of neighbors) {
        if (neighbor.role && neighbor.role !== this && neighbor.energy < cell.energy * 0.8) {
          const damage = neighbor.role.name === "defensive" ? 0.1 : 0.15;
          neighbor.energy -= damage * config.competition;
          cell.energy += damage * 0.5;
          
          if (neighbor.energy <= 0.1) {
            neighbor.die(grid, true);
            cell.energy += 0.1;
          }
        }
      }
      
      // Spread to empty spaces
      if (cell.canReproduce()) {
        const emptySpots = neighbors.filter(n => !n.role && !n.dying && !n.dead);
        if (emptySpots.length > 0 && Math.random() < this.spreadRate * config.growthRate) {
          cell.reproduce(emptySpots[Math.floor(Math.random() * emptySpots.length)], config);
        }
      }
    }
  },
  
  defensive: {
    name: "defensive",
    color: [0, 100, 255],
    energyDecay: 0.0003,
    reproductionDelay: 18,
    spreadRate: 0.4,
    baseEnergyGain: 0.007,
    update: function(cell, grid, config) {
      cell.energy += this.baseEnergyGain * config.speed;
      const neighbors = grid.getNeighbors(cell.x, cell.y);
      
      // Defensive clustering bonus
      const defensiveNeighbors = neighbors.filter(n => n.role && n.role.name === "defensive");
      if (defensiveNeighbors.length > 0) {
        cell.energy += 0.01 * defensiveNeighbors.length * config.speed;
        defensiveNeighbors.forEach(n => n.energy += 0.005 * config.speed);
      }
      
      // Resistance to attacks
      const threats = neighbors.filter(n => n.role && n.role.name === "aggressive");
      if (threats.length > 0) {
        cell.energy += 0.015 * threats.length * config.speed;
        
        // Counter-attack weak aggressive cells
        threats.forEach(threat => {
          if (threat.energy < 0.3 && Math.random() < 0.15) {
            threat.energy -= 0.08;
            cell.energy += 0.05;
          }
        });
      }
      
      // Slow but steady reproduction
      if (cell.canReproduce()) {
        const emptySpots = neighbors.filter(n => !n.role && !n.dying && !n.dead);
        if (emptySpots.length > 0 && Math.random() < this.spreadRate * config.growthRate) {
          cell.reproduce(emptySpots[Math.floor(Math.random() * emptySpots.length)], config);
        }
      }
    }
  },
  
  symbiotic: {
    name: "symbiotic",
    color: [138, 43, 226],
    energyDecay: 0.0004,
    reproductionDelay: 15,
    spreadRate: 0.6,
    baseEnergyGain: 0.006,
    update: function(cell, grid, config) {
      cell.energy += this.baseEnergyGain * config.speed;
      const neighbors = grid.getNeighbors(cell.x, cell.y);
      
      const roleTypes = new Set();
      neighbors.forEach(neighbor => {
        if (neighbor.role) {
          roleTypes.add(neighbor.role.name);
          if (neighbor.role !== this) {
            // Boost other types
            neighbor.energy += 0.012 * config.speed;
            cell.energy += 0.008 * config.speed;
          }
        }
      });
      
      // Diversity bonus
      const diversityBonus = roleTypes.size * 0.01 * config.speed;
      cell.energy += diversityBonus;
      
      // Help weak neighbors survive
      neighbors.forEach(neighbor => {
        if (neighbor.role && neighbor.energy < 0.2 && neighbor.role.name !== "aggressive") {
          neighbor.energy += 0.05;
          cell.energy -= 0.02;
        }
      });
      
      if (cell.canReproduce()) {
        const emptySpots = neighbors.filter(n => !n.role && !n.dying && !n.dead);
        const spreadBonus = roleTypes.size > 2 ? 0.4 : 0;
        if (emptySpots.length > 0 && Math.random() < (this.spreadRate + spreadBonus) * config.growthRate) {
          cell.reproduce(emptySpots[Math.floor(Math.random() * emptySpots.length)], config);
        }
      }
    }
  },
  
  decomposer: {
    name: "decomposer",
    color: [50, 205, 50],
    energyDecay: 0.0005,
    reproductionDelay: 10,
    spreadRate: 0.8,
    baseEnergyGain: 0.005,
    update: function(cell, grid, config) {
      cell.energy += this.baseEnergyGain * config.speed;
      const neighbors = grid.getNeighbors(cell.x, cell.y);
      
      // Consume nutrients
      const nutrient = grid.getNutrient(cell.x, cell.y);
      if (nutrient > 0) {
        const consumed = Math.min(nutrient, 0.3);
        cell.energy += consumed * 4;
        grid.consumeNutrient(cell.x, cell.y, consumed);
      }
      
      // Process dead and dying cells
      let processedDead = false;
      neighbors.forEach(neighbor => {
        if (neighbor.dying || neighbor.dead) {
          processedDead = true;
          cell.energy += 0.15 * config.speed;
          grid.addNutrient(neighbor.x, neighbor.y, 0.2);
          
          if (neighbor.dead && Math.random() < 0.4) {
            if (cell.canReproduce()) {
              cell.reproduce(neighbor, config);
            }
          }
        }
      });
      
      // Prevent large decomposer clusters
      const decompNeighbors = neighbors.filter(n => n.role && n.role.name === "decomposer");
      if (decompNeighbors.length > 3 && Math.random() < 0.2) {
        cell.setRole(window.roleTypes.defensive, cell.energy);
        return;
      }
      
      if (cell.canReproduce()) {
        const emptySpots = neighbors.filter(n => !n.role && !n.dying && !n.dead);
        const activityBonus = processedDead ? 0.5 : 0;
        if (emptySpots.length > 0 && Math.random() < (this.spreadRate + activityBonus) * config.growthRate) {
          cell.reproduce(emptySpots[Math.floor(Math.random() * emptySpots.length)], config);
        }
      }
    }
  },
  
  pioneer: {
    name: "pioneer",
    color: [255, 215, 0],
    energyDecay: 0.0008,
    reproductionDelay: 8,
    spreadRate: 0.9,
    baseEnergyGain: 0.012,
    update: function(cell, grid, config) {
      cell.energy += this.baseEnergyGain * config.speed;
      const neighbors = grid.getNeighbors(cell.x, cell.y);
      
      const emptyNeighbors = neighbors.filter(n => !n.role && !n.dying && !n.dead);
      const occupiedNeighbors = neighbors.filter(n => n.role);
      
      // Bonus for exploring empty areas
      if (emptyNeighbors.length > 4) {
        cell.energy += 0.02 * config.speed;
      }
      
      // Penalty for crowded areas
      if (occupiedNeighbors.length > 5) {
        cell.energy -= 0.01 * config.speed;
      }
      
      // Transition to defensive after maturation
      if (cell.age > cell.maxAge * 0.4 && Math.random() < 0.05) {
        cell.setRole(window.roleTypes.defensive, cell.energy);
        return;
      }
      
      // Fast reproduction in empty areas
      if (cell.canReproduce() && emptyNeighbors.length > 0) {
        const reproductions = Math.min(2, emptyNeighbors.length);
        for (let i = 0; i < reproductions; i++) {
          if (Math.random() < this.spreadRate * config.growthRate) {
            cell.reproduce(emptyNeighbors[i], config);
          }
        }
      }
    }
  }
};