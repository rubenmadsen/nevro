class ArrowRenderer {
    constructor(webglRenderer, nodeRenderer) {
        this.renderer = webglRenderer;
        this.nodeRenderer = nodeRenderer;
        this.gl = webglRenderer.gl;
    }

    renderArrow(arrow, nodes) {
        const sourceNode = nodes.find(n => n.id === arrow.source);
        const targetNode = nodes.find(n => n.id === arrow.target);

        if (!sourceNode || !targetNode) {
            console.warn(`Arrow ${arrow.id}: Missing source or target node`);
            return;
        }

        const color = this.renderer.hexToRgb(arrow.style.color);
        const lineWidth = arrow.style.width || 2;

        this.drawArrowLine(sourceNode, targetNode, color, lineWidth);
    }

    drawArrowLine(sourceNode, targetNode, color, lineWidth) {
        const sourceBounds = this.nodeRenderer.getNodeBounds(sourceNode);
        const targetBounds = this.nodeRenderer.getNodeBounds(targetNode);

        const sourcePoint = this.nodeRenderer.getConnectionPoint(sourceNode, targetBounds.centerX, targetBounds.centerY);
        const targetPoint = this.nodeRenderer.getConnectionPoint(targetNode, sourceBounds.centerX, sourceBounds.centerY);

        this.drawLine(sourcePoint, targetPoint, color, lineWidth);
        this.drawArrowHead(sourcePoint, targetPoint, color, lineWidth);
    }

    drawLine(start, end, color, lineWidth) {
        const vertices = [
            start.x, start.y,
            end.x, end.y
        ];

        const colors = [...color, ...color];

        this.gl.lineWidth(lineWidth);
        this.renderer.drawLines(vertices, colors);
    }

    drawArrowHead(start, end, color, lineWidth) {
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const arrowLength = 12 + lineWidth * 2;
        const arrowAngle = Math.PI / 6;

        const arrowPoint1 = {
            x: end.x - arrowLength * Math.cos(angle - arrowAngle),
            y: end.y - arrowLength * Math.sin(angle - arrowAngle)
        };

        const arrowPoint2 = {
            x: end.x - arrowLength * Math.cos(angle + arrowAngle),
            y: end.y - arrowLength * Math.sin(angle + arrowAngle)
        };

        const arrowVertices = [
            end.x, end.y,
            arrowPoint1.x, arrowPoint1.y,
            end.x, end.y,
            arrowPoint2.x, arrowPoint2.y
        ];

        const arrowColors = [...color, ...color, ...color, ...color];

        this.gl.lineWidth(lineWidth);
        this.renderer.drawLines(arrowVertices, arrowColors);
    }

    drawCurvedArrow(start, end, controlPoint, color, lineWidth) {
        const segments = 20;
        const vertices = [];
        const colors = [];

        for (let i = 0; i < segments; i++) {
            const t1 = i / segments;
            const t2 = (i + 1) / segments;

            const point1 = this.quadraticBezier(start, controlPoint, end, t1);
            const point2 = this.quadraticBezier(start, controlPoint, end, t2);

            vertices.push(point1.x, point1.y, point2.x, point2.y);
            colors.push(...color, ...color);
        }

        this.gl.lineWidth(lineWidth);
        this.renderer.drawLines(vertices, colors);

        const lastPoint = this.quadraticBezier(start, controlPoint, end, 0.9);
        this.drawArrowHead(lastPoint, end, color, lineWidth);
    }

    quadraticBezier(start, control, end, t) {
        const x = (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * control.x + t * t * end.x;
        const y = (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * control.y + t * t * end.y;
        return { x, y };
    }

    calculateControlPoint(start, end, offset = 50) {
        const midX = (start.x + end.x) / 2;
        const midY = (start.y + end.y) / 2;

        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.sqrt(dx * dx + dy * dy);

        const normalX = -dy / length;
        const normalY = dx / length;

        return {
            x: midX + normalX * offset,
            y: midY + normalY * offset
        };
    }

    renderArrowWithLabel(arrow, nodes) {
        this.renderArrow(arrow, nodes);

        if (arrow.label) {
            const sourceNode = nodes.find(n => n.id === arrow.source);
            const targetNode = nodes.find(n => n.id === arrow.target);

            if (sourceNode && targetNode) {
                const sourceBounds = this.nodeRenderer.getNodeBounds(sourceNode);
                const targetBounds = this.nodeRenderer.getNodeBounds(targetNode);

                const midX = (sourceBounds.centerX + targetBounds.centerX) / 2;
                const midY = (sourceBounds.centerY + targetBounds.centerY) / 2;

                this.drawLabel(arrow.label, midX, midY, arrow.style.color);
            }
        }
    }

    drawLabel(text, x, y, color) {
        const canvas2d = document.createElement('canvas');
        const ctx = canvas2d.getContext('2d');
        canvas2d.width = 200;
        canvas2d.height = 50;

        ctx.font = '14px Arial';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, canvas2d.width / 2, canvas2d.height / 2);

        const labelVertices = [
            x - 25, y - 10,
            x + 25, y - 10,
            x - 25, y + 10,
            x + 25, y - 10,
            x + 25, y + 10,
            x - 25, y + 10
        ];

        const rgbColor = this.renderer.hexToRgb(color);
        const labelColors = [];
        for (let i = 0; i < 6; i++) {
            labelColors.push(...rgbColor);
        }

        this.renderer.drawTriangles(labelVertices, labelColors);
    }
}