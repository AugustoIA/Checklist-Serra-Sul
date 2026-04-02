/**
 * CORE ARCHITECTURE - SERRA SUL
 * Enterprise Level System Foundation
 */

// 1. EVENT BUS (Pub/Sub) - Elimina acoplamento entre módulos
class EventBus {
    constructor() {
        this.listeners = {};
    }
    
    on(event, callback) {
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(callback);
    }
    
    emit(event, data) {
        if (!this.listeners[event]) return;
        this.listeners[event].forEach(cb => {
            try { cb(data); } catch (e) { console.error(`[EventBus] Erro ao processar evento ${event}:`, e); }
        });
    }
}

// 2. TELEMETRY MANAGER - Rastreabilidade e Captura de Crashes (Observability)
class TelemetryManager {
    constructor() {
        this.breadcrumbs = [];
        this.maxSize = 50; // Mantém apenas os últimos 50 passos na memória (Leve)
        this.setupInterceptors();
    }
    
    // Deixa uma "migalha de pão" para sabermos o que o usuário fez
    breadcrumb(action, context = {}) {
        if (this.breadcrumbs.length >= this.maxSize) this.breadcrumbs.shift();
        this.breadcrumbs.push({ time: new Date().toISOString(), action, context });
        console.debug(`🧭 [Telemetria] ${action}`, context);
    }

    setupInterceptors() {
        window.addEventListener('error', (event) => {
            this.reportCrash('GlobalError', event.message, event.error?.stack);
        });
        window.addEventListener('unhandledrejection', (event) => {
            this.reportCrash('UnhandledPromise', event.reason);
        });
    }

    reportCrash(type, message, stack) {
        const payload = {
            type, message, stack,
            url: window.location.href,
            userAgent: navigator.userAgent,
            breadcrumbs: this.breadcrumbs
        };
        console.error('🚨 [CRITICAL CRASH REPORT GENERATED]', payload);
        localStorage.setItem('last_crash_report', JSON.stringify(payload));
        // Futuramente: navigator.sendBeacon('URL_DO_APPS_SCRIPT_LOGS', JSON.stringify(payload));
    }
}

// Injeta o Core globalmente e registra o boot
window.AppCore = { events: new EventBus(), telemetry: new TelemetryManager() };
window.AppCore.telemetry.breadcrumb('App_Boot', { version: '26.0' });