/**
 * TraceManager manages the robot arm's path trace
 */
export class TraceManager {
  constructor(maxLength = 2000) {
    this.maxLength = maxLength;
    this.trail = [];
    this.isTracking = true;
  }

  /**
   * Adds a tracking point to the history.
   *
   * @param {Object} pos - End effector position {x, y}
   * @param {number} t1 - Joint 1 angle
   * @param {number} t2 - Joint 2 angle
   * @param {number} t3 - Joint 3 angle
   */
  addPoint(pos, t1, t2, t3) {
    if (!this.isTracking) return;

    // Avoid duplicating the exact last point to optimize storage
    if (this.trail.length > 0) {
      const last = this.trail[this.trail.length - 1];
      if (Math.abs(last.x - pos.x) < 0.1 && Math.abs(last.y - pos.y) < 0.1) {
        return;
      }
    }

    this.trail.push({
      x: pos.x,
      y: pos.y,
      t1: parseFloat(t1.toFixed(2)),
      t2: parseFloat(t2.toFixed(2)),
      t3: parseFloat(t3.toFixed(2)),
      timestamp: Date.now()
    });

    // Evict oldest points if length exceeds maximum
    if (this.trail.length > this.maxLength) {
      this.trail.shift();
    }
  }

  /**
   * Resets the accumulated path history.
   */
  clear() {
    this.trail = [];
  }

  /**
   * Enables or disables path tracking.
   * @param {boolean} state - Active state
   */
  setTracking(state) {
    this.isTracking = state;
  }

  /**
   * Draws the continuous path trace onto the canvas.
   *
   * @param {CanvasRenderingContext2D} ctx - HTML5 Canvas Context
   * @param {Function} worldToScreen - Mapping function (x, y) => {x, y}
   * @param {boolean} isDarkMode - Styling theme indicator
   */
  draw(ctx, worldToScreen, isDarkMode) {
    if (this.trail.length < 2) return;

    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Set colors based on active theme
    // Dark mode: bright glowing cyan. Light mode: solid technical blue.
    const baseColor = isDarkMode ? '0, 229, 255' : '0, 102, 204';

    // Draw using multi-segment fading gradient lines for standard trail look
    const step = Math.max(1, Math.floor(this.trail.length / 50)); // Render in optimized chunk boundaries
    
    ctx.beginPath();
    let first = worldToScreen(this.trail[0].x, this.trail[0].y);
    ctx.moveTo(first.x, first.y);

    for (let i = 1; i < this.trail.length; i++) {
      const screenPos = worldToScreen(this.trail[i].x, this.trail[i].y);
      ctx.lineTo(screenPos.x, screenPos.y);
    }
    
    // Draw trail with a gradient alpha fading based on position
    ctx.strokeStyle = `rgba(${baseColor}, 0.65)`;
    ctx.stroke();

    // Draw a prominent glowing indicator at the tail end
    const lastPos = worldToScreen(this.trail[this.trail.length - 1].x, this.trail[this.trail.length - 1].y);
    ctx.beginPath();
    ctx.arc(lastPos.x, lastPos.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = `rgb(${baseColor})`;
    ctx.fill();

    ctx.restore();
  }

  /**
   * Formats the trail data into CSV and triggers a browser download.
   */
  exportToCSV() {
    if (this.trail.length === 0) {
      alert('No trajectory data recorded to export.');
      return;
    }

    const headers = ['Index', 'Timestamp_ms', 'EndEffector_X', 'EndEffector_Y', 'Joint1_deg', 'Joint2_deg', 'Joint3_deg'];
    const rows = this.trail.map((pt, idx) => [
      idx,
      pt.timestamp,
      pt.x.toFixed(4),
      pt.y.toFixed(4),
      pt.t1.toFixed(2),
      pt.t2.toFixed(2),
      pt.t3.toFixed(2)
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `robot_arm_trajectory_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
