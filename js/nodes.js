class NodeRenderer {
    constructor(webglRenderer) {
        this.renderer = webglRenderer;
        this.gl = webglRenderer.gl;
    }

    renderNode(node) {
        const { position, dimensions, type, style } = node;
        const fillColor = this.renderer.hexToRgb(style.fillColor);
        const borderColor = this.renderer.hexToRgb(style.borderColor);

        switch (type) {
            case 'rectangle':
                this.drawRectangleNode(position, dimensions, fillColor, borderColor);
                break;
            case 'circle':
                this.drawCircleNode(position, dimensions, fillColor, borderColor);
                break;
            case 'diamond':
                this.drawDiamondNode(position, dimensions, fillColor, borderColor);
                break;
            default:
                this.drawRectangleNode(position, dimensions, fillColor, borderColor);
        }
    }

    drawRectangleNode(position, dimensions, fillColor, borderColor) {
        const { x, y } = position;
        const { width, height } = dimensions;

        const fillVertices = [
            x, y,
            x + width, y,
            x, y + height,
            x + width, y,
            x + width, y + height,
            x, y + height
        ];

        const fillColors = [];
        for (let i = 0; i < 6; i++) {
            fillColors.push(...fillColor);
        }

        this.renderer.drawTriangles(fillVertices, fillColors);

        const borderVertices = [
            x, y, x + width, y,
            x + width, y, x + width, y + height,
            x + width, y + height, x, y + height,
            x, y + height, x, y
        ];

        const borderColors = [];
        for (let i = 0; i < 8; i++) {
            borderColors.push(...borderColor);
        }

        this.renderer.drawLines(borderVertices, borderColors);
    }

    drawCircleNode(position, dimensions, fillColor, borderColor) {
        const centerX = position.x + dimensions.width / 2;
        const centerY = position.y + dimensions.height / 2;
        const radius = Math.min(dimensions.width, dimensions.height) / 2;

        const segments = 32;
        const fillVertices = [];
        const fillColors = [];

        for (let i = 0; i < segments; i++) {
            const angle1 = (i / segments) * Math.PI * 2;
            const angle2 = ((i + 1) / segments) * Math.PI * 2;

            fillVertices.push(centerX, centerY);
            fillVertices.push(centerX + Math.cos(angle1) * radius, centerY + Math.sin(angle1) * radius);
            fillVertices.push(centerX + Math.cos(angle2) * radius, centerY + Math.sin(angle2) * radius);

            fillColors.push(...fillColor, ...fillColor, ...fillColor);
        }

        this.renderer.drawTriangles(fillVertices, fillColors);

        const borderVertices = [];
        const borderColors = [];

        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            borderVertices.push(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
            borderColors.push(...borderColor);
        }

        const lineVertices = [];
        for (let i = 0; i < borderVertices.length - 2; i += 2) {
            lineVertices.push(borderVertices[i], borderVertices[i + 1]);
            lineVertices.push(borderVertices[i + 2], borderVertices[i + 3]);
        }

        const lineColors = [];
        for (let i = 0; i < lineVertices.length / 2; i++) {
            lineColors.push(...borderColor);
        }

        this.renderer.drawLines(lineVertices, lineColors);
    }

    drawDiamondNode(position, dimensions, fillColor, borderColor) {
        const { x, y } = position;
        const { width, height } = dimensions;
        const centerX = x + width / 2;
        const centerY = y + height / 2;

        const fillVertices = [
            centerX, y,
            x + width, centerY,
            centerX, y + height,
            centerX, y,
            centerX, y + height,
            x, centerY
        ];

        const fillColors = [];
        for (let i = 0; i < 6; i++) {
            fillColors.push(...fillColor);
        }

        this.renderer.drawTriangles(fillVertices, fillColors);

        const borderVertices = [
            centerX, y, x + width, centerY,
            x + width, centerY, centerX, y + height,
            centerX, y + height, x, centerY,
            x, centerY, centerX, y
        ];

        const borderColors = [];
        for (let i = 0; i < 8; i++) {
            borderColors.push(...borderColor);
        }

        this.renderer.drawLines(borderVertices, borderColors);
    }

    getNodeBounds(node) {
        return {
            left: node.position.x,
            right: node.position.x + node.dimensions.width,
            top: node.position.y,
            bottom: node.position.y + node.dimensions.height,
            centerX: node.position.x + node.dimensions.width / 2,
            centerY: node.position.y + node.dimensions.height / 2
        };
    }

    getConnectionPoint(node, targetX, targetY) {
        const bounds = this.getNodeBounds(node);
        const { centerX, centerY } = bounds;

        const dx = targetX - centerX;
        const dy = targetY - centerY;

        if (node.type === 'circle') {
            const radius = Math.min(node.dimensions.width, node.dimensions.height) / 2;
            const length = Math.sqrt(dx * dx + dy * dy);
            return {
                x: centerX + (dx / length) * radius,
                y: centerY + (dy / length) * radius
            };
        } else if (node.type === 'diamond') {
            const halfWidth = node.dimensions.width / 2;
            const halfHeight = node.dimensions.height / 2;

            if (Math.abs(dx / halfWidth) > Math.abs(dy / halfHeight)) {
                const t = halfWidth / Math.abs(dx);
                return {
                    x: centerX + dx * t,
                    y: centerY + dy * t
                };
            } else {
                const t = halfHeight / Math.abs(dy);
                return {
                    x: centerX + dx * t,
                    y: centerY + dy * t
                };
            }
        } else {
            if (Math.abs(dx) > Math.abs(dy)) {
                return {
                    x: dx > 0 ? bounds.right : bounds.left,
                    y: centerY
                };
            } else {
                return {
                    x: centerX,
                    y: dy > 0 ? bounds.bottom : bounds.top
                };
            }
        }
    }
}