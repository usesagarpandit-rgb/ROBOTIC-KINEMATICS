/**
 * Forward Kinematics Engine for 3-Link Planar Robot Arm
 * Math Core - Stateless calculations
 */

/**
 * Converts degrees to radians.
 * @param {number} deg - Angle in degrees
 * @returns {number} Angle in radians
 */
export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Converts radians to degrees.
 * @param {number} rad - Angle in radians
 * @returns {number} Angle in degrees
 */
export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

/**
 * Computes forward kinematics for a 3-link planar robot arm.
 * Uses cumulative angles for relative joints.
 *
 * @param {number} theta1 - Relative Joint 1 Angle in degrees (0-360)
 * @param {number} theta2 - Relative Joint 2 Angle in degrees (0-360)
 * @param {number} theta3 - Relative Joint 3 Angle in degrees (0-360)
 * @param {number} L1 - Length of Link 1 (px or mm)
 * @param {number} L2 - Length of Link 2 (px or mm)
 * @param {number} L3 - Length of Link 3 (px or mm)
 * @param {Object} [base={x: 0, y: 0}] - Base joint coordinate (x, y)
 * @returns {Object} Coordinates of all joints and end effector:
 *   {
 *     joint0: {x, y}, // Base joint
 *     joint1: {x, y}, // Joint 1 (elbow 1)
 *     joint2: {x, y}, // Joint 2 (elbow 2 / wrist)
 *     endEffector: {x, y} // Tool point
 *   }
 */
export function solveFK(theta1, theta2, theta3, L1, L2, L3, base = { x: 0, y: 0 }) {
  // Convert relative angles to radians
  const r1 = degToRad(theta1);
  const r2 = degToRad(theta2);
  const r3 = degToRad(theta3);

  // Cumulative absolute angles of links with respect to Cartesian +X axis
  const phi1 = r1;
  const phi2 = r1 + r2;
  const phi3 = r1 + r2 + r3;

  // Base Joint (Joint 0)
  const x0 = base.x;
  const y0 = base.y;

  // Joint 1 Position
  const x1 = x0 + L1 * Math.cos(phi1);
  const y1 = y0 + L1 * Math.sin(phi1);

  // Joint 2 Position
  const x2 = x1 + L2 * Math.cos(phi2);
  const y2 = y1 + L2 * Math.sin(phi2);

  // End Effector Position (Joint 3 / TCP)
  const x3 = x2 + L3 * Math.cos(phi3);
  const y3 = y2 + L3 * Math.sin(phi3);

  // Avoid minor floating point round-off inaccuracies (e.g. 1e-16 to 0)
  const clamp = (val) => (Math.abs(val) < 1e-12 ? 0 : val);

  return {
    joint0: { x: clamp(x0), y: clamp(y0) },
    joint1: { x: clamp(x1), y: clamp(y1) },
    joint2: { x: clamp(x2), y: clamp(y2) },
    endEffector: { x: clamp(x3), y: clamp(y3) }
  };
}

/**
 * Calculates Euclidean distance between two 2D points.
 * @param {Object} p1 - First point {x, y}
 * @param {Object} p2 - Second point {x, y}
 * @returns {number} Distance value
 */
export function calculateDistance(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}
