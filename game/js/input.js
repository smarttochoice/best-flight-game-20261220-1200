// Keyboard + mouse. Mouse position banks and pitches; keys override.
'use strict';
function bindInput(G) {
  const keys = {};
  let mouseBank = 0, mousePitch = 0, mouseActive = false;
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    AudioSys.start();
    if (G.state === 'title') {
      if (e.code === 'Digit1') startMode(G, 'contracts');
      if (e.code === 'Digit2') startMode(G, 'free');
      if (e.code === 'Digit3') startMode(G, 'trial');
      return;
    }
    if (e.code === 'KeyG') { G.plane.gear = !G.plane.gear; toast(G, G.plane.gear ? 'Gear down' : 'Gear up'); }
    if (e.code === 'KeyC') { G.camera = (G.camera + 1) % 3; toast(G, ['Chase camera', 'Cockpit camera', 'Far camera'][G.camera]); }
    if (e.code === 'KeyP') { G.paused = !G.paused; toast(G, G.paused ? 'Paused' : 'Flying'); }
    if (e.code === 'KeyM') toast(G, AudioSys.toggleMute() ? 'Muted' : 'Sound on');
    if (e.code === 'Space' && G.state === 'flying') dropCargo(G);
    if (G.state === 'shop') {
      if (e.code === 'Digit1') buyUpgrade(G, 0);
      if (e.code === 'Digit2') buyUpgrade(G, 1);
      if (e.code === 'Digit3') buyUpgrade(G, 2);
      if (e.code === 'Enter') nextContract(G);
    } else if ((G.state === 'over' || G.state === 'won') && e.code === 'Enter') location.reload();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('mousemove', (e) => {
    mouseActive = true;
    mouseBank = clamp((e.clientX / window.innerWidth - 0.5) * 2.4, -1, 1);
    mousePitch = clamp((0.5 - e.clientY / window.innerHeight) * 2.0, -1, 1);
  });
  G.readInput = () => {
    const inp = G.input;
    inp.throttleUp = !!(keys.KeyW || keys.ShiftLeft);
    inp.throttleDown = !!(keys.KeyS || keys.ControlLeft);
    inp.bank = (keys.KeyA || keys.ArrowLeft) ? -1 : (keys.KeyD || keys.ArrowRight) ? 1
      : mouseActive ? mouseBank * 0.75 : 0;
    inp.pitch = keys.ArrowUp ? 0.85 : keys.ArrowDown ? -0.85
      : mouseActive ? mousePitch * 0.7 : 0.04;
  };
}
