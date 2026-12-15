export function setupCamera(scene, canvas) {
  const cam = new BABYLON.FreeCamera('cam', new BABYLON.Vector3(8, 14, 4), scene);
  cam.fov = 0.7; cam.minZ = 0.1;
  let hT = 13, h = 13, cx = null, cz = 0;
  const t = new BABYLON.Vector3();
  canvas.addEventListener('wheel', e => {
    hT = Math.min(24, Math.max(6, hT + e.deltaY * 0.01));
    e.preventDefault();
  }, { passive: false });
  // câmera segue a nave suavemente (e o zoom também)
  return {
    follow(p, dt) {
      if (cx === null) { cx = p.x; cz = p.z; }
      const k = Math.min(1, dt * 5);
      cx += (p.x - cx) * k; cz += (p.z - cz) * k;
      h += (hT - h) * Math.min(1, dt * 8);
      cam.position.set(cx, h, cz - h * 0.25);
      cam.setTarget(t.set(cx, 0, cz));
    }
  };
}
