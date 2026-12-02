// Shared pointer-orbit state so 3D click handlers can ignore drags
// (a click fires after a drag ends on the same object).
export const orbitState = { wasDrag: false };
