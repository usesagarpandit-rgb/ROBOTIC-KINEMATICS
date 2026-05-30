import { RobotArm } from './robotArm.js';
import { TraceManager } from './traceManager.js';
import { ObstacleManager } from './obstacleManager.js';
import { TelemetryManager } from './telemetryManager.js';

class App {
  constructor() {
    // 1. Core Model Instantiations
    this.robotArm = new RobotArm(150, 120, 100);
    this.traceManager = new TraceManager(2000);
    this.obstacleManager = new ObstacleManager(40);
    this.telemetryManager = new TelemetryManager();

    // 2. Camera Viewport Navigation State
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = -30; // Shift down slightly by default to place base near lower-middle

    // Interaction states
    this.isPanning = false;
    this.panStartX = 0;
    this.panStartY = 0;
    this.mouseMoved = false;

    // View toggles
    this.showGrid = true;
    this.showWorkspace = true;
    this.showTrace = true;

    // Demo / Sweep states
    this.isDemoMode = false;
    this.demoTime = 0;

    // Diagnostic FPS properties
    this.lastFrameTime = performance.now();
    this.fps = 60;
    this.frameCount = 0;
    this.fpsIntervalTime = performance.now();

    // Theme state
    this.isDarkMode = false;

    // 3. Bootstrapping DOM elements and listeners
    this.initCanvas();
    this.initUI();
    this.loadSavedConfigsList();

    // Start Simulation Loop
    this.tick();
  }

  /**
   * Sets up canvas size, device scale ratio, and event triggers.
   */
  initCanvas() {
    this.canvas = document.getElementById('kinematics-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.container = document.getElementById('canvas-container');

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    // Mouse Listeners for Camera Panning
    this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
    this.canvas.addEventListener('mouseleave', () => { this.isPanning = false; });

    // Mouse Wheel Listener for Zoom Centered on Pointer
    this.canvas.addEventListener('wheel', (e) => this.handleWheel(e), { passive: false });
  }

  /**
   * Resizes drawing buffer to match layout boundaries and keeps correct pixel ratios.
   */
  resizeCanvas() {
    const rect = this.container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.imageSmoothingEnabled = true;
    
    // Auto center fitting if zoom is default on load
    if (this.zoom === 1.0 && this.panX === 0 && this.panY === -30) {
      this.panX = 0;
      this.panY = -rect.height * 0.1; // Offset base down a bit
    }
  }

  /**
   * Transforms coordinate systems: World Space (Cartesian, +Y Up) to Screen Canvas Space (+Y Down).
   */
  worldToScreen(wx, wy) {
    const dpr = window.devicePixelRatio || 1;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    return {
      x: centerX + this.panX * dpr + wx * this.zoom * dpr,
      y: centerY - this.panY * dpr - wy * this.zoom * dpr
    };
  }

  /**
   * Transforms Screen coordinates back to World Space coordinates.
   */
  screenToWorld(sx, sy) {
    const dpr = window.devicePixelRatio || 1;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    return {
      x: (sx - centerX - this.panX * dpr) / (this.zoom * dpr),
      y: (centerY - sy - this.panY * dpr) / (this.zoom * dpr)
    };
  }

  /* -------------------------------------------------------------
   * Mouse Event Interactions
   * ------------------------------------------------------------- */

  handleMouseDown(e) {
    if (e.button === 0) { // Left click
      this.isPanning = true;
      this.panStartX = e.clientX;
      this.panStartY = e.clientY;
      this.mouseMoved = false;
    }
  }

  handleMouseMove(e) {
    if (this.isPanning) {
      const dx = e.clientX - this.panStartX;
      const dy = e.clientY - this.panStartY;

      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        this.mouseMoved = true;
      }

      // Convert dragging displacement to offsets
      const dpr = window.devicePixelRatio || 1;
      this.panX += dx / dpr;
      this.panY -= dy / dpr; // Flipped Y for panning in Up direction

      this.panStartX = e.clientX;
      this.panStartY = e.clientY;
    }
  }

  handleMouseUp(e) {
    this.isPanning = false;

    // Click without dragging: places an obstacle zone
    if (!this.mouseMoved && e.button === 0) {
      const rect = this.canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Scale to backing coordinates
      const dpr = window.devicePixelRatio || 1;
      const worldPos = this.screenToWorld(clickX * dpr, clickY * dpr);
      
      this.obstacleManager.place(worldPos.x, worldPos.y);
      this.updateObstaclePanelDisplay();
    }
  }

  handleWheel(e) {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    // Mouse coords relative to backing pixels
    const sx = (e.clientX - rect.left) * dpr;
    const sy = (e.clientY - rect.top) * dpr;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const nextZoom = Math.min(Math.max(this.zoom * zoomFactor, 0.25), 5.0);

    // Zoom centered on mouse position
    this.panX = sx - this.canvas.width / 2 - (sx - this.canvas.width / 2 - this.panX * dpr) * (nextZoom / this.zoom) / dpr;
    this.panY = this.canvas.height / 2 - sy - (this.canvas.height / 2 - sy - this.panY * dpr) * (nextZoom / this.zoom) / dpr;
    
    this.zoom = nextZoom;

    // Update HUD Zoom factor
    const hudZoomEl = document.getElementById('hud-zoom');
    if (hudZoomEl) hudZoomEl.textContent = this.zoom.toFixed(2) + 'x';
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    const rect = this.container.getBoundingClientRect();
    this.panY = -rect.height * 0.1;
    
    const hudZoomEl = document.getElementById('hud-zoom');
    if (hudZoomEl) hudZoomEl.textContent = '1.00x';
  }

  /* -------------------------------------------------------------
   * UI Component Synchronization & Event Listeners
   * ------------------------------------------------------------- */

  initUI() {
    // Docking Tab Selection switching logic
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const parent = btn.closest('.panel-card');
        const tabId = btn.getAttribute('data-tab');

        // Deactivate all sibling buttons in this card
        parent.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Hide all sibling panes in this card
        parent.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        parent.querySelector(`#${tabId}`).classList.add('active');
      });
    });

    // Joint inputs mapping
    const joints = [
      { id: '1', slider: 'slider-t1', input: 'input-t1', name: 'theta1' },
      { id: '2', slider: 'slider-t2', input: 'input-t2', name: 'theta2' },
      { id: '3', slider: 'slider-t3', input: 'input-t3', name: 'theta3' }
    ];

    joints.forEach(j => {
      const slider = document.getElementById(j.slider);
      const input = document.getElementById(j.input);

      // Slider movement updates state and text entry
      slider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        input.value = val.toFixed(1);
        this.updateRobotJoint(j.name, val);
      });

      // Text entry updates state and slider
      input.addEventListener('change', (e) => {
        let val = parseFloat(e.target.value);
        if (isNaN(val)) val = 0;
        
        // Clamp bounds
        const min = parseFloat(input.min);
        const max = parseFloat(input.max);
        val = Math.max(min, Math.min(max, val));
        
        input.value = val.toFixed(1);
        slider.value = val;
        this.updateRobotJoint(j.name, val);
      });
    });

    // Preset Pose Buttons
    const presetBtns = document.querySelectorAll('.btn-preset');
    presetBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        presetBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');

        const presetKey = e.target.getAttribute('data-preset');
        this.robotArm.applyPreset(presetKey);
        this.syncStateToUI();
      });
    });

    // Utilities
    document.getElementById('btn-home-pose').addEventListener('click', () => {
      this.robotArm.applyPreset('home');
      this.syncStateToUI();
    });

    document.getElementById('btn-reset-all').addEventListener('click', () => {
      this.robotArm.reset();
      this.obstacleManager.clear();
      this.traceManager.clear();
      this.resetView();
      this.syncStateToUI();
      this.updateObstaclePanelDisplay();
    });

    // Camera HUD controls
    const toggleGridBtn = document.getElementById('btn-toggle-grid');
    toggleGridBtn.addEventListener('click', () => {
      this.showGrid = !this.showGrid;
      toggleGridBtn.classList.toggle('active', this.showGrid);
    });

    const toggleWorkspaceBtn = document.getElementById('btn-toggle-workspace');
    toggleWorkspaceBtn.addEventListener('click', () => {
      this.showWorkspace = !this.showWorkspace;
      toggleWorkspaceBtn.classList.toggle('active', this.showWorkspace);
    });

    const toggleTraceBtn = document.getElementById('btn-toggle-trace');
    toggleTraceBtn.addEventListener('click', () => {
      this.showTrace = !this.showTrace;
      this.traceManager.setTracking(this.showTrace);
      toggleTraceBtn.classList.toggle('active', this.showTrace);
    });

    document.getElementById('btn-clear-trace').addEventListener('click', () => {
      this.traceManager.clear();
    });

    document.getElementById('btn-zoom-in').addEventListener('click', () => {
      const mockEvent = { deltaY: -100, clientX: window.innerWidth / 2, clientY: window.innerHeight / 2, preventDefault: () => {} };
      this.handleWheel(mockEvent);
    });

    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      const mockEvent = { deltaY: 100, clientX: window.innerWidth / 2, clientY: window.innerHeight / 2, preventDefault: () => {} };
      this.handleWheel(mockEvent);
    });

    document.getElementById('btn-reset-view').addEventListener('click', () => this.resetView());
    this.canvas.addEventListener('dblclick', () => this.resetView());

    // Obstacle Utilities
    const obsSlider = document.getElementById('slider-obstacle-radius');
    const obsRadiusVal = document.getElementById('obstacle-radius-val');
    obsSlider.addEventListener('input', (e) => {
      const r = parseInt(e.target.value);
      obsRadiusVal.textContent = r + 'px';
      this.obstacleManager.setRadius(r);
    });

    document.getElementById('btn-clear-obstacle').addEventListener('click', () => {
      this.obstacleManager.clear();
      this.updateObstaclePanelDisplay();
    });

    // Diagnostics / Exports
    document.getElementById('btn-export-csv').addEventListener('click', () => {
      this.traceManager.exportToCSV();
    });

    document.getElementById('btn-export-image').addEventListener('click', () => {
      this.exportCanvasAsImage();
    });

    // Sine-sweep Demo
    const demoBtn = document.getElementById('btn-demo-mode');
    demoBtn.addEventListener('click', () => {
      this.isDemoMode = !this.isDemoMode;
      demoBtn.classList.toggle('active', this.isDemoMode);
    });

    // Theme Switch
    const themeBtn = document.getElementById('theme-toggle');
    const sunIcon = document.getElementById('theme-sun');
    const moonIcon = document.getElementById('theme-moon');

    themeBtn.addEventListener('click', () => {
      this.isDarkMode = !this.isDarkMode;
      document.body.className = this.isDarkMode ? 'dark-theme' : 'light-theme';
      sunIcon.style.display = this.isDarkMode ? 'none' : 'block';
      moonIcon.style.display = this.isDarkMode ? 'block' : 'none';
    });

    // Saved Config Actions
    document.getElementById('btn-save-config').addEventListener('click', () => this.saveCurrentConfig());
    document.getElementById('btn-load-config').addEventListener('click', () => this.loadLastConfig());
  }

  updateRobotJoint(jointName, value) {
    if (jointName === 'theta1') this.robotArm.updateJoints(value, this.robotArm.theta2, this.robotArm.theta3);
    if (jointName === 'theta2') this.robotArm.updateJoints(this.robotArm.theta1, value, this.robotArm.theta3);
    if (jointName === 'theta3') this.robotArm.updateJoints(this.robotArm.theta1, this.robotArm.theta2, value);
  }

  syncStateToUI() {
    const t1 = this.robotArm.theta1;
    const t2 = this.robotArm.theta2;
    const t3 = this.robotArm.theta3;

    // Update Slider UI
    document.getElementById('slider-t1').value = t1;
    document.getElementById('slider-t2').value = t2;
    document.getElementById('slider-t3').value = t3;

    // Update Manual number fields
    document.getElementById('input-t1').value = t1.toFixed(1);
    document.getElementById('input-t2').value = t2.toFixed(1);
    document.getElementById('input-t3').value = t3.toFixed(1);
  }

  updateObstaclePanelDisplay() {
    const emptyState = document.getElementById('obstacle-empty-state');
    const activePanel = document.getElementById('obstacle-status-panel');
    const slider = document.getElementById('slider-obstacle-radius');
    const radText = document.getElementById('obstacle-radius-val');

    if (this.obstacleManager.isActive) {
      emptyState.style.display = 'none';
      activePanel.style.display = 'block';
      slider.value = this.obstacleManager.radius;
      radText.textContent = this.obstacleManager.radius + 'px';
    } else {
      emptyState.style.display = 'block';
      activePanel.style.display = 'none';
    }
  }

  /* -------------------------------------------------------------
   * Configuration Storage (localStorage)
   * ------------------------------------------------------------- */

  saveCurrentConfig() {
    const nameInput = document.getElementById('config-name-input');
    const name = nameInput.value.trim() || 'Custom-Pose';
    const configData = {
      name,
      angles: [this.robotArm.theta1, this.robotArm.theta2, this.robotArm.theta3],
      timestamp: Date.now()
    };

    let saved = JSON.parse(localStorage.getItem('aetheris_fk_configs') || '[]');
    // Overwrite config with same name if exists
    saved = saved.filter(c => c.name !== name);
    saved.push(configData);
    localStorage.setItem('aetheris_fk_configs', JSON.stringify(saved));
    localStorage.setItem('aetheris_fk_last_pose', JSON.stringify(configData));

    nameInput.value = '';
    this.loadSavedConfigsList();
  }

  loadLastConfig() {
    const last = JSON.parse(localStorage.getItem('aetheris_fk_last_pose'));
    if (last && last.angles) {
      this.robotArm.updateJoints(last.angles[0], last.angles[1], last.angles[2]);
      this.syncStateToUI();
    } else {
      alert('No configuration has been cached yet.');
    }
  }

  loadSavedConfigsList() {
    const container = document.getElementById('saved-configs-list');
    if (!container) return;

    const saved = JSON.parse(localStorage.getItem('aetheris_fk_configs') || '[]');
    container.innerHTML = '';

    if (saved.length === 0) {
      container.innerHTML = `<span class="text-xs text-muted py-1" style="font-size: 0.75rem;">No custom poses stored.</span>`;
      return;
    }

    saved.forEach(config => {
      const item = document.createElement('div');
      item.className = 'config-item';
      
      const label = document.createElement('span');
      label.textContent = config.name;
      label.style.cursor = 'pointer';
      label.addEventListener('click', () => {
        this.robotArm.updateJoints(config.angles[0], config.angles[1], config.angles[2]);
        this.syncStateToUI();
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-config-delete';
      delBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width: 14px; height: 14px;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      `;
      delBtn.addEventListener('click', () => {
        let current = JSON.parse(localStorage.getItem('aetheris_fk_configs') || '[]');
        current = current.filter(c => c.name !== config.name);
        localStorage.setItem('aetheris_fk_configs', JSON.stringify(current));
        this.loadSavedConfigsList();
      });

      item.appendChild(label);
      item.appendChild(delBtn);
      container.appendChild(item);
    });
  }

  exportCanvasAsImage() {
    const tempLink = document.createElement('a');
    tempLink.download = `aetheris_robot_arm_snapshot_${Date.now()}.png`;
    tempLink.href = this.canvas.toDataURL('image/png');
    tempLink.click();
  }

  /* -------------------------------------------------------------
   * Simulation Frame Drawing Routine
   * ------------------------------------------------------------- */

  tick() {
    const time = performance.now();
    const dt = (time - this.lastFrameTime) / 1000;
    this.lastFrameTime = time;

    // Handle Auto-Sweep Mode
    if (this.isDemoMode) {
      this.demoTime += dt;
      // Joint sweep functions
      const t1 = 180 + 170 * Math.sin(this.demoTime * 0.3);
      const t2 = 180 + 170 * Math.sin(this.demoTime * 0.5);
      const t3 = 180 + 170 * Math.cos(this.demoTime * 0.7);

      this.robotArm.updateJoints(t1, t2, t3, dt);
      this.syncStateToUI();
    } else {
      // Small tick update for velocity computation in manual modes
      this.robotArm.updateJoints(this.robotArm.theta1, this.robotArm.theta2, this.robotArm.theta3, dt);
    }

    // Dynamic Trail Logging
    const tel = this.robotArm.getTelemetry();
    this.traceManager.addPoint(
      tel.coordinates.endEffector,
      this.robotArm.theta1,
      this.robotArm.theta2,
      this.robotArm.theta3
    );

    // Core Canvas Refresh Pass
    this.render();

    // Telemetry updates
    this.telemetryManager.update(this.robotArm, this.obstacleManager);

    // Track FPS metrics
    this.frameCount++;
    if (time > this.fpsIntervalTime + 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (time - this.fpsIntervalTime));
      this.frameCount = 0;
      this.fpsIntervalTime = time;
      document.getElementById('fps-counter').textContent = this.fps;
    }

    requestAnimationFrame(() => this.tick());
  }

  render() {
    const ctx = this.ctx;
    const canvas = this.canvas;

    // Clear Canvas and read CSS theme colors
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw Dynamic Engineering Grid
    if (this.showGrid) {
      this.drawBlueprintGrid();
    }

    // Draw Reachable Workspace Bounds
    if (this.showWorkspace) {
      this.drawWorkspaceBounds();
    }

    // Render path trail
    if (this.showTrace) {
      const dpr = window.devicePixelRatio || 1;
      this.traceManager.draw(ctx, (wx, wy) => this.worldToScreen(wx, wy), this.isDarkMode);
    }

    // Render placed hazard zone
    const dpr = window.devicePixelRatio || 1;
    this.obstacleManager.draw(ctx, (wx, wy) => this.worldToScreen(wx, wy), this.zoom * dpr);

    // Draw Robot Structural Arm Segments
    this.drawRobotArm();
  }

  drawBlueprintGrid() {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    
    const minWorld = this.screenToWorld(0, this.canvas.height);
    const maxWorld = this.screenToWorld(this.canvas.width, 0);

    // Dynamic grid spacing depending on scale limits
    let spacing = 50;
    if (this.zoom < 0.5) spacing = 100;
    if (this.zoom < 0.25) spacing = 200;

    const startX = Math.floor(minWorld.x / spacing) * spacing;
    const endX = Math.ceil(maxWorld.x / spacing) * spacing;
    const startY = Math.floor(minWorld.y / spacing) * spacing;
    const endY = Math.ceil(maxWorld.y / spacing) * spacing;

    ctx.save();
    
    // Minor Grid Lines
    ctx.lineWidth = 0.5 * dpr;
    ctx.strokeStyle = this.isDarkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.03)';
    
    for (let x = startX; x <= endX; x += spacing) {
      if (x === 0) continue;
      const s = this.worldToScreen(x, 0);
      ctx.beginPath();
      ctx.moveTo(s.x, 0);
      ctx.lineTo(s.x, this.canvas.height);
      ctx.stroke();
    }

    for (let y = startY; y <= endY; y += spacing) {
      if (y === 0) continue;
      const s = this.worldToScreen(0, y);
      ctx.beginPath();
      ctx.moveTo(0, s.y);
      ctx.lineTo(this.canvas.width, s.y);
      ctx.stroke();
    }

    // Major Grid Lines (every 5 spacings)
    const majorSpacing = spacing * 5;
    const majorStartX = Math.floor(minWorld.x / majorSpacing) * majorSpacing;
    const majorEndX = Math.ceil(maxWorld.x / majorSpacing) * majorSpacing;
    const majorStartY = Math.floor(minWorld.y / majorSpacing) * majorSpacing;
    const majorEndY = Math.ceil(maxWorld.y / majorSpacing) * majorSpacing;

    ctx.lineWidth = 1 * dpr;
    ctx.strokeStyle = this.isDarkMode ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.07)';
    ctx.fillStyle = this.isDarkMode ? 'rgba(148, 163, 184, 0.4)' : 'rgba(100, 116, 139, 0.6)';
    ctx.font = `${9 * dpr}px 'Fira Code'`;

    for (let x = majorStartX; x <= majorEndX; x += majorSpacing) {
      if (x === 0) continue;
      const s = this.worldToScreen(x, 0);
      ctx.beginPath();
      ctx.moveTo(s.x, 0);
      ctx.lineTo(s.x, this.canvas.height);
      ctx.stroke();
      
      // Grid ticks
      ctx.fillText(x, s.x + 3 * dpr, this.canvas.height - 8 * dpr);
    }

    for (let y = majorStartY; y <= majorEndY; y += majorSpacing) {
      if (y === 0) continue;
      const s = this.worldToScreen(0, y);
      ctx.beginPath();
      ctx.moveTo(0, s.y);
      ctx.lineTo(this.canvas.width, s.y);
      ctx.stroke();

      ctx.fillText(y, 8 * dpr, s.y - 4 * dpr);
    }

    // Draw Main Cartesian Coordinate Axes X (Y=0) and Y (X=0)
    const origin = this.worldToScreen(0, 0);
    ctx.lineWidth = 1.5 * dpr;
    ctx.strokeStyle = this.isDarkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(71, 85, 105, 0.4)';

    // X Axis
    ctx.beginPath();
    ctx.moveTo(0, origin.y);
    ctx.lineTo(this.canvas.width, origin.y);
    ctx.stroke();

    // Y Axis
    ctx.beginPath();
    ctx.moveTo(origin.x, 0);
    ctx.lineTo(origin.x, this.canvas.height);
    ctx.stroke();

    // Axis Arrows and Labels
    ctx.fillStyle = this.isDarkMode ? 'rgba(255,255,255,0.7)' : 'rgba(71,85,105,1)';
    ctx.font = `bold ${10 * dpr}px 'Outfit'`;
    ctx.fillText('+X', this.canvas.width - 24 * dpr, origin.y - 6 * dpr);
    ctx.fillText('+Y', origin.x + 8 * dpr, 18 * dpr);

    ctx.restore();
  }

  drawWorkspaceBounds() {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    const origin = this.worldToScreen(0, 0);
    const reach = this.robotArm.L1 + this.robotArm.L2 + this.robotArm.L3;
    const screenRadius = reach * this.zoom * dpr;

    ctx.save();
    
    // Draw boundary circle filled overlay
    ctx.fillStyle = this.isDarkMode ? 'rgba(0, 210, 255, 0.015)' : 'rgba(0, 102, 204, 0.015)';
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, screenRadius, 0, Math.PI * 2);
    ctx.fill();

    // Boundary dashed perimeter
    ctx.strokeStyle = this.isDarkMode ? 'rgba(0, 210, 255, 0.15)' : 'rgba(0, 102, 204, 0.18)';
    ctx.lineWidth = 1.5 * dpr;
    ctx.setLineDash([6, 6]);
    ctx.stroke();

    // Outer range scale label
    ctx.fillStyle = this.isDarkMode ? 'rgba(0, 210, 255, 0.4)' : 'rgba(0, 102, 204, 0.55)';
    ctx.font = `${9 * dpr}px 'Fira Code'`;
    ctx.fillText(`R_MAX: ${reach}px`, origin.x + screenRadius - 80 * dpr, origin.y - 8 * dpr);

    ctx.restore();
  }

  drawRobotArm() {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    
    const tel = this.robotArm.getTelemetry();
    const coords = tel.coordinates;

    const s0 = this.worldToScreen(coords.joint0.x, coords.joint0.y);
    const s1 = this.worldToScreen(coords.joint1.x, coords.joint1.y);
    const s2 = this.worldToScreen(coords.joint2.x, coords.joint2.y);
    const s3 = this.worldToScreen(coords.endEffector.x, coords.endEffector.y);

    const collision = this.obstacleManager.checkCollision(coords.endEffector);

    ctx.save();

    // 1. Draw Base Mount stand
    ctx.fillStyle = this.isDarkMode ? '#334155' : '#64748b';
    ctx.strokeStyle = this.isDarkMode ? '#475569' : '#475569';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.moveTo(s0.x - 22 * dpr, s0.y + 12 * dpr);
    ctx.lineTo(s0.x + 22 * dpr, s0.y + 12 * dpr);
    ctx.lineTo(s0.x + 12 * dpr, s0.y);
    ctx.lineTo(s0.x - 12 * dpr, s0.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Base coordinate text label
    ctx.fillStyle = this.isDarkMode ? '#94a3b8' : '#64748b';
    ctx.font = `${8 * dpr}px 'Fira Code'`;
    ctx.fillText('(0,0)', s0.x - 12 * dpr, s0.y + 24 * dpr);

    // 2. Draw Structural Link Beams with shaded outline bars
    const drawLink = (pStart, pEnd, colorStart, colorEnd, thickness) => {
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.lineWidth = thickness * dpr;
      ctx.lineCap = 'round';

      // Inner gradient matching themes
      const linkGrad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
      linkGrad.addColorStop(0, colorStart);
      linkGrad.addColorStop(1, colorEnd);
      ctx.strokeStyle = linkGrad;
      ctx.stroke();

      // Outer outline mapping for 3D metallic feel
      ctx.strokeStyle = this.isDarkMode ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = (thickness - 4) * dpr;
      ctx.stroke();
    };

    const link1Color = this.isDarkMode ? '#38bdf8' : '#0066cc';
    const link2Color = this.isDarkMode ? '#0ea5e9' : '#0284c7';
    const link3Color = this.isDarkMode ? '#0284c7' : '#0369a1';

    // Link 1 (Base to J1)
    drawLink(s0, s1, link1Color, link2Color, 18);
    // Link 2 (J1 to J2)
    drawLink(s1, s2, link2Color, link3Color, 14);
    // Link 3 (J2 to End Effector Tool)
    drawLink(s2, s3, link3Color, collision.isColliding ? '#ef4444' : '#0ea5e9', 10);

    // 3. Draw Joint Connector Circles
    const drawJoint = (pos, index, rad = 9) => {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, rad * dpr, 0, Math.PI * 2);
      ctx.fillStyle = this.isDarkMode ? '#1e293b' : '#ffffff';
      ctx.strokeStyle = this.isDarkMode ? '#38bdf8' : '#0066cc';
      ctx.lineWidth = 3 * dpr;
      ctx.fill();
      ctx.stroke();

      // Inner bolt dot
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, (rad - 5) * dpr, 0, Math.PI * 2);
      ctx.fillStyle = this.isDarkMode ? '#38bdf8' : '#0066cc';
      ctx.fill();
    };

    drawJoint(s0, 0, 9);
    drawJoint(s1, 1, 8);
    drawJoint(s2, 2, 7);

    // 4. Draw End Effector Tool Head (Red warning crosshair if colliding)
    ctx.beginPath();
    const eeRadius = collision.isColliding ? 9 : 6;
    ctx.arc(s3.x, s3.y, eeRadius * dpr, 0, Math.PI * 2);
    ctx.fillStyle = collision.isColliding ? 'rgba(239, 68, 68, 0.9)' : 'rgba(0, 229, 255, 0.9)';
    ctx.strokeStyle = collision.isColliding ? '#ef4444' : '#0066cc';
    ctx.lineWidth = 2.5 * dpr;
    ctx.fill();
    ctx.stroke();

    // Crosshair rings if colliding
    if (collision.isColliding) {
      ctx.beginPath();
      ctx.arc(s3.x, s3.y, (eeRadius + 6) * dpr, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
      ctx.lineWidth = 1 * dpr;
      ctx.stroke();
    }

    // Tool Coordinate floating label
    ctx.fillStyle = this.isDarkMode ? '#ffffff' : '#1e293b';
    ctx.font = `bold ${8 * dpr}px 'Fira Code'`;
    ctx.fillText(`EE (${coords.endEffector.x.toFixed(1)}, ${coords.endEffector.y.toFixed(1)})`, s3.x + 12 * dpr, s3.y - 4 * dpr);

    ctx.restore();
  }
}

// Instantiate core bootstrap app
window.addEventListener('DOMContentLoaded', () => {
  window.AETHERIS_APP = new App();
});
