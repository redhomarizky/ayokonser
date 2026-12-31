/**
 * ARMY STAGE LIVE — Ultra-Lightweight Peer-to-Peer Watch Party Engine (100% GitHub Pages / Zero Server)
 *
 * Uses WebRTC DataChannels via PeerJS (lazy-loaded ONLY when the user opens Watch Party or joins a ?room= link)
 * so solo players have 0 KB overhead and zero external connections.
 *
 * Star Topology:
 *   - 1 Host (peerId: `armystage-room-<CODE>`) + up to 7 Friends (OT7+ Squad)
 *   - Syncs: Stage Selection (preset & Custom YouTube URL), Squad Roster, Concert Start,
 *            YouTube Playback Timestamp drift correction, Live Scores/Combos/Ranks, and Cheer bursts.
 */

const PEERJS_CDNS = [
  'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'
];

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'armystage-room-';
const MAX_ROOM_MEMBERS = 8;

let peerScriptPromise = null;

function loadPeerJsSdk() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (peerScriptPromise) return peerScriptPromise;

  peerScriptPromise = new Promise((resolve, reject) => {
    let idx = 0;
    const tryNext = () => {
      if (window.Peer) {
        resolve(window.Peer);
        return;
      }
      if (idx >= PEERJS_CDNS.length) {
        peerScriptPromise = null;
        reject(new Error('Gagal memuat modul PeerJS. Periksa koneksi internet kamu.'));
        return;
      }
      const script = document.createElement('script');
      script.src = PEERJS_CDNS[idx++];
      script.async = true;
      script.onload = () => {
        if (window.Peer) resolve(window.Peer);
        else tryNext();
      };
      script.onerror = () => {
        script.remove();
        tryNext();
      };
      document.head.appendChild(script);
    };
    tryNext();
  });

  return peerScriptPromise;
}

function generateRoomCode(length = 4) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function sanitizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function buildRoomInviteUrl(code) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('room', code);
  return url.toString();
}

export class ConcertRoomManager {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.peer = null;
    this.role = null; // 'host' | 'guest' | null
    this.code = '';
    this.selfId = '';
    this.hostConn = null;
    this.guestConns = new Map(); // peerId -> DataConnection
    this.members = new Map(); // peerId -> member info
    this.currentSong = null;
    this.status = 'idle'; // 'idle' | 'connecting' | 'connected' | 'error'
    this.inConcert = false;
    this.lastScoreSentAt = 0;
    this.lastClockSentAt = 0;
  }

  isActive() {
    return this.status === 'connected' && Boolean(this.role) && Boolean(this.code);
  }

  isHost() {
    return this.isActive() && this.role === 'host';
  }

  isGuest() {
    return this.isActive() && this.role === 'guest';
  }

  getMemberList() {
    return Array.from(this.members.values()).sort((a, b) => {
      if (this.inConcert) {
        if ((b.points || 0) !== (a.points || 0)) return (b.points || 0) - (a.points || 0);
        return (b.combo || 0) - (a.combo || 0);
      }
      if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
      return (a.joinedAt || 0) - (b.joinedAt || 0);
    });
  }

  _emitState(note = '') {
    this.cb.onStateChange?.({
      status: this.status,
      role: this.role,
      code: this.code,
      selfId: this.selfId,
      inviteUrl: this.code ? buildRoomInviteUrl(this.code) : '',
      members: this.getMemberList(),
      note
    });
  }

  _makeMember(id, profile, isHost) {
    return {
      id,
      name: (profile?.name || 'ARMY +62').trim().slice(0, 20) || 'ARMY +62',
      bias: profile?.bias || 'OT7',
      ready: Boolean(profile?.ready),
      isHost: Boolean(isHost),
      points: 0,
      armyScore: 0,
      combo: 0,
      maxCombo: 0,
      grade: 'C',
      joinedAt: Date.now()
    };
  }

  async createRoom(profile, currentSong) {
    this.leaveRoom(true);
    this.status = 'connecting';
    this.role = 'host';
    this.currentSong = currentSong ? { ...currentSong } : null;
    this._emitState('Menyiapkan room Watch Party...');

    const PeerCtor = await loadPeerJsSdk();

    const tryOpen = (attempt = 0) => new Promise((resolve, reject) => {
      const code = generateRoomCode(4);
      const peerId = `${PEER_PREFIX}${code}`;
      const peer = new PeerCtor(peerId, { debug: 0 });
      let settled = false;

      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        try { peer.destroy(); } catch { /* ignore */ }
        reject(new Error('Waktu koneksi habis. Coba klik Buat Room lagi.'));
      }, 12000);

      peer.on('open', (id) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        this.peer = peer;
        this.code = code;
        this.selfId = id;
        this.status = 'connected';
        this.members.clear();
        this.members.set(id, this._makeMember(id, profile, true));
        this._bindHostEvents(peer);
        this._emitState(`Room ${code} aktif! Bagikan link atau kode ke temanmu.`);
        resolve({ code, inviteUrl: buildRoomInviteUrl(code) });
      });

      peer.on('error', (err) => {
        if (settled) {
          this._emitState(`Koneksi room terganggu: ${err.type || err.message}`);
          return;
        }
        clearTimeout(timeout);
        try { peer.destroy(); } catch { /* ignore */ }
        if (err.type === 'unavailable-id' && attempt < 4) {
          settled = true;
          tryOpen(attempt + 1).then(resolve).catch(reject);
        } else {
          settled = true;
          this.status = 'error';
          this.role = null;
          this._emitState('Gagal membuat room. Pastikan internet stabil.');
          reject(new Error(err.message || 'Gagal membuka room Watch Party.'));
        }
      });
    });

    return tryOpen(0);
  }

  _bindHostEvents(peer) {
    peer.on('connection', (conn) => {
      if (this.members.size >= MAX_ROOM_MEMBERS) {
        conn.on('open', () => {
          conn.send({ type: 'room_full' });
          setTimeout(() => conn.close(), 250);
        });
        return;
      }

      conn.on('open', () => {
        this.guestConns.set(conn.peer, conn);
      });

      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;
        this._handleHostMessage(conn, msg);
      });

      const handleDrop = () => {
        this.guestConns.delete(conn.peer);
        const dropped = this.members.get(conn.peer);
        if (dropped) {
          this.members.delete(conn.peer);
          this._broadcastRoomState(`${dropped.name} keluar dari room.`);
        }
      };

      conn.on('close', handleDrop);
      conn.on('error', handleDrop);
    });
  }

  _handleHostMessage(conn, msg) {
    switch (msg.type) {
      case 'hello': {
        const member = this._makeMember(conn.peer, msg.profile, false);
        this.members.set(conn.peer, member);
        this._broadcastRoomState(`${member.name} (${member.bias}) bergabung ke room!`);
        // If concert already running, invite guest into live concert right away
        if (this.inConcert && this.currentSong) {
          conn.send({
            type: 'start_concert',
            song: this._serializeSong(this.currentSong),
            startAtSec: this.lastSyncTimeSec || 0
          });
        }
        break;
      }
      case 'profile_update': {
        const existing = this.members.get(conn.peer);
        if (existing) {
          existing.name = (msg.profile?.name || existing.name).trim().slice(0, 20) || existing.name;
          existing.bias = msg.profile?.bias || existing.bias;
          existing.ready = Boolean(msg.profile?.ready);
          this._broadcastRoomState();
        }
        break;
      }
      case 'score_update': {
        const existing = this.members.get(conn.peer);
        if (existing) {
          existing.points = Math.max(0, Math.round(msg.points || 0));
          existing.armyScore = Math.max(0, Math.min(100, Math.round(msg.armyScore || 0)));
          existing.combo = Math.max(0, Math.round(msg.combo || 0));
          existing.maxCombo = Math.max(existing.maxCombo || 0, Math.round(msg.maxCombo || 0));
          existing.grade = msg.grade || existing.grade;
          this._broadcastSquadScores();
        }
        break;
      }
      case 'cheer': {
        const sender = this.members.get(conn.peer);
        const payload = {
          type: 'cheer',
          senderName: sender?.name || msg.senderName || 'ARMY',
          senderBias: sender?.bias || 'OT7',
          text: String(msg.text || 'BORAHAE!').slice(0, 24)
        };
        this._broadcastToGuests(payload);
        this.cb.onCheer?.(payload);
        break;
      }
      default:
        break;
    }
  }

  async joinRoom(rawCode, profile) {
    const code = sanitizeRoomCode(rawCode);
    if (code.length < 4) {
      throw new Error('Masukkan kode room 4 karakter (contoh: 7K9P).');
    }

    this.leaveRoom(true);
    this.status = 'connecting';
    this.role = 'guest';
    this.code = code;
    this._emitState(`Menghubungkan ke Room ${code}...`);

    const PeerCtor = await loadPeerJsSdk();

    return new Promise((resolve, reject) => {
      const peer = new PeerCtor(undefined, { debug: 0 });
      let settled = false;

      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        this.leaveRoom(true);
        reject(new Error(`Room ${code} tidak ditemukan atau Host sedang offline.`));
      }, 12000);

      peer.on('open', (myId) => {
        this.peer = peer;
        this.selfId = myId;
        const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          this.status = 'connected';
          conn.send({ type: 'hello', profile });
          this._emitState(`Berhasil masuk Room ${code}! Menunggu Host.`);
          resolve({ code });
        });

        conn.on('data', (msg) => {
          if (!msg || typeof msg !== 'object') return;
          this._handleGuestMessage(msg);
        });

        const handleHostClose = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
            this.leaveRoom(true);
            reject(new Error(`Tidak bisa terhubung ke Room ${code}.`));
            return;
          }
          const oldCode = this.code;
          this.leaveRoom(true);
          this._emitState(`Host menutup Room ${oldCode}. Kamu kembali ke mode Solo.`);
        };

        conn.on('close', handleHostClose);
        conn.on('error', handleHostClose);
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          this.leaveRoom(true);
          const friendly = err.type === 'peer-unavailable'
            ? `Room ${code} tidak ditemukan. Cek kode dari Host ya!`
            : `Gagal terhubung ke Room ${code}.`;
          reject(new Error(friendly));
        }
      });
    });
  }

  _handleGuestMessage(msg) {
    switch (msg.type) {
      case 'room_full': {
        this.leaveRoom(true);
        this._emitState('Room sudah penuh (maksimal 8 ARMY).');
        break;
      }
      case 'room_state': {
        this.members.clear();
        (msg.members || []).forEach((m) => this.members.set(m.id, m));
        if (msg.song) {
          this.currentSong = msg.song;
          this.cb.onSongSync?.(msg.song);
        }
        this._emitState(msg.note || '');
        break;
      }
      case 'song_changed': {
        if (msg.song) {
          this.currentSong = msg.song;
          this.cb.onSongSync?.(msg.song);
        }
        break;
      }
      case 'start_concert': {
        this.inConcert = true;
        if (msg.song) this.currentSong = msg.song;
        this.cb.onStartConcert?.(msg.song, msg.startAtSec || 0);
        break;
      }
      case 'sync_clock': {
        this.cb.onClockSync?.(msg.t || 0, Boolean(msg.playing));
        break;
      }
      case 'squad_scores': {
        this.members.clear();
        (msg.members || []).forEach((m) => this.members.set(m.id, m));
        this.cb.onSquadUpdate?.(this.getMemberList());
        break;
      }
      case 'cheer': {
        this.cb.onCheer?.(msg);
        break;
      }
      case 'finish_concert': {
        this.inConcert = false;
        this.cb.onFinishConcert?.();
        break;
      }
      default:
        break;
    }
  }

  _serializeSong(song) {
    if (!song) return null;
    return {
      id: song.id,
      videoId: song.videoId,
      title: song.title,
      stage: song.stage,
      channel: song.channel,
      bpm: song.bpm,
      difficulty: song.difficulty,
      diffLabel: song.diffLabel,
      durationHint: song.durationHint,
      isCustom: Boolean(song.isCustom)
    };
  }

  _broadcastToGuests(payload) {
    this.guestConns.forEach((conn) => {
      if (conn.open) {
        try { conn.send(payload); } catch { /* ignore */ }
      }
    });
  }

  _broadcastRoomState(note = '') {
    const members = this.getMemberList();
    this._broadcastToGuests({
      type: 'room_state',
      song: this._serializeSong(this.currentSong),
      members,
      note
    });
    this._emitState(note);
  }

  _broadcastSquadScores() {
    const members = this.getMemberList();
    this._broadcastToGuests({ type: 'squad_scores', members });
    this.cb.onSquadUpdate?.(members);
  }

  updateProfile(profile) {
    if (!this.isActive()) return;
    if (this.isHost()) {
      const me = this.members.get(this.selfId);
      if (me) {
        me.name = (profile?.name || me.name).trim().slice(0, 20) || me.name;
        me.bias = profile?.bias || me.bias;
        me.ready = Boolean(profile?.ready);
        this._broadcastRoomState();
      }
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({ type: 'profile_update', profile });
    }
  }

  broadcastSong(song) {
    this.currentSong = song ? { ...song } : null;
    if (!this.isHost() || !song) return;
    this._broadcastToGuests({
      type: 'song_changed',
      song: this._serializeSong(song)
    });
  }

  broadcastStartConcert(song) {
    if (!this.isHost()) return;
    this.inConcert = true;
    this.lastSyncTimeSec = 0;
    this.currentSong = song ? { ...song } : this.currentSong;
    // Reset squad concert stats for new round
    this.members.forEach((m) => {
      m.points = 0;
      m.armyScore = 0;
      m.combo = 0;
      m.maxCombo = 0;
      m.grade = 'C';
    });
    this._broadcastSquadScores();
    this._broadcastToGuests({
      type: 'start_concert',
      song: this._serializeSong(this.currentSong),
      startAtSec: 0
    });
  }

  broadcastClock(timeSec, playing = true) {
    if (!this.isHost() || !this.inConcert) return;
    const now = performance.now();
    if (now - this.lastClockSentAt < 2400) return;
    this.lastClockSentAt = now;
    this.lastSyncTimeSec = timeSec;
    this._broadcastToGuests({ type: 'sync_clock', t: timeSec, playing });
  }

  broadcastScore(stats) {
    if (!this.isActive()) return;
    const now = performance.now();
    if (now - this.lastScoreSentAt < 1050) return;
    this.lastScoreSentAt = now;

    if (this.isHost()) {
      const me = this.members.get(this.selfId);
      if (me) {
        me.points = Math.max(0, Math.round(stats.points || 0));
        me.armyScore = Math.max(0, Math.min(100, Math.round(stats.armyScore || 0)));
        me.combo = Math.max(0, Math.round(stats.combo || 0));
        me.maxCombo = Math.max(me.maxCombo || 0, Math.round(stats.maxCombo || 0));
        me.grade = stats.grade || me.grade;
        this._broadcastSquadScores();
      }
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({
        type: 'score_update',
        points: stats.points,
        armyScore: stats.armyScore,
        combo: stats.combo,
        maxCombo: stats.maxCombo,
        grade: stats.grade
      });
    }
  }

  sendCheer(text) {
    if (!this.isActive()) return;
    const me = this.members.get(this.selfId);
    const payload = {
      type: 'cheer',
      senderName: me?.name || 'ARMY',
      senderBias: me?.bias || 'OT7',
      text: String(text || 'BORAHAE!').slice(0, 24)
    };
    if (this.isHost()) {
      this._broadcastToGuests(payload);
      this.cb.onCheer?.(payload);
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(payload);
    }
  }

  broadcastFinish() {
    this.inConcert = false;
    if (this.isHost()) {
      this._broadcastToGuests({ type: 'finish_concert' });
    }
  }

  leaveRoom(silent = false) {
    this.inConcert = false;
    if (this.hostConn) {
      try { this.hostConn.close(); } catch { /* ignore */ }
      this.hostConn = null;
    }
    this.guestConns.forEach((conn) => {
      try { conn.close(); } catch { /* ignore */ }
    });
    this.guestConns.clear();
    if (this.peer) {
      try { this.peer.destroy(); } catch { /* ignore */ }
      this.peer = null;
    }
    this.members.clear();
    this.role = null;
    this.code = '';
    this.selfId = '';
    this.status = 'idle';
    if (!silent) {
      this._emitState('Keluar dari room. Mode Solo aktif.');
    }
  }
}
