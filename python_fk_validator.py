#!/usr/bin/env python3
"""
AETHERIS Robotics - 2D Planar Forward Kinematics Validation Tool
Uses identical mathematical formulations as the JavaScript Simulation Engine.
"""

import sys
import math
import argparse


def degrees_to_radians(deg):
    """Converts degrees to radians."""
    return (deg * math.pi) / 180.0


def solve_fk(theta1, theta2, theta3, L1, L2, L3, base_x=0.0, base_y=0.0):
    """
    Computes Forward Kinematics for a 3-link relative planar manipulator.
    
    phi1 = theta1
    phi2 = theta1 + theta2
    phi3 = theta1 + theta2 + theta3
    """
    # Convert angles to radians
    r1 = degrees_to_radians(theta1)
    r2 = degrees_to_radians(theta2)
    r3 = degrees_to_radians(theta3)

    # Accumulate relative angles
    phi1 = r1
    phi2 = r1 + r2
    phi3 = r1 + r2 + r3

    # Joint 1 Position
    x1 = base_x + L1 * math.cos(phi1)
    y1 = base_y + L1 * math.sin(phi1)

    # Joint 2 Position
    x2 = x1 + L2 * math.cos(phi2)
    y2 = y1 + L2 * math.sin(phi2)

    # End Effector Position (Joint 3)
    x3 = x2 + L3 * math.cos(phi3)
    y3 = y2 + L3 * math.sin(phi3)

    # Simple zero clamping for floating point epsilon inaccuracies
    def clamp(val):
        return 0.0 if abs(val) < 1e-12 else val

    return {
        "joint0": (clamp(base_x), clamp(base_y)),
        "joint1": (clamp(x1), clamp(y1)),
        "joint2": (clamp(x2), clamp(y2)),
        "end_effector": (clamp(x3), clamp(y3))
    }


def get_interactive_inputs():
    """Prompts the user interactively with console validation."""
    print("=" * 60)
    print("    AETHERIS KINEMATICS - INTERACTIVE INPUT CONSOLE    ")
    print("=" * 60)
    
    def prompt_float(prompt_text, default):
        while True:
            user_val = input(f"{prompt_text} [{default}]: ").strip()
            if not user_val:
                return default
            try:
                return float(user_val)
            except ValueError:
                print("Error: Input must be a valid numerical value.")

    t1 = prompt_float("Enter Joint 1 Angle theta1 (deg)", 45.0)
    t2 = prompt_float("Enter Joint 2 Angle theta2 (deg)", 45.0)
    t3 = prompt_float("Enter Joint 3 Angle theta3 (deg)", 45.0)
    
    print("-" * 60)
    l1 = prompt_float("Enter Link 1 Length L1 (px/mm)", 150.0)
    l2 = prompt_float("Enter Link 2 Length L2 (px/mm)", 120.0)
    l3 = prompt_float("Enter Link 3 Length L3 (px/mm)", 100.0)
    
    return t1, t2, t3, l1, l2, l3


def main():
    parser = argparse.ArgumentParser(
        description="AETHERIS - Forward Kinematics 2D Math Validator",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Example usages:
  python python_fk_validator.py --t1 45 --t2 45 --t3 45
  python python_fk_validator.py --t1 30 --t2 90 --t3 90 --l1 150 --l2 120 --l3 100
        """
    )
    parser.add_argument("--t1", type=float, help="Joint 1 relative angle in degrees")
    parser.add_argument("--t2", type=float, help="Joint 2 relative angle in degrees")
    parser.add_argument("--t3", type=float, help="Joint 3 relative angle in degrees")
    parser.add_argument("--l1", type=float, default=150.0, help="Link 1 length (default: 150.0)")
    parser.add_argument("--l2", type=float, default=120.0, help="Link 2 length (default: 120.0)")
    parser.add_argument("--l3", type=float, default=100.0, help="Link 3 length (default: 100.0)")
    parser.add_argument("--interactive", action="store_true", help="Launch interactive entry console")

    args = parser.parse_args()

    # Determine if we run interactively
    # Run interactively if requested or if no angles are supplied
    if args.interactive or (args.t1 is None and args.t2 is None and args.t3 is None):
        t1, t2, t3, l1, l2, l3 = get_interactive_inputs()
    else:
        # Fallbacks for unspecified angles to 45 degrees
        t1 = args.t1 if args.t1 is not None else 45.0
        t2 = args.t2 if args.t2 is not None else 45.0
        t3 = args.t3 if args.t3 is not None else 45.0
        l1, l2, l3 = args.l1, args.l2, args.l3

    # Solve FK
    coords = solve_fk(t1, t2, t3, l1, l2, l3)

    # Print beautiful engineering results
    print("\n" + "=" * 50)
    print("         FORWARD KINEMATICS ANALYSIS REPORT       ")
    print("=" * 50)
    print("SYSTEM CONFIGURATION:")
    print(f"  Joint Angles : theta1 = {t1:6.2f} deg, theta2 = {t2:6.2f} deg, theta3 = {t3:6.2f} deg")
    print(f"  Link Lengths : L1 = {l1:6.1f}px, L2 = {l2:6.1f}px, L3 = {l3:6.1f}px")
    print(f"  Theoretical Reach Max : {l1+l2+l3:5.1f} px")
    print("-" * 50)
    
    # Exact requested output formatting style
    print("Forward Kinematics Results\n")
    
    print("Joint 1:")
    print(f"({coords['joint1'][0]:.2f}, {coords['joint1'][1]:.2f})\n")
    
    print("Joint 2:")
    print(f"({coords['joint2'][0]:.2f}, {coords['joint2'][1]:.2f})\n")
    
    print("End Effector:")
    print(f"({coords['end_effector'][0]:.2f}, {coords['end_effector'][1]:.2f})")
    print("=" * 50 + "\n")


if __name__ == "__main__":
    main()
