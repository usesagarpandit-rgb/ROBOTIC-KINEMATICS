/**
 * TelemetryManager updates all dashboard panels and formats equations
 */
export class TelemetryManager {
  constructor() {
    // Cache DOM element references to optimize rendering
    this.elements = {};
  }

  /**
   * Initializes references to UI elements.
   */
  initElements() {
    const ids = [
      'telemetry-t1', 'telemetry-t2', 'telemetry-t3',
      'telemetry-w1', 'telemetry-w2', 'telemetry-w3',
      'telemetry-x', 'telemetry-y', 'telemetry-radius',
      'telemetry-max-reach', 'telemetry-reach-ratio',
      'system-status', 'system-status-indicator',
      'formula-x', 'formula-y',
      'obstacle-status-panel', 'obstacle-distance', 'obstacle-status-text'
    ];

    ids.forEach(id => {
      this.elements[id] = document.getElementById(id);
    });
  }

  /**
   * Updates all metrics and active math variables on the dashboard.
   *
   * @param {RobotArm} robotArm - The active robot arm instance
   * @param {ObstacleManager} obstacleManager - The active obstacle manager instance
   */
  update(robotArm, obstacleManager) {
    if (Object.keys(this.elements).length === 0) {
      this.initElements();
    }

    const tel = robotArm.getTelemetry();
    const ee = tel.coordinates.endEffector;

    // Check collision status
    const collision = obstacleManager.checkCollision(ee);

    // Update coordinates and radii
    if (this.elements['telemetry-x']) this.elements['telemetry-x'].textContent = ee.x.toFixed(2);
    if (this.elements['telemetry-y']) this.elements['telemetry-y'].textContent = ee.y.toFixed(2);
    if (this.elements['telemetry-radius']) this.elements['telemetry-radius'].textContent = tel.currentReach.toFixed(2);
    if (this.elements['telemetry-max-reach']) this.elements['telemetry-max-reach'].textContent = tel.maxReach + ' px';
    if (this.elements['telemetry-reach-ratio']) {
      this.elements['telemetry-reach-ratio'].textContent = tel.reachRatio.toFixed(1) + '%';
    }

    // Update individual joint values
    if (this.elements['telemetry-t1']) this.elements['telemetry-t1'].textContent = tel.angles[0].toFixed(1) + '°';
    if (this.elements['telemetry-t2']) this.elements['telemetry-t2'].textContent = tel.angles[1].toFixed(1) + '°';
    if (this.elements['telemetry-t3']) this.elements['telemetry-t3'].textContent = tel.angles[2].toFixed(1) + '°';

    // Update joint velocities
    if (this.elements['telemetry-w1']) this.elements['telemetry-w1'].textContent = Math.round(tel.velocities[0]) + '°/s';
    if (this.elements['telemetry-w2']) this.elements['telemetry-w2'].textContent = Math.round(tel.velocities[1]) + '°/s';
    if (this.elements['telemetry-w3']) this.elements['telemetry-w3'].textContent = Math.round(tel.velocities[2]) + '°/s';

    // System Safety Operational Status Badge
    const statusText = this.elements['system-status'];
    const statusLight = this.elements['system-status-indicator'];

    if (collision.isColliding) {
      if (statusText) {
        statusText.textContent = 'COLLISION DETECTED';
        statusText.className = 'status-badge status-badge-danger';
      }
      if (statusLight) {
        statusLight.className = 'status-indicator status-indicator-danger';
      }
    } else {
      if (statusText) {
        statusText.textContent = 'OPERATIONAL';
        statusText.className = 'status-badge status-badge-success';
      }
      if (statusLight) {
        statusLight.className = 'status-indicator status-indicator-success';
      }
    }

    // Obstacle status details
    const obsPanel = this.elements['obstacle-status-panel'];
    const obsDist = this.elements['obstacle-distance'];
    const obsStatusText = this.elements['obstacle-status-text'];

    if (obstacleManager.isActive) {
      if (obsPanel) obsPanel.style.display = 'block';
      if (obsDist) obsDist.textContent = collision.distance.toFixed(1) + ' px';
      
      if (obsStatusText) {
        if (collision.isColliding) {
          obsStatusText.textContent = 'INTERSECTING';
          obsStatusText.className = 'status-badge-danger-text';
        } else {
          obsStatusText.textContent = 'SAFE';
          obsStatusText.className = 'status-badge-success-text';
        }
      }
    } else {
      if (obsPanel) obsPanel.style.display = 'none';
    }

    // Dynamic LaTeX-style interactive derivation update
    this.updateMathEquations(robotArm);
  }

  /**
   * Generates mathematical formula rendering with live inputs.
   */
  updateMathEquations(robotArm) {
    const L1 = robotArm.L1;
    const L2 = robotArm.L2;
    const L3 = robotArm.L3;
    const t1 = robotArm.theta1.toFixed(1);
    const t2 = robotArm.theta2.toFixed(1);
    const t3 = robotArm.theta3.toFixed(1);

    const fX = this.elements['formula-x'];
    const fY = this.elements['formula-y'];

    if (fX) {
      fX.innerHTML = `
        <span class="math-term">${L1}</span>·cos(<span class="math-var">θ₁</span>) + 
        <span class="math-term">${L2}</span>·cos(<span class="math-var">θ₁+θ₂</span>) + 
        <span class="math-term">${L3}</span>·cos(<span class="math-var">θ₁+θ₂+θ₃</span>)
        <br>
        <span class="math-equals">=</span>
        <span class="math-term">${L1}</span>·cos(<span class="math-val">${t1}°</span>) + 
        <span class="math-term">${L2}</span>·cos(<span class="math-val">${t1}° + ${t2}°</span>) + 
        <span class="math-term">${L3}</span>·cos(<span class="math-val">${t1}° + ${t2}° + ${t3}°</span>)
      `;
    }

    if (fY) {
      fY.innerHTML = `
        <span class="math-term">${L1}</span>·sin(<span class="math-var">θ₁</span>) + 
        <span class="math-term">${L2}</span>·sin(<span class="math-var">θ₁+θ₂</span>) + 
        <span class="math-term">${L3}</span>·sin(<span class="math-var">θ₁+θ₂+θ₃</span>)
        <br>
        <span class="math-equals">=</span>
        <span class="math-term">${L1}</span>·sin(<span class="math-val">${t1}°</span>) + 
        <span class="math-term">${L2}</span>·sin(<span class="math-val">${t1}° + ${t2}°</span>) + 
        <span class="math-term">${L3}</span>·sin(<span class="math-val">${t1}° + ${t2}° + ${t3}°</span>)
      `;
    }
  }
}
