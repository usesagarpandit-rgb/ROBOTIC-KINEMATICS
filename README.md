# RoboArm Simulator

A real-time 2D robotic arm forward kinematics simulator with an interactive web-based interface. Control a multi-joint robot arm in a 2D plane, visualize joint positions, and solve forward kinematics equations in real-time.

## Features

- **Interactive Robot Arm Control**: Adjust joint angles using sliders or numerical inputs
- **Real-Time Forward Kinematics**: Live calculation of end-effector position (X, Y coordinates)
- **Reach Visualization**: Visual indicator showing reach utilization and maximum reach distance
- **Obstacle Manager**: Define and manage obstacles in the workspace
- **Trace Recording**: Record and visualize the path traced by the end-effector
- **Telemetry Dashboard**: Real-time display of joint angles, positions, and measurements
- **Modern UI**: Enterprise-level dashboard design with light/dark theme support
- **Responsive Layout**: Optimized for various screen sizes

## Project Structure

```
├── index.html              # Main HTML structure and DOM layout
├── app.js                  # Canvas rendering and animation loop
├── robotArm.js             # Robot arm object and joint management
├── forwardKinematics.js    # Mathematical calculations for FK
├── telemetryManager.js     # Real-time telemetry data management
├── traceManager.js         # End-effector path trace recording
├── obstacleManager.js      # Obstacle creation and collision detection
├── styles.css              # Complete UI/UX styling with dark theme
├── python_fk_validator.py  # Python validation utility for FK equations
└── README.md               # This file
```

## Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- Python 3.x (optional, for FK validation utility)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd lab-robotic
   ```

2. **No dependencies to install** - This project uses vanilla HTML/CSS/JavaScript with no build process or external dependencies.

### Running the Application

1. **Open in Browser**
   - Simply open `index.html` in your web browser, or
   - Use a local server for best results:
     ```bash
     # Using Python 3
     python -m http.server 8000
     
     # Or using Python 2
     python -m SimpleHTTPServer 8000
     
     # Or using Node.js (if installed)
     npx serve
     ```

2. **Access the Application**
   - If using local server: Open `http://localhost:8000` in your browser
   - If opening directly: Double-click `index.html`

## Usage Guide

### Controlling the Robot Arm

1. **Joint Control Panel (Left Sidebar)**
   - Use sliders to adjust each joint angle
   - Or enter precise angle values in text inputs
   - Click "Reset" to return all joints to home position

2. **Canvas Viewport (Center)**
   - View the robot arm in real-time
   - See the current end-effector position with cross-hairs
   - Observe any defined obstacles

3. **Real-Time Metrics (Right Sidebar)**
   - **X Position**: Current end-effector X coordinate
   - **Y Position**: Current end-effector Y coordinate
   - **Reach**: Current distance from origin to end-effector
   - **Max Reach**: Maximum possible reach distance

4. **FK Equations Panel**
   - Real-time forward kinematics equations
   - Shows mathematical calculations for X, Y, and angle computations

5. **Telemetry Table**
   - Detailed joint data (angles, positions, velocities)
   - Real-time updates as you adjust the arm

### Advanced Features

- **Zoom Controls**: Use zoom buttons to adjust canvas view
- **Pan Controls**: Pan the view for better visibility
- **Trace Toggle**: Record and visualize the end-effector path
- **Dark Theme**: Toggle between light and dark UI themes

## Technical Details

### Architecture

- **Modular Design**: Separate concerns for rendering, mathematics, and UI management
- **Canvas-Based Rendering**: Uses HTML5 Canvas for efficient 2D graphics
- **Real-Time Calculations**: Forward kinematics solved at 60 FPS
- **Responsive Grid Layout**: 3-column responsive layout (left panel | canvas | right sidebar)

### Forward Kinematics

The simulator calculates end-effector position using:
- Cumulative joint angles
- Segment lengths
- Trigonometric functions (cos, sin)

Formula:
```
X = L1*cos(θ1) + L2*cos(θ1+θ2) + L3*cos(θ1+θ2+θ3) + ...
Y = L1*sin(θ1) + L2*sin(θ1+θ2) + L3*sin(θ1+θ2+θ3) + ...
```

### Styling

- **Color Scheme**: 
  - Light mode: Soft blues, professional grays
  - Dark mode: Deep navy, light text
- **Typography**: Inter (UI text) + JetBrains Mono (code/equations)
- **Responsive Breakpoints**: 1200px, 820px, 620px

## Performance

- Lightweight: No external dependencies
- Smooth animations: 60 FPS rendering
- Efficient updates: Only recalculates when joint angles change

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Troubleshooting

### Changes Not Appearing

If CSS changes don't appear in the browser:
1. Hard refresh: Press `Ctrl + Shift + R` (Windows/Linux) or `Cmd + Shift + R` (Mac)
2. Clear browser cache
3. Disable cache in browser DevTools (if open)

### Robot Arm Not Moving

1. Check browser console for JavaScript errors (F12 → Console tab)
2. Ensure `forwardKinematics.js` is loaded
3. Verify joint angle inputs are within valid range (typically 0-360°)

## Development

### File Descriptions

| File | Purpose |
|------|---------|
| `app.js` | Main animation loop, canvas rendering, event handling |
| `robotArm.js` | Robot arm object definition, joint management |
| `forwardKinematics.js` | Mathematical core: FK calculations |
| `telemetryManager.js` | Real-time telemetry data collection and display |
| `traceManager.js` | End-effector path recording and visualization |
| `obstacleManager.js` | Obstacle creation and collision detection |

### Adding New Features

To add new features:
1. **UI Changes**: Modify `index.html` for structure, `styles.css` for styling
2. **Interaction**: Add event listeners in `app.js`
3. **Data**: Manage state in appropriate manager files
4. **Math**: Add calculations to `forwardKinematics.js`

## Validation

A Python utility is included for validating forward kinematics calculations:
```bash
python python_fk_validator.py
```

This helps verify the mathematical accuracy of the simulator.



## Author

sagar pandit

## Support

For issues or questions, please:
1. Check the troubleshooting section above
2. Review browser console for error messages
3. Verify all files are present and paths are correct

---

**Last Updated**: May 2026
