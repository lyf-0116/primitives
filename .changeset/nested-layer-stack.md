---
'@radix-ui/react-dismissable-layer': patch
'@radix-ui/react-focus-scope': patch
---

Fixed nested overlays (for example a Popover inside a modal Dialog) dismissing the outer layer together with the topmost one when layers mount in the same frame. Outside pointer interactions now reach only the topmost layer in stacking order, toggling `disableOutsidePointerEvents` keeps the layer's stack position, and the body `pointer-events` override is counted per document and restored once the last locking layer releases it. Focus restoration falls back to the topmost live scope container when the previously focused element has been removed from the document.
