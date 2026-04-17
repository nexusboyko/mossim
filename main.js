// Make roleTypes globally accessible
window.roleTypes = roleTypes;

// Initialize the ecosystem
const ecosystem = new EcosystemGrid("mossCanvas");

// Event listeners for controls
document.getElementById("gridResolution").addEventListener("input", e => {
  const resolution = parseInt(e.target.value);
  const aspectRatio = 3/2;
  
  ecosystem.config.gridWidth = resolution;
  ecosystem.config.gridHeight = Math.floor(resolution / aspectRatio);
  
  ecosystem.reset();
});

document.getElementById("cellSize").addEventListener("input", e => {
  const newSize = parseInt(e.target.value);
  ecosystem.config.cellSize = newSize;
  
  ecosystem.canvas.width = ecosystem.config.gridWidth * newSize;
  ecosystem.canvas.height = ecosystem.config.gridHeight * newSize;
  
  const maxWidth = window.innerWidth - 40;
  const maxHeight = window.innerHeight - 40;
  
  if (ecosystem.canvas.width > maxWidth || ecosystem.canvas.height > maxHeight) {
    const scaleX = maxWidth / ecosystem.canvas.width;
    const scaleY = maxHeight / ecosystem.canvas.height;
    const scale = Math.min(scaleX, scaleY);
    
    ecosystem.canvas.style.transform = `scale(${scale})`;
    ecosystem.canvas.style.transformOrigin = 'top left';
  } else {
    ecosystem.canvas.style.transform = '';
    ecosystem.canvas.style.transformOrigin = '';
  }
});

document.getElementById("speed").addEventListener("input", e => {
  ecosystem.config.speed = parseFloat(e.target.value);
});

document.getElementById("growthRate").addEventListener("input", e => {
  ecosystem.config.growthRate = parseFloat(e.target.value);
});

document.getElementById("mutationRate").addEventListener("input", e => {
  ecosystem.config.mutationRate = parseFloat(e.target.value);
});

document.getElementById("competition").addEventListener("input", e => {
  ecosystem.config.competition = parseFloat(e.target.value);
});

document.getElementById("reset").addEventListener("click", () => {
  ecosystem.reset();
});

document.getElementById("pause").addEventListener("click", () => {
  ecosystem.pause();
});

document.getElementById("triggerEvent").addEventListener("click", () => {
  ecosystem.triggerRandomEvent();
});

// Initialize with a welcome message
ecosystem.logEvent("Enhanced moss ecosystem simulation started!", "event-balance");