# Nevro Development Plan

## Project Overview
Create a web application for creating flow charts with nodes and arrows, using WebGL for rendering and JSON for data structure.

## Phase 1: Core Foundation
1. **Project Setup**
   - Set up basic HTML structure
   - Initialize WebGL context
   - Create basic CSS styling
   - Set up development environment

2. **JSON Schema Design**
   - Define node structure (id, type, position, dimensions, content)
   - Define arrow structure (id, source, target, style)
   - Define overall flowchart structure

## Phase 2: WebGL Rendering Engine
1. **WebGL Setup**
   - Initialize WebGL context and shaders
   - Create vertex and fragment shaders for shapes
   - Implement basic rendering pipeline

2. **Node Rendering**
   - Rectangle nodes
   - Circle nodes
   - Diamond nodes
   - Custom polygon nodes
   - Text rendering within nodes

3. **Arrow Rendering**
   - Straight lines
   - Curved arrows
   - Arrow heads
   - Connection points calculation

## Phase 3: Core Functionality
1. **JSON Parser**
   - Load JSON flowchart data
   - Validate JSON structure
   - Convert JSON to renderable objects

2. **Viewport Management**
   - Camera controls (pan, zoom)
   - Coordinate system mapping
   - Viewport bounds calculation

3. **Interactive Features**
   - Node selection/highlighting
   - Hover effects
   - Click events

## Phase 4: Advanced Features
1. **Dynamic Loading**
   - Real-time JSON updates
   - File upload/download
   - Multiple flowchart support

2. **Export Features**
   - Export to PNG/SVG
   - JSON export/import
   - Print functionality

## Phase 5: User Interface
1. **Control Panel**
   - Zoom controls
   - Pan controls
   - File operations
   - View options

2. **Mobile Responsiveness**
   - Touch controls
   - Responsive layout
   - Mobile-optimized interactions

## Technical Architecture
- **Frontend**: HTML5 Canvas with WebGL
- **Data Format**: JSON
- **Rendering**: Custom WebGL shaders
- **Interaction**: Mouse/touch event handling
- **File Structure**:
  - `index.html` - Main application
  - `js/main.js` - Application entry point
  - `js/webgl.js` - WebGL rendering engine
  - `js/parser.js` - JSON parsing and validation
  - `js/nodes.js` - Node rendering logic
  - `js/arrows.js` - Arrow rendering logic
  - `css/style.css` - Application styling
  - `data/` - Sample JSON files

## Success Criteria
- Load and render flowcharts from JSON files
- Support multiple node shapes (rectangle, circle, diamond)
- Render arrows connecting nodes
- Interactive navigation (pan, zoom)
- Clean, responsive user interface
- Cross-browser compatibility