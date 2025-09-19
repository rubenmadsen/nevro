class FlowchartParser {
    constructor() {
        this.schema = {
            required: ['flowchart'],
            flowchart: {
                required: ['nodes'],
                optional: ['arrows', 'id', 'title']
            },
            node: {
                required: ['id', 'type', 'position', 'dimensions'],
                optional: ['content', 'style']
            },
            arrow: {
                required: ['id', 'source', 'target'],
                optional: ['label', 'style']
            }
        };
    }

    async loadFromFile(file) {
        try {
            const text = await this.readFileAsText(file);
            return this.parseJSON(text);
        } catch (error) {
            throw new Error(`Failed to load file: ${error.message}`);
        }
    }

    async loadFromURL(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            const text = await response.text();
            return this.parseJSON(text);
        } catch (error) {
            throw new Error(`Failed to load from URL: ${error.message}`);
        }
    }

    parseJSON(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            this.validateSchema(data);
            return this.processFlowchartData(data);
        } catch (error) {
            if (error instanceof SyntaxError) {
                throw new Error(`Invalid JSON format: ${error.message}`);
            }
            throw error;
        }
    }

    validateSchema(data) {
        if (!data.flowchart) {
            throw new Error('Missing required "flowchart" property');
        }

        const flowchart = data.flowchart;

        if (!flowchart.nodes || !Array.isArray(flowchart.nodes)) {
            throw new Error('Missing or invalid "nodes" array');
        }

        flowchart.nodes.forEach((node, index) => {
            this.validateNode(node, index);
        });

        if (flowchart.arrows) {
            if (!Array.isArray(flowchart.arrows)) {
                throw new Error('Invalid "arrows" property - must be an array');
            }
            flowchart.arrows.forEach((arrow, index) => {
                this.validateArrow(arrow, index, flowchart.nodes);
            });
        }
    }

    validateNode(node, index) {
        const requiredFields = ['id', 'type', 'position', 'dimensions'];

        for (const field of requiredFields) {
            if (!(field in node)) {
                throw new Error(`Node ${index}: Missing required field "${field}"`);
            }
        }

        if (typeof node.id !== 'string') {
            throw new Error(`Node ${index}: "id" must be a string`);
        }

        if (!['rectangle', 'circle', 'diamond'].includes(node.type)) {
            throw new Error(`Node ${index}: Invalid type "${node.type}". Must be rectangle, circle, or diamond`);
        }

        if (!node.position || typeof node.position.x !== 'number' || typeof node.position.y !== 'number') {
            throw new Error(`Node ${index}: Invalid position. Must have numeric x and y properties`);
        }

        if (!node.dimensions || typeof node.dimensions.width !== 'number' || typeof node.dimensions.height !== 'number') {
            throw new Error(`Node ${index}: Invalid dimensions. Must have numeric width and height properties`);
        }

        if (node.dimensions.width <= 0 || node.dimensions.height <= 0) {
            throw new Error(`Node ${index}: Dimensions must be positive numbers`);
        }
    }

    validateArrow(arrow, index, nodes) {
        const requiredFields = ['id', 'source', 'target'];

        for (const field of requiredFields) {
            if (!(field in arrow)) {
                throw new Error(`Arrow ${index}: Missing required field "${field}"`);
            }
        }

        if (typeof arrow.id !== 'string') {
            throw new Error(`Arrow ${index}: "id" must be a string`);
        }

        const sourceExists = nodes.some(node => node.id === arrow.source);
        const targetExists = nodes.some(node => node.id === arrow.target);

        if (!sourceExists) {
            throw new Error(`Arrow ${index}: Source node "${arrow.source}" not found`);
        }

        if (!targetExists) {
            throw new Error(`Arrow ${index}: Target node "${arrow.target}" not found`);
        }
    }

    processFlowchartData(data) {
        const processed = JSON.parse(JSON.stringify(data));

        processed.flowchart.nodes.forEach(node => {
            if (!node.style) {
                node.style = this.getDefaultNodeStyle(node.type);
            } else {
                node.style = { ...this.getDefaultNodeStyle(node.type), ...node.style };
            }

            if (!node.content) {
                node.content = node.id;
            }
        });

        if (processed.flowchart.arrows) {
            processed.flowchart.arrows.forEach(arrow => {
                if (!arrow.style) {
                    arrow.style = this.getDefaultArrowStyle();
                } else {
                    arrow.style = { ...this.getDefaultArrowStyle(), ...arrow.style };
                }
            });
        }

        return processed;
    }

    getDefaultNodeStyle(type) {
        const styles = {
            rectangle: {
                fillColor: '#2196F3',
                borderColor: '#1565C0',
                textColor: '#FFFFFF'
            },
            circle: {
                fillColor: '#4CAF50',
                borderColor: '#2E7D32',
                textColor: '#FFFFFF'
            },
            diamond: {
                fillColor: '#FF9800',
                borderColor: '#E65100',
                textColor: '#FFFFFF'
            }
        };

        return styles[type] || styles.rectangle;
    }

    getDefaultArrowStyle() {
        return {
            color: '#FFFFFF',
            width: 2,
            type: 'straight'
        };
    }

    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = e => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }

    exportToJSON(flowchartData) {
        return JSON.stringify(flowchartData, null, 2);
    }

    getBoundingBox(flowchartData) {
        if (!flowchartData.flowchart || !flowchartData.flowchart.nodes) {
            return { minX: 0, minY: 0, maxX: 800, maxY: 600 };
        }

        const nodes = flowchartData.flowchart.nodes;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        nodes.forEach(node => {
            const left = node.position.x;
            const right = node.position.x + node.dimensions.width;
            const top = node.position.y;
            const bottom = node.position.y + node.dimensions.height;

            minX = Math.min(minX, left);
            maxX = Math.max(maxX, right);
            minY = Math.min(minY, top);
            maxY = Math.max(maxY, bottom);
        });

        const padding = 50;
        return {
            minX: minX - padding,
            minY: minY - padding,
            maxX: maxX + padding,
            maxY: maxY + padding
        };
    }
}