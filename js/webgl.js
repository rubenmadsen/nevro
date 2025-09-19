class WebGLRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

        if (!this.gl) {
            throw new Error('WebGL not supported');
        }

        this.programs = {};
        this.buffers = {};
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1,
            width: canvas.width,
            height: canvas.height
        };

        this.initShaders();
        this.setupGL();
    }

    initShaders() {
        const vertexShaderSource = `
            attribute vec2 a_position;
            attribute vec3 a_color;

            uniform vec2 u_resolution;
            uniform vec2 u_translation;
            uniform float u_zoom;

            varying vec3 v_color;

            void main() {
                vec2 position = (a_position + u_translation) * u_zoom;
                vec2 zeroToOne = position / u_resolution;
                vec2 zeroToTwo = zeroToOne * 2.0;
                vec2 clipSpace = zeroToTwo - 1.0;

                gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
                v_color = a_color;
            }
        `;

        const fragmentShaderSource = `
            precision mediump float;

            varying vec3 v_color;

            void main() {
                gl_FragColor = vec4(v_color, 1.0);
            }
        `;

        const vertexShader = this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource);
        const fragmentShader = this.createShader(this.gl.FRAGMENT_SHADER, fragmentShaderSource);

        this.programs.main = this.createProgram(vertexShader, fragmentShader);

        this.gl.useProgram(this.programs.main);

        this.locations = {
            position: this.gl.getAttribLocation(this.programs.main, 'a_position'),
            color: this.gl.getAttribLocation(this.programs.main, 'a_color'),
            resolution: this.gl.getUniformLocation(this.programs.main, 'u_resolution'),
            translation: this.gl.getUniformLocation(this.programs.main, 'u_translation'),
            zoom: this.gl.getUniformLocation(this.programs.main, 'u_zoom')
        };

        this.gl.enableVertexAttribArray(this.locations.position);
        this.gl.enableVertexAttribArray(this.locations.color);
    }

    createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);

        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            console.error('Shader compilation error:', this.gl.getShaderInfoLog(shader));
            this.gl.deleteShader(shader);
            return null;
        }

        return shader;
    }

    createProgram(vertexShader, fragmentShader) {
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vertexShader);
        this.gl.attachShader(program, fragmentShader);
        this.gl.linkProgram(program);

        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            console.error('Program linking error:', this.gl.getProgramInfoLog(program));
            this.gl.deleteProgram(program);
            return null;
        }

        return program;
    }

    setupGL() {
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        this.gl.clearColor(0.94, 0.94, 0.94, 1.0);
        this.gl.enable(this.gl.BLEND);
        this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
    }

    resize() {
        const displayWidth = this.canvas.clientWidth;
        const displayHeight = this.canvas.clientHeight;

        if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
            this.canvas.width = displayWidth;
            this.canvas.height = displayHeight;
            this.camera.width = displayWidth;
            this.camera.height = displayHeight;
            this.gl.viewport(0, 0, displayWidth, displayHeight);
        }
    }

    clear() {
        this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    }

    setUniforms() {
        this.gl.uniform2f(this.locations.resolution, this.canvas.width, this.canvas.height);
        this.gl.uniform2f(this.locations.translation, this.camera.x, this.camera.y);
        this.gl.uniform1f(this.locations.zoom, this.camera.zoom);
    }

    drawTriangles(vertices, colors) {
        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(vertices), this.gl.STATIC_DRAW);
        this.gl.vertexAttribPointer(this.locations.position, 2, this.gl.FLOAT, false, 0, 0);

        const colorBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, colorBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(colors), this.gl.STATIC_DRAW);
        this.gl.vertexAttribPointer(this.locations.color, 3, this.gl.FLOAT, false, 0, 0);

        this.gl.drawArrays(this.gl.TRIANGLES, 0, vertices.length / 2);

        this.gl.deleteBuffer(positionBuffer);
        this.gl.deleteBuffer(colorBuffer);
    }

    drawLines(vertices, colors) {
        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(vertices), this.gl.STATIC_DRAW);
        this.gl.vertexAttribPointer(this.locations.position, 2, this.gl.FLOAT, false, 0, 0);

        const colorBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, colorBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(colors), this.gl.STATIC_DRAW);
        this.gl.vertexAttribPointer(this.locations.color, 3, this.gl.FLOAT, false, 0, 0);

        this.gl.drawArrays(this.gl.LINES, 0, vertices.length / 2);

        this.gl.deleteBuffer(positionBuffer);
        this.gl.deleteBuffer(colorBuffer);
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? [
            parseInt(result[1], 16) / 255,
            parseInt(result[2], 16) / 255,
            parseInt(result[3], 16) / 255
        ] : [1, 1, 1];
    }

    render(flowchartData) {
        this.resize();
        this.clear();
        this.setUniforms();

        this.drawGrid();

        if (flowchartData && flowchartData.flowchart) {
            const { nodes, arrows } = flowchartData.flowchart;

            if (arrows) {
                arrows.forEach(arrow => this.renderArrow(arrow, nodes));
            }

            if (nodes) {
                nodes.forEach(node => this.renderNode(node));
            }

            this.renderTextOverlays();
        }
    }

    drawGrid() {
        const gridSize = 20;
        const startX = Math.floor(-this.camera.x / this.camera.zoom / gridSize) * gridSize;
        const startY = Math.floor(-this.camera.y / this.camera.zoom / gridSize) * gridSize;
        const endX = startX + (this.canvas.width / this.camera.zoom) + gridSize;
        const endY = startY + (this.canvas.height / this.camera.zoom) + gridSize;

        const vertices = [];
        const colors = [];
        const gridColor = [0.8, 0.8, 0.8];

        for (let x = startX; x <= endX; x += gridSize) {
            vertices.push(x, startY, x, endY);
            colors.push(...gridColor, ...gridColor);
        }

        for (let y = startY; y <= endY; y += gridSize) {
            vertices.push(startX, y, endX, y);
            colors.push(...gridColor, ...gridColor);
        }

        this.drawLines(vertices, colors);
    }

    renderNode(node) {
        const { position, dimensions, type, style, content } = node;
        const color = this.hexToRgb(style.fillColor);
        const shadowColor = [0.7, 0.7, 0.7];

        const shadowOffset = 3;
        switch (type) {
            case 'rectangle':
                this.drawRectangle(position.x + shadowOffset, position.y + shadowOffset, dimensions.width, dimensions.height, shadowColor);
                this.drawRectangle(position.x, position.y, dimensions.width, dimensions.height, color);
                break;
            case 'circle':
                this.drawCircle(position.x + dimensions.width/2 + shadowOffset, position.y + dimensions.height/2 + shadowOffset, dimensions.width/2, shadowColor);
                this.drawCircle(position.x + dimensions.width/2, position.y + dimensions.height/2, dimensions.width/2, color);
                break;
            case 'diamond':
                this.drawDiamond(position.x + shadowOffset, position.y + shadowOffset, dimensions.width, dimensions.height, shadowColor);
                this.drawDiamond(position.x, position.y, dimensions.width, dimensions.height, color);
                break;
        }

        this.drawNodeText(content, position.x + dimensions.width/2, position.y + dimensions.height/2, style.textColor);
    }

    renderArrow(arrow, nodes) {
        const sourceNode = nodes.find(n => n.id === arrow.source);
        const targetNode = nodes.find(n => n.id === arrow.target);

        if (!sourceNode || !targetNode) return;

        const color = this.hexToRgb(arrow.style.color);
        this.drawArrow(sourceNode, targetNode, color);
    }

    drawRectangle(x, y, width, height, color) {
        const vertices = [
            x, y,
            x + width, y,
            x, y + height,
            x + width, y,
            x + width, y + height,
            x, y + height
        ];

        const colors = [];
        for (let i = 0; i < 6; i++) {
            colors.push(...color);
        }

        this.drawTriangles(vertices, colors);
    }

    drawCircle(centerX, centerY, radius, color) {
        const segments = 32;
        const vertices = [];
        const colors = [];

        for (let i = 0; i < segments; i++) {
            const angle1 = (i / segments) * Math.PI * 2;
            const angle2 = ((i + 1) / segments) * Math.PI * 2;

            vertices.push(centerX, centerY);
            vertices.push(centerX + Math.cos(angle1) * radius, centerY + Math.sin(angle1) * radius);
            vertices.push(centerX + Math.cos(angle2) * radius, centerY + Math.sin(angle2) * radius);

            colors.push(...color, ...color, ...color);
        }

        this.drawTriangles(vertices, colors);
    }

    drawDiamond(x, y, width, height, color) {
        const centerX = x + width / 2;
        const centerY = y + height / 2;

        const vertices = [
            centerX, y,
            x + width, centerY,
            centerX, y + height,
            centerX, y,
            centerX, y + height,
            x, centerY
        ];

        const colors = [];
        for (let i = 0; i < 6; i++) {
            colors.push(...color);
        }

        this.drawTriangles(vertices, colors);
    }

    drawArrow(sourceNode, targetNode, color) {
        const sourceCenter = {
            x: sourceNode.position.x + sourceNode.dimensions.width / 2,
            y: sourceNode.position.y + sourceNode.dimensions.height / 2
        };

        const targetCenter = {
            x: targetNode.position.x + targetNode.dimensions.width / 2,
            y: targetNode.position.y + targetNode.dimensions.height / 2
        };

        const vertices = [
            sourceCenter.x, sourceCenter.y,
            targetCenter.x, targetCenter.y
        ];

        const colors = [...color, ...color];

        this.drawLines(vertices, colors);

        const angle = Math.atan2(targetCenter.y - sourceCenter.y, targetCenter.x - sourceCenter.x);
        const arrowLength = 15;
        const arrowAngle = Math.PI / 6;

        const arrowVertices = [
            targetCenter.x, targetCenter.y,
            targetCenter.x - arrowLength * Math.cos(angle - arrowAngle), targetCenter.y - arrowLength * Math.sin(angle - arrowAngle),
            targetCenter.x, targetCenter.y,
            targetCenter.x - arrowLength * Math.cos(angle + arrowAngle), targetCenter.y - arrowLength * Math.sin(angle + arrowAngle)
        ];

        const arrowColors = [...color, ...color, ...color, ...color];
        this.drawLines(arrowVertices, arrowColors);
    }

    setCamera(x, y, zoom) {
        this.camera.x = x;
        this.camera.y = y;
        this.camera.zoom = zoom;
    }

    screenToWorld(screenX, screenY) {
        return {
            x: (screenX - this.camera.x) / this.camera.zoom,
            y: (screenY - this.camera.y) / this.camera.zoom
        };
    }

    worldToScreen(worldX, worldY) {
        return {
            x: worldX * this.camera.zoom + this.camera.x,
            y: worldY * this.camera.zoom + this.camera.y
        };
    }

    drawNodeText(text, x, y, color) {
        this.textOverlays = this.textOverlays || [];
        this.textOverlays.push({
            text,
            x,
            y,
            color
        });
    }

    renderTextOverlays() {
        if (!this.textOverlays || this.textOverlays.length === 0) return;

        const ctx = this.canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        this.textOverlays.forEach(overlay => {
            const screenPos = this.worldToScreen(overlay.x, overlay.y);
            ctx.font = `${Math.max(12, 14 * this.camera.zoom)}px Arial`;
            ctx.fillStyle = overlay.color;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(overlay.text, screenPos.x, screenPos.y);
        });

        this.textOverlays = [];
    }
}