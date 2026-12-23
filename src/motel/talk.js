// The players' own voices, straight from browser to browser. The server only passes the handshake along.
// Near somebody you hear them as they are. Further off, or through walls, they come over the radio you were each given: thinner, but always clear. Puzzles here are talked through from opposite ends of a building.
//   const talk = createTalk({ ctx, me, signal: (to, data) => ... });   await talk.mic();   talk.people(ids);   talk.signal(from, data);   every frame: talk.place(id, metres, sameRoom)
export function createTalk({ ctx, me, signal, ice = [{ urls: 'stun:stun.l.google.com:19302' }] }) {
  const peers = new Map(); let stream = null, muted = false, here = [], myMeter = null;
  const F = (type, f) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; return n; }, meter = (node) => { const a = ctx.createAnalyser(); a.fftSize = 512; node.connect(a); const d = new Uint8Array(a.fftSize); return () => { a.getByteTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v - 128)); return m / 128; }; };
  function peer(id) {
    if (peers.has(id)) return peers.get(id); const pc = new RTCPeerConnection({ iceServers: ice }), q = { pc, polite: me > id, making: false, level: () => 0, state: 'new' }; peers.set(id, q);
    pc.onicecandidate = (e) => e.candidate && signal(id, { ice: e.candidate }); pc.onconnectionstatechange = () => { q.state = pc.connectionState; if (q.state === 'failed') pc.restartIce(); };
    pc.onnegotiationneeded = async () => { try { q.making = true; await pc.setLocalDescription(); signal(id, { sdp: pc.localDescription }); } catch (e) { console.warn('voice', e); } finally { q.making = false; } };
    pc.ontrack = (e) => { const s = e.streams[0] || new MediaStream([e.track]); q.tag = new Audio(); q.tag.muted = true; q.tag.srcObject = s; q.tag.play().catch(() => {}); // Chrome only pulls remote audio that is also attached to an element
      const src = ctx.createMediaStreamSource(s); q.level = meter(src); q.near = ctx.createGain(); q.far = ctx.createGain(); q.near.gain.value = 0; q.far.gain.value = 0.8; const hp = F('highpass', 380), lp = F('lowpass', 3000); src.connect(q.near).connect(ctx.destination); src.connect(hp).connect(lp).connect(q.far).connect(ctx.destination); };
    if (stream) for (const t of stream.getTracks()) pc.addTrack(t, stream); else if (me < id) pc.addTransceiver('audio', { direction: 'recvonly' }); return q;
  }
  const drop = (id) => { const q = peers.get(id); if (!q) return; q.pc.close(); q.near?.disconnect(); q.far?.disconnect(); if (q.tag) q.tag.srcObject = null; peers.delete(id); };
  return {
    get muted() { return muted; }, get live() { return !!stream; }, state: (id) => peers.get(id)?.state, level: (id) => (id === me ? (muted || !myMeter ? 0 : myMeter()) : peers.get(id)?.level() || 0),
    async mic() { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); myMeter = meter(ctx.createMediaStreamSource(stream)); for (const t of stream.getTracks()) { t.enabled = !muted; for (const q of peers.values()) q.pc.addTrack(t, stream); } },
    mute(v = !muted) { muted = v; stream?.getTracks().forEach((t) => (t.enabled = !muted)); return muted; },
    people(ids) { here = ids.filter((i) => i !== me); for (const id of [...peers.keys()]) if (!here.includes(id)) drop(id); for (const id of here) peer(id); },
    async signal(from, d) {
      if (!here.includes(from)) return; const q = peer(from), pc = q.pc; try {
        if (d.sdp) { const clash = d.sdp.type === 'offer' && (q.making || pc.signalingState !== 'stable'); q.ignore = !q.polite && clash; if (q.ignore) return; await pc.setRemoteDescription(d.sdp); if (d.sdp.type === 'offer') { await pc.setLocalDescription(); signal(from, { sdp: pc.localDescription }); } }
        else if (d.ice) await pc.addIceCandidate(d.ice).catch((e) => { if (!q.ignore) throw e; });
      } catch (e) { console.warn('voice', e.message); }
    },
    place(id, metres, same) { const q = peers.get(id); if (!q?.near) return; const n = same ? Math.min(1, 3.2 / Math.max(1, metres)) : 0, t = ctx.currentTime; q.near.gain.setTargetAtTime(n, t, 0.08); q.far.gain.setTargetAtTime(0.75 * (1 - Math.min(1, n * 1.4)), t, 0.08); },
  };
}
