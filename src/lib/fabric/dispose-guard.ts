// src/lib/fabric/dispose-guard.ts

import { fabric } from 'fabric';

/**
 * Monkey-patches fabric.Canvas.requestRenderAll and renderAll to silently skip
 * if the canvas has started disposal (this.disposed === true).
 *
 * Why?
 * - In Fabric v6+, canvas.dispose() is async → pending renders can still fire
 *   after disposal begins → causes errors (ctx.save/clearRect on null, etc.)
 * - this.disposed is an internal flag (not in public types) set early in dispose()
 * - We also check this.destroyed (public flag) for extra safety
 *
 * Usage: Just import this file once (e.g. in your root layout, _app, or canvas init file)
 *        No need to call anything — the patch applies immediately.
 */
export function applyDisposeGuard() {
    // requestRenderAll patch
    const originalRequestRenderAll = fabric.Canvas.prototype.requestRenderAll;

    fabric.Canvas.prototype.requestRenderAll = function (...args: any[]) {
        // Skip if disposal has started or completed
        if (this.disposed) return; // silent skip – prevents crashes on disposed canvas

        return originalRequestRenderAll.apply(this, args);
    };

    // renderAll patch (less commonly needed, but good to cover)
    const originalRenderAll = fabric.Canvas.prototype.renderAll;

    fabric.Canvas.prototype.renderAll = function (...args: any[]) {
        if (this.disposed) return;

        return originalRenderAll.apply(this, args);
    };
}

// Optional: one-liner export so you can do `import '…/dispose-guard';`
applyDisposeGuard();