import { calculateDistance } from './forwardKinematics.js';

/**
 * ObstacleManager handles obstacle placement, dynamic radius, and collision checks
 */
export class ObstacleManager {
  constructor(radius = 40) {
    this.x = 0;
    this.y = 0;
    this.radius = radius;
    this.isActive = false;
  }

  /**
   * Places the obstacle at world coordinate.
   * @param {number} x - Cartesian X coord
   * @param {number} y - Cartesian Y coord
   */
  place(x, y) {
    this.x = x;
    this.y = y;
    this.isActive = true;
  }

  /**
   * Deactivates the obstacle.
   */
  clear() {
    this.isActive = false;
  }

  /**
   * Updates obstacle radius.
   * @param {number} radius - New radius in pixels/units
   */
  setRadius(radius) {
    this.radius = radius;
  }

  /**
   * Checks if a point collides with the obstacle.
   *
   * @param {Object} pt - The point to verify {x, y}
   * @returns {Object} Collision details { isColliding, distance, penetration }
   */
  checkCollision(pt) {
    if (!this.isActive) {
      return { isColliding: false, distance: Infinity, penetration: 0 };
    }

    const dist = calculateDistance(pt, { x: this.x, y: this.y });
    const isColliding = dist < this.radius;
    const penetration = isColliding ? this.radius - dist : 0;

    return {
      isColliding,
      distance: dist,
      penetration: parseFloat(penetration.toFixed(2))
    };
  }

  /**
   * Draws the obstacle zone with professional hatching.
   *
   * @param {CanvasRenderingContext2D} ctx - HTML5 Canvas context
   * @param {Function} worldToScreen - Mapping function (x, y) => {x, y}
   * @param {number} scale - Viewport scale factor
   */
  draw(ctx, worldToScreen, scale) {
    if (!this.isActive) return;

    const screenPos = worldToScreen(this.x, this.y);
    const screenRadius = this.radius * scale;

    ctx.save();

    // 1. Soft warning radial glow
    const grad = ctx.createRadialGradient(
      screenPos.x, screenPos.y, screenRadius * 0.4,
      screenPos.x, screenPos.y, screenRadius
    );
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.25)'); // Red warning translucent fill
    grad.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(screenPos.x, screenPos.y, screenRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Translucent dashed hazard perimeter
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(screenPos.x, screenPos.y, screenRadius, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Center indicator crosshairs
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Center point
    ctx.arc(screenPos.x, screenPos.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(239, 68, 68, 1)';
    ctx.fill();

    // Crosshairs lines (extending slightly)
    const len = 6;
    ctx.beginPath();
    ctx.moveTo(screenPos.x - len, screenPos.y);
    ctx.lineTo(screenPos.x + len, screenPos.y);
    ctx.moveTo(screenPos.x, screenPos.y - len);
    ctx.lineTo(screenPos.x, screenPos.y + len);
    ctx.stroke();

    // 4. Subtle diagonal warning hatch lines within the circle
    ctx.beginPath();
    ctx.rect(screenPos.x - screenRadius, screenPos.y - screenRadius, screenRadius * 2, screenRadius * 2);
    ctx.clip(); // Restrict hatching to circular boundary

    ctx.strokeStyle = 'rgba(239, 68, 68, 0.08)';
    ctx.lineWidth = 1;
    const spacing = 15;
    for (let i = -screenRadius * 2; i < screenRadius * 2; i += spacing) {
      ctx.beginPath();
      ctx.moveTo(screenPos.x + i, screenPos.y - screenRadius);
      ctx.lineTo(screenPos.x + i + screenRadius * 2, screenPos.y + screenRadius);
      ctx.stroke();
    }

    ctx.restore();
  }
}
