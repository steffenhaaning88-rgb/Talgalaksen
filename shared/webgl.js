// Shows a friendly message instead of a blank page when the browser cannot do 3D.
export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
export function requireWebGL(root = '../') {
  if (webglOK()) return true;
  document.body.innerHTML = `<div style="min-height:100vh;display:grid;place-items:center;padding:20px;font-family:system-ui;background:#05060d;color:#e8f3ff;text-align:center">
    <div style="max-width:460px"><h1 style="color:#ffcf4a">3D virker ikke her</h1><p>Denne browser eller computer kan ikke vise 3D-grafik (WebGL), så spillet kan ikke starte.</p>
    <p>Prøv i Chrome, Edge eller Safari i nyeste version, eller slå "hardwareacceleration" til i browserens indstillinger.</p>
    <p><a href="${root}" style="color:#5fd4ff">Tilbage til Tal-Galaksen</a></p></div></div>`;
  return false;
}
