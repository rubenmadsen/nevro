class NevroApp {
    constructor() {
        this.canvas = document.getElementById('flowchartCanvas');
        this.webglRenderer = null;
        this.nodeRenderer = null;
        this.arrowRenderer = null;
        this.parser = new FlowchartParser();
        this.flowchartData = null;

        this.isDragging = false;
        this.isDraggingNode = false;
        this.draggedNode = null;
        this.lastMousePos = { x: 0, y: 0 };
        this.zoomLevel = 1;
        this.panOffset = { x: 0, y: 0 };

        this.init();
    }

    init() {
        try {
            try {
                this.webglRenderer = new WebGLRenderer(this.canvas);
                this.renderer = this.webglRenderer;
                this.nodeRenderer = new NodeRenderer(this.webglRenderer);
                this.arrowRenderer = new ArrowRenderer(this.webglRenderer, this.nodeRenderer);
                this.updateStatus('Using WebGL renderer', 'success');
            } catch (webglError) {
                console.warn('WebGL failed, falling back to Canvas 2D:', webglError.message);
                this.renderer = new Canvas2DRenderer(this.canvas);
                this.webglRenderer = this.renderer;
                this.nodeRenderer = null;
                this.arrowRenderer = null;
                this.updateStatus('Using Canvas 2D renderer (WebGL unavailable)', 'success');
            }

            this.setupEventListeners();
            this.loadDefaultFlowchart();
        } catch (error) {
            this.updateStatus(`Initialization failed: ${error.message}`, 'error');
        }
    }

    setupEventListeners() {
        document.getElementById('loadFile').addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });

        document.getElementById('fileInput').addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.loadFlowchartFromFile(e.target.files[0]);
            }
        });

        document.getElementById('zoomIn').addEventListener('click', () => {
            this.zoom(1.2);
        });

        document.getElementById('zoomOut').addEventListener('click', () => {
            this.zoom(0.8);
        });

        document.getElementById('resetView').addEventListener('click', () => {
            this.resetView();
        });

        this.canvas.addEventListener('mousedown', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            if (e.button === 2) {
                e.preventDefault();
                this.isDragging = true;
                this.canvas.style.cursor = 'grabbing';
                return;
            } else if (e.button === 0) {
                const worldPos = this.screenToWorld(mouseX, mouseY);
                const hitNode = this.getNodeAtPosition(worldPos.x, worldPos.y);

                if (hitNode) {
                    this.isDraggingNode = true;
                    this.draggedNode = hitNode;
                    this.canvas.style.cursor = 'move';
                }
            }

            this.lastMousePos = { x: e.clientX, y: e.clientY };
        });

        document.addEventListener('mousemove', (e) => {
            if (this.isDraggingNode && this.draggedNode) {
                const deltaX = (e.clientX - this.lastMousePos.x) / this.zoomLevel;
                const deltaY = (e.clientY - this.lastMousePos.y) / this.zoomLevel;

                this.draggedNode.position.x += deltaX;
                this.draggedNode.position.y += deltaY;

                this.lastMousePos = { x: e.clientX, y: e.clientY };
                this.render();
            } else if (this.isDragging) {
                const deltaX = e.clientX - this.lastMousePos.x;
                const deltaY = e.clientY - this.lastMousePos.y;

                this.panOffset.x += deltaX;
                this.panOffset.y += deltaY;

                this.lastMousePos = { x: e.clientX, y: e.clientY };
                this.updateCamera();
                this.render();
            }
        });

        document.addEventListener('mouseup', () => {
            this.isDragging = false;
            this.isDraggingNode = false;
            this.draggedNode = null;
            this.canvas.style.cursor = 'grab';
        });

        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
            this.zoom(zoomFactor);
        });

        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        window.addEventListener('resize', () => {
            this.render();
        });
    }

    async loadDefaultFlowchart() {
        try {
            const response = await fetch('data/sample-flowchart.json');
            if (!response.ok) {
                throw new Error(`Failed to load default flowchart: ${response.statusText}`);
            }
            const text = await response.text();
            this.flowchartData = this.parser.parseJSON(text);
            this.fitToView();
            this.render();
            this.updateStatus('Default flowchart loaded', 'success');
        } catch (error) {
            this.updateStatus(`Failed to load default flowchart: ${error.message}`, 'error');
        }
    }

    async loadFlowchartFromFile(file) {
        try {
            this.updateStatus('Loading flowchart...', 'loading');
            this.flowchartData = await this.parser.loadFromFile(file);
            this.fitToView();
            this.render();
            this.updateStatus(`Loaded: ${file.name}`, 'success');
        } catch (error) {
            this.updateStatus(`Load failed: ${error.message}`, 'error');
        }
    }

    zoom(factor) {
        this.zoomLevel *= factor;
        this.zoomLevel = Math.max(0.1, Math.min(5, this.zoomLevel));
        this.updateCamera();
        this.render();
        this.updateZoomDisplay();
    }

    resetView() {
        this.zoomLevel = 1;
        this.panOffset = { x: 0, y: 0 };
        this.fitToView();
        this.render();
        this.updateZoomDisplay();
    }

    fitToView() {
        if (!this.flowchartData) return;

        const bounds = this.parser.getBoundingBox(this.flowchartData);
        const canvasWidth = this.canvas.width;
        const canvasHeight = this.canvas.height;

        const contentWidth = bounds.maxX - bounds.minX;
        const contentHeight = bounds.maxY - bounds.minY;

        const scaleX = canvasWidth / contentWidth;
        const scaleY = canvasHeight / contentHeight;
        this.zoomLevel = Math.min(scaleX, scaleY) * 0.8;

        this.panOffset.x = (canvasWidth - contentWidth * this.zoomLevel) / 2 - bounds.minX * this.zoomLevel;
        this.panOffset.y = (canvasHeight - contentHeight * this.zoomLevel) / 2 - bounds.minY * this.zoomLevel;

        this.updateCamera();
        this.updateZoomDisplay();
    }

    updateCamera() {
        if (this.renderer) {
            this.renderer.setCamera(-this.panOffset.x, -this.panOffset.y, this.zoomLevel);
        }
    }

    render() {
        if (this.renderer && this.flowchartData) {
            this.renderer.render(this.flowchartData);
        }
    }

    updateStatus(message, type = '') {
        const statusElement = document.getElementById('statusText');
        statusElement.textContent = message;
        statusElement.className = type;
    }

    updateZoomDisplay() {
        const zoomElement = document.getElementById('zoomLevel');
        zoomElement.textContent = `Zoom: ${Math.round(this.zoomLevel * 100)}%`;
    }

    exportFlowchart() {
        if (this.flowchartData) {
            const jsonString = this.parser.exportToJSON(this.flowchartData);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = 'flowchart.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.updateStatus('Flowchart exported', 'success');
        }
    }

    getFlowchartInfo() {
        if (!this.flowchartData) return null;

        const { nodes, arrows } = this.flowchartData.flowchart;
        return {
            nodeCount: nodes ? nodes.length : 0,
            arrowCount: arrows ? arrows.length : 0,
            title: this.flowchartData.flowchart.title || 'Untitled'
        };
    }

    screenToWorld(screenX, screenY) {
        return {
            x: (screenX + this.panOffset.x) / this.zoomLevel,
            y: (screenY + this.panOffset.y) / this.zoomLevel
        };
    }

    getNodeAtPosition(worldX, worldY) {
        if (!this.flowchartData || !this.flowchartData.flowchart.nodes) return null;

        for (let i = this.flowchartData.flowchart.nodes.length - 1; i >= 0; i--) {
            const node = this.flowchartData.flowchart.nodes[i];
            if (this.isPointInNode(worldX, worldY, node)) {
                return node;
            }
        }
        return null;
    }

    isPointInNode(x, y, node) {
        const { position, dimensions, type } = node;

        switch (type) {
            case 'rectangle':
                return x >= position.x && x <= position.x + dimensions.width &&
                       y >= position.y && y <= position.y + dimensions.height;

            case 'circle':
                const centerX = position.x + dimensions.width / 2;
                const centerY = position.y + dimensions.height / 2;
                const radius = Math.min(dimensions.width, dimensions.height) / 2;
                const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
                return distance <= radius;

            case 'diamond':
                const diamondCenterX = position.x + dimensions.width / 2;
                const diamondCenterY = position.y + dimensions.height / 2;
                const relX = Math.abs(x - diamondCenterX) / (dimensions.width / 2);
                const relY = Math.abs(y - diamondCenterY) / (dimensions.height / 2);
                return relX + relY <= 1;

            default:
                return false;
        }
    }
}

let app;

document.addEventListener('DOMContentLoaded', () => {
    try {
        app = new NevroApp();
    } catch (error) {
        console.error('Failed to initialize Nevro app:', error);
        document.getElementById('statusText').textContent = `Initialization failed: ${error.message}`;
        document.getElementById('statusText').className = 'error';
    }
});

document.addEventListener('keydown', (e) => {
    if (app) {
        switch (e.key) {
            case '+':
            case '=':
                app.zoom(1.2);
                break;
            case '-':
                app.zoom(0.8);
                break;
            case '0':
                app.resetView();
                break;
        }
    }
});