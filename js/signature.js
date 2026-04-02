// Signature Pad Handler - Global Management for all modules
class SignatureHandler {
    constructor() {
        this.signaturePads = {};
        this.initialized = false;
        // Map of IDs per module/type
        this.config = {
            'Inspetor': 'signatureInspetor',
            'Responsavel': 'signatureResponsavel', // Note: might be missing in index.html in some versions
            'OS_Solicitante': 'signatureOSSolicitante',
            'OS_Executante': 'signatureOSExecutante',
            'Fin_Contratada': 'sigFinContratada',
            'Fin_Fiscal': 'sigFinFiscal'
        };
    }

    /**
     * Initializes all signature pads that exist in the DOM
     */
    init() {
        Object.entries(this.config).forEach(([key, id]) => {
            const canvas = document.getElementById(id);
            if (canvas && !this.signaturePads[key]) {
                this.signaturePads[key] = new SignaturePad(canvas, {
                    backgroundColor: 'rgba(255, 255, 255, 0)', // Transparent
                    penColor: 'rgb(0, 0, 100)',
                    minWidth: 1,
                    maxWidth: 3
                });
                // Initial resize
                this.resizeCanvas(canvas, this.signaturePads[key]);
            }
        });

        // Handle window resize
        if (!this.initialized) {
            window.addEventListener('resize', () => this.resizeAll());
            this.initialized = true;
        }
    }

    /**
     * Resizes ALL initialized signature pads
     * Critical for calling after module transitions
     */
    resizeAll() {
        Object.entries(this.signaturePads).forEach(([key, pad]) => {
            const id = this.config[key];
            const canvas = document.getElementById(id);
            // Only resize if element exists and is "visible enough" (not necessarily display:block, but must have coordinates)
            if (canvas) {
                this.resizeCanvas(canvas, pad);
            }
        });
    }

    /**
     * Resizes canvas to match its container while preserving content
     * @param {HTMLCanvasElement} canvas 
     * @param {SignaturePad} signaturePad 
     */
    resizeCanvas(canvas, signaturePad) {
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        const rect = canvas.getBoundingClientRect();

        // If width is 0, initialization happened while hidden. 
        // We'll try to use CSS computed width or wait for resizeAll
        if (rect.width === 0) return;

        // Save current data
        const data = signaturePad.toData();

        canvas.width = rect.width * ratio;
        canvas.height = rect.height * ratio;
        canvas.getContext('2d').scale(ratio, ratio);

        // Clear and restore
        signaturePad.clear();
        if (data.length > 0) {
            signaturePad.fromData(data);
        }
    }

    /**
     * Clears a specific signature pad
     * @param {string} type 
     */
    clear(type) {
        if (this.signaturePads[type]) {
            this.signaturePads[type].clear();
        }
    }

    /**
     * Gets signature as base64 PNG
     * @param {string} type 
     * @returns {string|null} Base64 image data or null if empty
     */
    getSignatureData(type) {
        const pad = this.signaturePads[type];
        if (pad && !pad.isEmpty()) {
            return pad.toDataURL('image/png');
        }
        return null;
    }

    /**
     * Loads signature from data URL
     * @param {string} type 
     * @param {string} dataUrl 
     */
    loadSignature(type, dataUrl) {
        if (!dataUrl) return;
        const pad = this.signaturePads[type];
        if (pad) {
            pad.fromDataURL(dataUrl);
        }
    }

    /**
     * Checks if a signature pad has content
     * @param {string} type 
     * @returns {boolean}
     */
    hasSignature(type) {
        const pad = this.signaturePads[type];
        return pad && !pad.isEmpty();
    }

    /**
     * Gets all signatures as an object with lowercase keys
     * @returns {Object}
     */
    getAllSignatures() {
        const result = {};
        Object.keys(this.config).forEach(key => {
            // Internal logic uses CamelCase or OS_ prefix, 
            // but app.js expects lowercase 'inspetor', 'responsavel'
            result[key.toLowerCase()] = this.getSignatureData(key);
            // Also keep original key just in case
            result[key] = this.getSignatureData(key);
        });
        return result;
    }

    /**
     * Clears all signature pads
     */
    clearAll() {
        Object.values(this.signaturePads).forEach(pad => pad.clear());
    }
}

// Create global instance
const signatureHandler = new SignatureHandler();

// Global function for clearing signatures (called from HTML buttons)
// Map legacy/simple calls to the new keys
function clearSignature(type) {
    let key = type;
    // Compatibility mapping
    if (type === 'Inspetor') key = 'Inspetor';
    if (type === 'Responsavel') key = 'Responsavel';
    if (type === 'solicitante') key = 'OS_Solicitante';
    if (type === 'executante') key = 'OS_Executante';
    if (type === 'contratada') key = 'Fin_Contratada';
    if (type === 'fiscal') key = 'Fin_Fiscal';

    signatureHandler.clear(key);
}
