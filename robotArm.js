import { solveFK } from './forwardKinematics.js';

/**
 * RobotArm class maintaining state and preset configurations
 */
export class RobotArm {
  constructor(L1 = 150, L2 = 120, L3 = 100) {
    // Kinematic parameters (link lengths)
    this.L1 = L1;
    this.L2 = L2;
    this.L3 = L3;

    // Joint angles (in degrees)
    this.theta1 = 45;
    this.theta2 = 45;
    this.theta3 = 45;

    // Joint angular velocities (degrees/sec)
    this.omega1 = 0;
    this.omega2 = 0;
    this.omega3 = 0;

    // Base coordinate system
    this.base = { x: 0, y: 0 };

    // Cached coordinates of joints
    this.coords = {
      joint0: { x: 0, y: 0 },
      joint1: { x: 0, y: 0 },
      joint2: { x: 0, y: 0 },
      endEffector: { x: 0, y: 0 }
    };

    // Predefined Pose Configurations [theta1, theta2, theta3]
    this.PRESETS = {
      home: { name: 'Home Pose', angles: [45, 45, 45] },
      extended: { name: 'Fully Extended', angles: [0, 0, 0] },
      folded: { name: 'Folded / Compact', angles: [150, 240, 260] },
      rightAngle: { name: 'Right Angle Grid', angles: [90, 270, 90] },
      hook: { name: 'Hook Shape', angles: [30, 90, 90] },
      spiral: { name: 'Spiral', angles: [60, 60, 60] }
    };

    // Calculate initial coordinates
    this.recalculate();
  }

  /**
   * Recalculates all joint and end effector coordinates based on current state.
   */
  recalculate() {
    this.coords = solveFK(
      this.theta1,
      this.theta2,
      this.theta3,
      this.L1,
      this.L2,
      this.L3,
      this.base
    );
  }

  /**
   * Updates joint angles and estimates angular velocities.
   *
   * @param {number} t1 - Target joint angle 1
   * @param {number} t2 - Target joint angle 2
   * @param {number} t3 - Target joint angle 3
   * @param {number} dt - Time elapsed since last update in seconds
   */
  updateJoints(t1, t2, t3, dt = 1 / 60) {
    // Wrap angles between -360 and 360 to prevent numerical drift
    const normalizeAngle = (angle) => {
      let a = angle % 360;
      if (a < 0) a += 360;
      return a;
    };

    const nextT1 = normalizeAngle(t1);
    const nextT2 = normalizeAngle(t2);
    const nextT3 = normalizeAngle(t3);

    // Calculate angular velocity (omega = dTheta / dt)
    // Handle short angular wraparound to ensure accurate speed
    const angularDiff = (next, prev) => {
      let diff = next - prev;
      // Shortest path interpolation velocity correction
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      return diff;
    };

    if (dt > 0) {
      this.omega1 = angularDiff(nextT1, this.theta1) / dt;
      this.omega2 = angularDiff(nextT2, this.theta2) / dt;
      this.omega3 = angularDiff(nextT3, this.theta3) / dt;
    }

    this.theta1 = nextT1;
    this.theta2 = nextT2;
    this.theta3 = nextT3;

    this.recalculate();
  }

  /**
   * Applies a preset pose to the robot arm.
   * @param {string} presetName - Key of the preset pose
   * @returns {boolean} Success status
   */
  applyPreset(presetName) {
    if (this.PRESETS[presetName]) {
      const angles = this.PRESETS[presetName].angles;
      this.theta1 = angles[0];
      this.theta2 = angles[1];
      this.theta3 = angles[2];
      this.omega1 = 0;
      this.omega2 = 0;
      this.omega3 = 0;
      this.recalculate();
      return true;
    }
    return false;
  }

  /**
   * Resets the robot arm to standard starting values.
   */
  reset() {
    this.applyPreset('home');
  }

  /**
   * Returns current metrics: lengths, angles, velocities.
   */
  getTelemetry() {
    const currentReach = Math.sqrt(
      this.coords.endEffector.x * this.coords.endEffector.x +
      this.coords.endEffector.y * this.coords.endEffector.y
    );
    const maxReach = this.L1 + this.L2 + this.L3;

    return {
      angles: [this.theta1, this.theta2, this.theta3],
      velocities: [this.omega1, this.omega2, this.omega3],
      coordinates: this.coords,
      currentReach: parseFloat(currentReach.toFixed(2)),
      maxReach: maxReach,
      reachRatio: parseFloat(((currentReach / maxReach) * 100).toFixed(1))
    };
  }
}
