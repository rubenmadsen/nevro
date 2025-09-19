class Canvas2DRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1,
            width: canvas.width,
            height: canvas.height
        };
    }

    resize() {
        const displayWidth = this.canvas.clientWidth;
        const displayHeight = this.canvas.clientHeight;

        if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
            this.canvas.width = displayWidth;
            this.canvas.height = displayHeight;
            this.camera.width = displayWidth;
            this.camera.height = displayHeight;
        }
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.fillStyle = '#f0f0f0';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawGrid();
    }

    drawGrid() {
        const gridSize = 20;
        const startX = Math.floor(-this.camera.x / this.camera.zoom / gridSize) * gridSize;
        const startY = Math.floor(-this.camera.y / this.camera.zoom / gridSize) * gridSize;
        const endX = startX + (this.canvas.width / this.camera.zoom) + gridSize;
        const endY = startY + (this.canvas.height / this.camera.zoom) + gridSize;

        this.ctx.save();
        this.ctx.translate(this.camera.x, this.camera.y);
        this.ctx.scale(this.camera.zoom, this.camera.zoom);

        this.ctx.strokeStyle = '#cccccc';
        this.ctx.lineWidth = 0.5 / this.camera.zoom;
        this.ctx.beginPath();

        for (let x = startX; x <= endX; x += gridSize) {
            this.ctx.moveTo(x, startY);
            this.ctx.lineTo(x, endY);
        }

        for (let y = startY; y <= endY; y += gridSize) {
            this.ctx.moveTo(startX, y);
            this.ctx.lineTo(endX, y);
        }

        this.ctx.stroke();
        this.ctx.restore();
    }

    setCamera(x, y, zoom) {
        this.camera.x = x;
        this.camera.y = y;
        this.camera.zoom = zoom;
    }

    render(flowchartData) {
        this.resize();
        this.clear();

        this.ctx.save();
        this.ctx.translate(this.camera.x, this.camera.y);
        this.ctx.scale(this.camera.zoom, this.camera.zoom);

        if (flowchartData && flowchartData.flowchart) {
            const { nodes, arrows } = flowchartData.flowchart;

            if (arrows) {
                arrows.forEach(arrow => this.renderArrow(arrow, nodes));
            }

            if (nodes) {
                nodes.forEach(node => this.renderNode(node));
            }
        }

        this.ctx.restore();
    }

    renderNode(node) {
        const { position, dimensions, type, content, style } = node;

        this.ctx.save();
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = 8;
        this.ctx.shadowOffsetX = 4;
        this.ctx.shadowOffsetY = 4;

        this.ctx.fillStyle = style.fillColor;
        this.ctx.strokeStyle = style.borderColor;
        this.ctx.lineWidth = 2;

        switch (type) {
            case 'rectangle':
                this.drawRectangle(position.x, position.y, dimensions.width, dimensions.height);
                break;
            case 'circle':
                this.drawCircle(position.x + dimensions.width/2, position.y + dimensions.height/2, dimensions.width/2);
                break;
            case 'diamond':
                this.drawDiamond(position.x, position.y, dimensions.width, dimensions.height);
                break;
        }

        this.ctx.restore();

        this.drawText(content, position.x + dimensions.width/2, position.y + dimensions.height/2, style.textColor);
    }

    drawRectangle(x, y, width, height) {
        this.ctx.fillRect(x, y, width, height);
        this.ctx.strokeRect(x, y, width, height);
    }

    drawCircle(centerX, centerY, radius) {
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
    }

    drawDiamond(x, y, width, height) {
        const centerX = x + width / 2;
        const centerY = y + height / 2;

        this.ctx.beginPath();
        this.ctx.moveTo(centerX, y);
        this.ctx.lineTo(x + width, centerY);
        this.ctx.lineTo(centerX, y + height);
        this.ctx.lineTo(x, centerY);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
    }

    drawText(text, x, y, color) {
        this.ctx.fillStyle = color;
        this.ctx.font = '14px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, x, y);
    }

    renderArrow(arrow, nodes) {
        const sourceNode = nodes.find(n => n.id === arrow.source);
        const targetNode = nodes.find(n => n.id === arrow.target);

        if (!sourceNode || !targetNode) return;

        const sourcePoint = this.getConnectionPoint(sourceNode, targetNode);
        const targetPoint = this.getConnectionPoint(targetNode, sourceNode);

        this.ctx.strokeStyle = arrow.style.color;
        this.ctx.lineWidth = arrow.style.width;

        this.ctx.beginPath();
        this.ctx.moveTo(sourcePoint.x, sourcePoint.y);
        this.ctx.lineTo(targetPoint.x, targetPoint.y);
        this.ctx.stroke();

        this.drawArrowHead(sourcePoint, targetPoint, arrow.style.color, arrow.style.width);

        if (arrow.label) {
            const midX = (sourcePoint.x + targetPoint.x) / 2;
            const midY = (sourcePoint.y + targetPoint.y) / 2;
            this.drawText(arrow.label, midX, midY - 15, arrow.style.color);
        }
    }

    getConnectionPoint(fromNode, toNode) {
        const fromCenter = {
            x: fromNode.position.x + fromNode.dimensions.width / 2,
            y: fromNode.position.y + fromNode.dimensions.height / 2
        };
        const toCenter = {
            x: toNode.position.x + toNode.dimensions.width / 2,
            y: toNode.position.y + toNode.dimensions.height / 2
        };

        return fromCenter;
    }

    drawArrowHead(start, end, color, lineWidth) {
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const arrowLength = 12 + lineWidth * 2;
        const arrowAngle = Math.PI / 6;

        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;

        this.ctx.beginPath();
        this.ctx.moveTo(end.x, end.y);
        this.ctx.lineTo(
            end.x - arrowLength * Math.cos(angle - arrowAngle),
            end.y - arrowLength * Math.sin(angle - arrowAngle)
        );
        this.ctx.moveTo(end.x, end.y);
        this.ctx.lineTo(
            end.x - arrowLength * Math.cos(angle + arrowAngle),
            end.y - arrowLength * Math.sin(angle + arrowAngle)
        );
        this.ctx.stroke();
    }

    hexToRgb(hex) {
        return hex;
    }
}