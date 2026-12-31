import {
  ARMY_BIASES,
  PRESET_CONCERTS,
  getYouTubeThumbUrl,
  parseYouTubeVideoId,
  generateDynamicCues,
  getRankGrade,
  evaluateArmyTier
} from './songs.js';
import { ConcertSensorEngine } from './sensors.js';
import { ConcertRoomManager, sanitizeRoomCode } from './room.js';
import { ConcertAuraEngine } from './crowd-aura.js';

const crowdAura = new ConcertAuraEngine();
let auraVisualTimer = null;
crowdAura.onRoarVisual = (level) => {
  const el = document.getElementById('concert-aura-beams');
  if (!el) return;
  el.classList.add('is-roaring');
  el.classList.toggle('is-mega', level === 'mega');
  if (auraVisualTimer) clearTimeout(auraVisualTimer);
  auraVisualTimer = setTimeout(() => {
    el.classList.remove('is-roaring', 'is-mega');
  }, level === 'mega' ? 2200 : 1400);
};

/* ===================== JUST DANCE-STYLE WHITE-STROKED VECTOR PICTOGRAMS ===================== */
const VECTOR_PICTOGRAMS = {
  wave: `
    <svg viewBox="0 0 80 80" fill="none">
      <path d="M14 26 C26 14, 54 14, 66 26" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
      <path d="M14 26 C26 14, 54 14, 66 26" stroke="#2CE8FF" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M18 18 L12 27 L22 28" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M62 18 L68 27 L58 28" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="40" cy="36" r="10" fill="#2CE8FF" stroke="#FFFFFF" stroke-width="3.5"/>
      <path d="M36 46 L44 46 L43 70 L37 70 Z" fill="#0B1029" stroke="#FFFFFF" stroke-width="3"/>
    </svg>`,
  jump: `
    <svg viewBox="0 0 80 80" fill="none">
      <path d="M22 22 L40 8 L58 22" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M22 22 L40 8 L58 22" stroke="#FF2D8B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="40" cy="34" r="7.5" fill="#FF2D8B" stroke="#FFFFFF" stroke-width="3"/>
      <path d="M18 30 L32 46 L48 46 L62 30" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M18 30 L32 46 L48 46 L62 30" stroke="#FF2D8B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M34 46 L31 68 M46 46 L49 68" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
      <path d="M34 46 L31 68 M46 46 L49 68" stroke="#FF2D8B" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  sing: `
    <svg viewBox="0 0 80 80" fill="none">
      <path d="M18 28 C12 36, 12 48, 18 56 M62 28 C68 36, 68 48, 62 56" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
      <path d="M18 28 C12 36, 12 48, 18 56 M62 28 C68 36, 68 48, 62 56" stroke="#4CFF72" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="31" y="14" width="18" height="30" rx="9" fill="#4CFF72" stroke="#FFFFFF" stroke-width="3.5"/>
      <path d="M24 38 C24 49, 56 49, 56 38 M40 50 L40 68 M29 68 L51 68" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/>
    </svg>`,
  chant: `
    <svg viewBox="0 0 80 80" fill="none">
      <path d="M16 44 L48 24 L48 60 L16 44 Z" fill="#4CFF72" stroke="#FFFFFF" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M24 50 L28 66" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
      <path d="M56 26 L68 18 M58 42 L72 42 M56 58 L68 66" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
      <path d="M56 26 L68 18 M58 42 L72 42 M56 58 L68 66" stroke="#4CFF72" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
  jumbotron: `
    <svg viewBox="0 0 80 80" fill="none">
      <path d="M12 26 L12 14 L26 14 M54 14 L68 14 L68 26 M68 54 L68 66 L54 66 M26 66 L12 66 L12 54" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M12 26 L12 14 L26 14 M54 14 L68 14 L68 26 M68 54 L68 66 L54 66 M26 66 L12 66 L12 54" stroke="#FFB800" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="40" cy="40" r="13" fill="#FFB800" stroke="#FFFFFF" stroke-width="3.5"/>
      <circle cx="40" cy="40" r="5" fill="#070A17"/>
    </svg>`,
  free: `
    <svg viewBox="0 0 80 80" fill="none">
      <rect x="16" y="34" width="8" height="28" rx="4" fill="#2CE8FF" stroke="#FFFFFF" stroke-width="2.5"/>
      <rect x="30" y="18" width="8" height="44" rx="4" fill="#FF2D8B" stroke="#FFFFFF" stroke-width="2.5"/>
      <rect x="44" y="26" width="8" height="36" rx="4" fill="#2CE8FF" stroke="#FFFFFF" stroke-width="2.5"/>
      <rect x="58" y="38" width="8" height="24" rx="4" fill="#FFB800" stroke="#FFFFFF" stroke-width="2.5"/>
    </svg>`
};

/* ===================== STATE ===================== */
const sensors = new ConcertSensorEngine();

const state = {
  selectedSong: PRESET_CONCERTS[0],
  selectedBias: ARMY_BIASES[0],
  playerName: 'ARMY +62',
  inConcert: false,
  ytReady: false,
  ytPlayer: null,
  playerState: -1,
  demoMode: true,
  fallbackClockActive: false,
  fallbackClockStartMs: 0,
  activeCues: [],
  customDurationInjected: false,

  sessionTicks: 0,
  motionSamples: [],
  vocalSamples: [],
  combo: 0,
  maxCombo: 0,
  points: 0,
  comboPopToggle: false,
  lastCelebratedMilestone: 0,
  beatIntervalSec: 0.92,
  nextBeatEvalTime: 0.92,
  beatPeakMotion: 0,
  beatPeakVocal: 0,
  beatPeakWave: 0,
  beatPeakTop: 0,
  consecutiveMisses: 0,
  grooveBeatCounter: 0,
  synergyTicks: 0,
  synergyClears: 0,
  resolvedMissionIdxs: new Set(),
  missionStates: new Map(),
  polaroids: [],
  liveArmyScore: 0,
  lastAnnouncedCueIdx: -1,
  lastPictogramType: '',
  activeSparks: 0
};

let gameTickTimer = null;
let lobbyMeterTimer = null;
let milestoneToastTimer = null;
let comboBreakTimer = null;
let lastResultData = null;
let resultTallyRaf = null;
let resultStageTimers = [];
let resultTallySkipFn = null;
let tallyAudioCtx = null;

/* ===================== DOM REFERENCES ===================== */
const dom = {
  srAnnouncer: document.getElementById('sr-announcer'),

  lobbyView: document.getElementById('lobby-view'),
  concertView: document.getElementById('concert-view'),

  playerNameInput: document.getElementById('player-name'),
  biasPicker: document.getElementById('bias-picker'),
  selectedBiasPill: document.getElementById('selected-bias-pill'),
  heroStageFrame: document.getElementById('hero-stage-frame'),
  stageTabPreset: document.getElementById('stage-tab-preset'),
  stageTabCustom: document.getElementById('stage-tab-custom'),
  customStagePanel: document.getElementById('custom-stage-panel'),
  stageSliderViewport: document.getElementById('stage-slider-viewport'),
  stageSlidePrev: document.getElementById('stage-slide-prev'),
  stageSlideNext: document.getElementById('stage-slide-next'),
  songList: document.getElementById('song-list'),
  customUrlInput: document.getElementById('custom-yt-url'),
  applyCustomUrlBtn: document.getElementById('apply-custom-url-btn'),
  customUrlFeedback: document.getElementById('custom-url-feedback'),

  deckThumb: document.getElementById('deck-thumb'),
  deckDiffTag: document.getElementById('deck-diff-tag'),
  deckBpmTag: document.getElementById('deck-bpm-tag'),
  selectedSongTitle: document.getElementById('selected-song-title'),
  selectedSongStage: document.getElementById('selected-song-stage'),

  sensorStatusTag: document.getElementById('sensor-status-tag'),
  lobbyVideo: document.getElementById('lobby-video'),
  lobbyOverlay: document.getElementById('lobby-overlay'),
  previewPlaceholder: document.getElementById('preview-placeholder'),
  lobbyMotionVal: document.getElementById('lobby-motion-val'),
  lobbyMotionBar: document.getElementById('lobby-motion-bar'),
  lobbyMotionBarWrap: document.getElementById('lobby-motion-bar-wrap'),
  lobbyAudioVal: document.getElementById('lobby-audio-val'),
  lobbyAudioBar: document.getElementById('lobby-audio-bar'),
  lobbyAudioBarWrap: document.getElementById('lobby-audio-bar-wrap'),
  enableSensorsBtn: document.getElementById('enable-sensors-btn'),
  calibrateNoiseBtn: document.getElementById('calibrate-noise-btn'),
  privacyToggle: document.getElementById('privacy-mode-toggle'),
  fullscreenOnStartToggle: document.getElementById('fullscreen-on-start-toggle'),
  sensorTip: document.getElementById('sensor-tip'),
  enterConcertBtn: document.getElementById('enter-concert-btn'),
  demoModeNote: document.getElementById('demo-mode-note'),

  hudRankBadge: document.getElementById('hud-rank-badge'),
  hudRankLetter: document.getElementById('hud-rank-letter'),
  arenaPointsLive: document.getElementById('arena-points-live'),
  arenaScoreLive: document.getElementById('arena-score-live'),
  arenaScoreBar: document.getElementById('arena-score-bar'),
  arenaScoreBarWrap: document.getElementById('arena-score-bar-wrap'),
  rankNodes: document.querySelectorAll('.rank-node'),
  hudStars: document.querySelectorAll('.hud-star'),
  hypeTierLabel: document.getElementById('hype-tier-label'),
  arenaTimeDisplay: document.getElementById('arena-time-display'),
  toggleFullscreenArenaBtn: document.getElementById('toggle-fullscreen-arena-btn'),
  toggleSilhouetteArenaBtn: document.getElementById('toggle-silhouette-arena-btn'),
  finishConcertBtn: document.getElementById('finish-concert-btn'),

  comboStageHud: document.getElementById('combo-stage-hud'),
  judgmentWord: document.getElementById('judgment-word'),
  arenaCombo: document.getElementById('arena-combo'),
  comboHypeTag: document.getElementById('combo-hype-tag'),
  comboBonusTag: document.getElementById('combo-bonus-tag'),
  comboGraceFill: document.getElementById('combo-grace-fill'),
  comboMilestoneToast: document.getElementById('combo-milestone-toast'),
  comboMilestoneText: document.getElementById('combo-milestone-text'),

  stageAmbient: document.getElementById('stage-ambient'),
  sparkLayer: document.getElementById('spark-layer'),
  jumbotronFlash: document.getElementById('jumbotron-flash'),
  stageStatusOverlay: document.getElementById('stage-status-overlay'),
  stageStatusText: document.getElementById('stage-status-text'),
  manualPlayBtn: document.getElementById('manual-play-btn'),
  fallbackClockBtn: document.getElementById('fallback-clock-btn'),
  backToLobbyErrorBtn: document.getElementById('back-to-lobby-error-btn'),

  cueBanner: document.getElementById('cue-banner'),
  cuePictogram: document.getElementById('cue-pictogram'),
  cueBadge: document.getElementById('cue-badge'),
  cueFeedbackChip: document.getElementById('cue-feedback-chip'),
  cueHeadline: document.getElementById('cue-headline'),
  cueSubtext: document.getElementById('cue-subtext'),
  cueProgressFill: document.getElementById('cue-progress-fill'),

  fancamPip: document.getElementById('fancam-pip'),
  pipBiasLabel: document.getElementById('pip-bias-label'),
  pipModeTag: document.getElementById('pip-sensor-mode'),
  fancamCanvas: document.getElementById('fancam-canvas'),
  pipJumbotronBadge: document.getElementById('pip-jumbotron-badge'),
  pipCountdown: document.getElementById('pip-countdown'),
  pipMotionBar: document.getElementById('pip-motion-bar'),
  pipVocalBar: document.getElementById('pip-vocal-bar'),
  demoControlsBar: document.getElementById('demo-controls-bar'),

  openGuideBtn: document.getElementById('open-guide-btn'),
  guideDialog: document.getElementById('guide-dialog'),
  resultDialog: document.getElementById('result-dialog'),

  resSkipBtn: document.getElementById('res-skip-btn'),
  resRevealTheater: document.getElementById('res-reveal-theater'),
  resConfettiLayer: document.getElementById('res-confetti-layer'),
  resTallyStage: document.getElementById('res-tally-stage'),
  resPlayerMeta: document.getElementById('res-player-meta'),
  resRingWrap: document.getElementById('res-ring-wrap'),
  resRingArc: document.getElementById('res-ring-arc'),
  resRankGrade: document.getElementById('res-rank-grade'),
  resTotalScore: document.getElementById('res-total-score'),
  resPtsReveal: document.getElementById('res-pts-reveal'),
  resTotalPoints: document.getElementById('res-total-points'),
  resMaxComboChip: document.getElementById('res-max-combo-chip'),
  resMotionScore: document.getElementById('res-motion-score'),
  resMotionBar: document.getElementById('res-motion-bar'),
  resMissionScore: document.getElementById('res-mission-score'),
  resMissionBar: document.getElementById('res-mission-bar'),
  resVocalScore: document.getElementById('res-vocal-score'),
  resVocalBar: document.getElementById('res-vocal-bar'),
  resComboScore: document.getElementById('res-combo-score'),
  resComboBar: document.getElementById('res-combo-bar'),

  resStampStage: document.getElementById('res-stamp-stage'),
  resSpotlightImg: document.getElementById('res-spotlight-img'),
  resSpotlightCaption: document.getElementById('res-spotlight-caption'),
  resStampText: document.getElementById('res-stamp-text'),

  resCollectorWrap: document.getElementById('res-collector-wrap'),
  cardSerialCode: document.getElementById('card-serial-code'),
  cardJumbotronImg: document.getElementById('card-jumbotron-img'),
  cardStampTitle: document.getElementById('card-stamp-title'),
  cardPhotoCaption: document.getElementById('card-photo-caption'),
  cardPlayerMeta: document.getElementById('card-player-meta'),
  cardRingWrap: document.getElementById('card-ring-wrap'),
  cardRingArc: document.getElementById('card-ring-arc'),
  cardRankGrade: document.getElementById('card-rank-grade'),
  cardTotalScore: document.getElementById('card-total-score'),
  cardTotalPoints: document.getElementById('card-total-points'),
  cardPersonaTag: document.getElementById('card-persona-tag'),
  cardMaxComboChip: document.getElementById('card-max-combo-chip'),
  cardTierQuote: document.getElementById('card-tier-quote'),
  cardMotionScore: document.getElementById('card-motion-score'),
  cardMotionBar: document.getElementById('card-motion-bar'),
  cardMissionScore: document.getElementById('card-mission-score'),
  cardMissionBar: document.getElementById('card-mission-bar'),
  cardVocalScore: document.getElementById('card-vocal-score'),
  cardVocalBar: document.getElementById('card-vocal-bar'),
  cardComboScore: document.getElementById('card-combo-score'),
  cardComboBar: document.getElementById('card-combo-bar'),

  introOverlay: document.getElementById('intro-stopmotion'),
  smFxLayer: document.getElementById('sm-fx-layer'),
  introSkipBtn: document.getElementById('intro-skip-btn'),
  smFrameCode: document.getElementById('sm-frame-code'),
  smKicker: document.getElementById('sm-kicker'),
  smHeadline: document.getElementById('sm-headline'),
  replayIntroBtn: document.getElementById('replay-intro-btn'),

  downloadTicketBtn: document.getElementById('download-ticket-btn'),
  replayRevealBtn: document.getElementById('replay-reveal-btn'),
  replaySongBtn: document.getElementById('replay-song-btn'),
  backLobbyBtn: document.getElementById('back-lobby-btn'),

  openRoomBtn: document.getElementById('open-room-btn'),
  openRoomLabel: document.getElementById('open-room-label'),
  roomDialog: document.getElementById('room-dialog'),
  roomSetupPanel: document.getElementById('room-setup-panel'),
  roomActivePanel: document.getElementById('room-active-panel'),
  createRoomBtn: document.getElementById('create-room-btn'),
  roomCodeInput: document.getElementById('room-code-input'),
  joinRoomBtn: document.getElementById('join-room-btn'),
  roomRoleBadge: document.getElementById('room-role-badge'),
  roomCodeDisplay: document.getElementById('room-code-display'),
  copyRoomLinkBtn: document.getElementById('copy-room-link-btn'),
  copyRoomCodeBtn: document.getElementById('copy-room-code-btn'),
  roomStageLabel: document.getElementById('room-stage-label'),
  roomMemberCount: document.getElementById('room-member-count'),
  roomMemberList: document.getElementById('room-member-list'),
  leaveRoomBtn: document.getElementById('leave-room-btn'),
  roomStatusNote: document.getElementById('room-status-note'),

  squadHud: document.getElementById('squad-hud'),
  squadHudCode: document.getElementById('squad-hud-code'),
  squadHudCount: document.getElementById('squad-hud-count'),
  squadLeaderboard: document.getElementById('squad-leaderboard'),
  roomCheerToast: document.getElementById('room-cheer-toast'),
  roomCheerSender: document.getElementById('room-cheer-sender'),
  roomCheerText: document.getElementById('room-cheer-text'),
  resSquadPodium: document.getElementById('res-squad-podium'),
  resSquadList: document.getElementById('res-squad-list'),

  sideRoomStatusPill: document.getElementById('side-room-status-pill'),
  sideRoomIdle: document.getElementById('side-room-idle'),
  sideRoomActive: document.getElementById('side-room-active'),
  sideCreateRoomBtn: document.getElementById('side-create-room-btn'),
  sideRoomCodeInput: document.getElementById('side-room-code-input'),
  sideJoinRoomBtn: document.getElementById('side-join-room-btn'),
  sideRoomCodeVal: document.getElementById('side-room-code-val'),
  sideRoomMemberPill: document.getElementById('side-room-member-pill'),
  sideCopyRoomLinkBtn: document.getElementById('side-copy-room-link-btn'),
  sideManageRoomBtn: document.getElementById('side-manage-room-btn'),
  sideRoomNote: document.getElementById('side-room-note')
};

let introTimers = [];
let introOnComplete = null;
let cheerToastTimer = null;
let lastRoomState = { status: 'idle', role: null, code: '', inviteUrl: '', members: [] };

const room = new ConcertRoomManager({
  onStateChange: (roomState) => handleRoomStateChange(roomState),
  onSongSync: (syncedSong) => handleSyncedSongFromHost(syncedSong),
  onStartConcert: (syncedSong, startAtSec) => handleSyncedStartFromHost(syncedSong, startAtSec),
  onClockSync: (hostTimeSec, hostPlaying) => handleSyncedClockFromHost(hostTimeSec, hostPlaying),
  onSquadUpdate: (members) => renderSquadLeaderboard(members),
  onCheer: (payload) => showRoomCheerToast(payload),
  onFinishConcert: () => {
    if (state.inConcert) finishConcertAndScore(true);
  }
});

/* ===================== INITIALIZATION ===================== */
function init() {
  renderBiasPicker();
  renderSongCards();
  selectSong(state.selectedSong, false);
  setPictogram('free');
  bindEvents();
  setupDialogLightDismissFallback();
  loadYouTubeApi();
  startLobbyMeterUpdates();

  const hasInviteCode = checkUrlRoomInvite();
  if (!hasInviteCode) {
    playStopMotionIntro();
  } else {
    closeStopMotionIntro(true);
  }
}

/* ===================== STAGE SLIDER DOCK & CUSTOM STAGE PANEL (ZERO-SCROLL SWAP) ===================== */
function toggleCustomStagePanel(forceOpen) {
  if (!dom.customStagePanel) return;
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : dom.customStagePanel.hidden;
  dom.customStagePanel.hidden = !shouldOpen;
  if (dom.stageSliderViewport) {
    dom.stageSliderViewport.hidden = shouldOpen;
  }
  if (dom.stageTabCustom) {
    dom.stageTabCustom.setAttribute('aria-expanded', String(shouldOpen));
  }
  if (dom.stageTabPreset) {
    dom.stageTabPreset.classList.toggle('is-active', !shouldOpen);
    dom.stageTabPreset.setAttribute('aria-pressed', String(!shouldOpen));
  }
  if (shouldOpen && dom.customUrlInput) {
    requestAnimationFrame(() => dom.customUrlInput.focus());
  }
}

/* ===================== WATCH PARTY / MULTI-SCREEN ROOM CONTROLLER ===================== */
function getCurrentPlayerProfile() {
  const name = (dom.playerNameInput?.value || 'ARMY +62').trim() || 'ARMY +62';
  return {
    name,
    bias: state.selectedBias.label,
    ready: Boolean(sensors.hasCamera || sensors.hasMic)
  };
}

function setRoomStatus(text, isError = false) {
  if (dom.roomStatusNote) {
    dom.roomStatusNote.textContent = text;
    dom.roomStatusNote.classList.toggle('is-error', isError);
  }
  if (dom.sideRoomNote) {
    dom.sideRoomNote.textContent = text;
    dom.sideRoomNote.classList.toggle('is-error', isError);
    dom.sideRoomNote.hidden = !text;
  }
}

function updateRoomStartButtonLabel() {
  const inner = dom.enterConcertBtn?.querySelector('.start-btn-inner');
  if (!inner) return;
  if (room.isHost()) {
    const count = Math.max(1, lastRoomState.members.length);
    inner.textContent = `START CONCERT · SQUAD (${count})`;
  } else if (room.isGuest()) {
    inner.textContent = 'READY · TUNGGU HOST';
  } else {
    inner.textContent = 'START CONCERT';
  }
}

function handleRoomStateChange(roomState) {
  lastRoomState = roomState;
  const active = roomState.status === 'connected';
  const count = roomState.members.length;

  if (dom.openRoomBtn) {
    dom.openRoomBtn.classList.toggle('is-live', active);
  }
  if (dom.openRoomLabel) {
    dom.openRoomLabel.textContent = active
      ? `ROOM ${roomState.code} · ${count}`
      : roomState.status === 'connecting'
        ? 'CONNECTING...'
        : 'WATCH PARTY';
  }

  if (dom.sideRoomStatusPill) {
    dom.sideRoomStatusPill.textContent = active
      ? (roomState.role === 'host' ? `HOST · ${roomState.code}` : `SQUAD · ${roomState.code}`)
      : roomState.status === 'connecting'
        ? 'CONNECTING'
        : 'SOLO';
    dom.sideRoomStatusPill.classList.toggle('is-live', active);
    dom.sideRoomStatusPill.classList.toggle('is-idle', !active);
  }
  if (dom.sideRoomIdle) dom.sideRoomIdle.hidden = active;
  if (dom.sideRoomActive) dom.sideRoomActive.hidden = !active;
  if (active) {
    if (dom.sideRoomCodeVal) dom.sideRoomCodeVal.textContent = roomState.code;
    if (dom.sideRoomMemberPill) dom.sideRoomMemberPill.textContent = `${count} / 8 ARMY`;
  }

  if (dom.roomSetupPanel) dom.roomSetupPanel.hidden = active;
  if (dom.roomActivePanel) dom.roomActivePanel.hidden = !active;

  if (active) {
    if (dom.roomCodeDisplay) dom.roomCodeDisplay.textContent = roomState.code;
    if (dom.roomRoleBadge) {
      dom.roomRoleBadge.textContent = roomState.role === 'host' ? 'HOST ROOM' : 'SQUAD MEMBER';
      dom.roomRoleBadge.classList.toggle('is-guest', roomState.role !== 'host');
    }
    if (dom.roomStageLabel && state.selectedSong) {
      dom.roomStageLabel.textContent = `${state.selectedSong.title.toUpperCase()} · ${state.selectedSong.stage}`;
    }
    if (dom.roomMemberCount) {
      dom.roomMemberCount.textContent = `${count} / 8 ARMY`;
    }
    renderRoomRoster(roomState.members, roomState.selfId);
    renderSquadLeaderboard(roomState.members);
  } else if (dom.squadHud) {
    dom.squadHud.hidden = true;
  }

  if (roomState.note) {
    setRoomStatus(roomState.note, roomState.status === 'error');
  }
  updateRoomStartButtonLabel();
}

function renderRoomRoster(members, selfId) {
  if (!dom.roomMemberList) return;
  dom.roomMemberList.innerHTML = '';
  members.forEach((m) => {
    const li = document.createElement('li');
    li.className = `room-member-item ${m.id === selfId ? 'is-self' : ''}`;
    const nameSpan = document.createElement('span');
    nameSpan.className = 'room-member-name';
    nameSpan.textContent = `${m.name}${m.id === selfId ? ' (KAMU)' : ''}`;

    const tags = document.createElement('span');
    tags.className = 'room-member-tags';

    if (m.isHost) {
      const hostTag = document.createElement('span');
      hostTag.className = 'room-tag-pill is-host';
      hostTag.textContent = 'HOST';
      tags.appendChild(hostTag);
    }
    const biasTag = document.createElement('span');
    biasTag.className = 'room-tag-pill';
    biasTag.textContent = m.bias || 'OT7';
    tags.appendChild(biasTag);

    li.append(nameSpan, tags);
    dom.roomMemberList.appendChild(li);
  });
}

function renderSquadLeaderboard(members) {
  if (!room.isActive()) return;
  if (dom.squadHudCode) dom.squadHudCode.textContent = room.code;
  if (dom.squadHudCount) dom.squadHudCount.textContent = `${members.length} ARMY`;

  if (dom.squadLeaderboard) {
    dom.squadLeaderboard.innerHTML = '';
    members.slice(0, 6).forEach((m, idx) => {
      const li = document.createElement('li');
      li.className = `squad-row ${m.id === room.selfId ? 'is-self' : ''}`;
      const rankEl = document.createElement('span');
      rankEl.className = 'squad-rank';
      rankEl.textContent = `#${idx + 1}`;
      const nameEl = document.createElement('span');
      nameEl.className = 'squad-name';
      nameEl.textContent = m.name;
      const ptsEl = document.createElement('span');
      ptsEl.className = 'squad-pts';
      ptsEl.textContent = `${(m.points || 0).toLocaleString('en-US')} · ${m.combo || 0}x`;
      li.append(rankEl, nameEl, ptsEl);
      dom.squadLeaderboard.appendChild(li);
    });
  }
}

function showRoomCheerToast(payload) {
  if (!dom.roomCheerToast || !state.inConcert) return;
  if (dom.roomCheerSender) {
    dom.roomCheerSender.textContent = `${payload.senderName || 'ARMY'} (${payload.senderBias || 'OT7'})`;
  }
  if (dom.roomCheerText) {
    dom.roomCheerText.textContent = payload.text || 'BORAHAE!';
  }
  dom.roomCheerToast.hidden = false;
  crowdAura.triggerRoar('hype');
  if (cheerToastTimer) clearTimeout(cheerToastTimer);
  cheerToastTimer = setTimeout(() => {
    dom.roomCheerToast.hidden = true;
  }, 2100);
}

function resolveSyncedSongObject(synced) {
  if (!synced) return state.selectedSong;
  const preset = PRESET_CONCERTS.find((s) => s.id === synced.id || s.videoId === synced.videoId);
  if (preset) return preset;
  return {
    id: synced.id || `custom-${synced.videoId}`,
    videoId: synced.videoId,
    title: synced.title || 'Custom Stage',
    stage: synced.stage || `YouTube ID · ${synced.videoId}`,
    channel: synced.channel || 'CUSTOM',
    bpm: synced.bpm || 120,
    difficulty: synced.difficulty || 3,
    diffLabel: synced.diffLabel || 'CUSTOM',
    durationHint: synced.durationHint || 210,
    isCustom: true,
    cues: generateDynamicCues(synced.durationHint || 210)
  };
}

function handleSyncedSongFromHost(syncedSong) {
  const resolved = resolveSyncedSongObject(syncedSong);
  selectSong(resolved, true, true);
  if (dom.roomStageLabel) {
    dom.roomStageLabel.textContent = `${resolved.title.toUpperCase()} · ${resolved.stage}`;
  }
}

function handleSyncedStartFromHost(syncedSong, startAtSec = 0) {
  if (syncedSong) {
    const resolved = resolveSyncedSongObject(syncedSong);
    selectSong(resolved, false, true);
  }
  if (dom.roomDialog && dom.roomDialog.open) {
    dom.roomDialog.close();
  }
  if (dom.fullscreenOnStartToggle && dom.fullscreenOnStartToggle.checked) {
    requestStageFullscreen();
  }
  if (startAtSec > 4) {
    enterConcertArena();
    setTimeout(() => {
      if (state.ytPlayer && typeof state.ytPlayer.seekTo === 'function') {
        state.ytPlayer.seekTo(startAtSec, true);
      }
    }, 1400);
  } else {
    launchConcertWithIntro();
  }
}

function handleSyncedClockFromHost(hostTimeSec) {
  if (!state.inConcert || !room.isGuest()) return;
  if (state.ytPlayer && typeof state.ytPlayer.getCurrentTime === 'function' && typeof state.ytPlayer.seekTo === 'function') {
    const myTime = state.ytPlayer.getCurrentTime() || 0;
    if (Math.abs(myTime - hostTimeSec) > 2.2) {
      state.ytPlayer.seekTo(hostTimeSec, true);
    }
  }
}

function checkUrlRoomInvite() {
  const params = new URLSearchParams(window.location.search);
  const rawCode = sanitizeRoomCode(params.get('room'));
  if (!rawCode || rawCode.length < 4) return false;
  if (dom.roomCodeInput) dom.roomCodeInput.value = rawCode;
  if (dom.roomDialog && !dom.roomDialog.open) {
    setRoomStatus(`Undangan Room ${rawCode} terdeteksi! Klik GABUNG untuk nonton bareng.`);
    dom.roomDialog.showModal();
  }
  return true;
}

/* ===================== ULTRA-LIGHTWEIGHT FESTIVE STOP-MOTION INTRO ===================== */
function spawnIntroSparkBurst(count = 34) {
  if (!dom.smFxLayer) return;
  const palette = ['#2CE8FF', '#FF2D8B', '#FFB800', '#A855F7', '#4CFF72', '#FFFFFF'];
  const frag = document.createDocumentFragment();
  const isMobile = window.innerWidth < 680;
  const total = isMobile ? Math.round(count * 0.65) : count;

  for (let i = 0; i < total; i++) {
    const el = document.createElement('span');
    const isStar = i % 3 === 0;
    const isRibbon = !isStar && i % 2 === 0;
    el.className = isStar
      ? 'confetti-shard is-star'
      : isRibbon
        ? 'confetti-shard is-ribbon'
        : 'confetti-shard';

    const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.32;
    const distX = 24 + Math.random() * 34;
    const distY = 20 + Math.random() * 30;
    const tx = Math.cos(angle) * distX;
    const ty = Math.sin(angle) * distY;

    el.style.setProperty('--sx', `${48 + (Math.random() - 0.5) * 8}vw`);
    el.style.setProperty('--sy', `${45 + (Math.random() - 0.5) * 8}vh`);
    el.style.setProperty('--tx', `${tx.toFixed(1)}vw`);
    el.style.setProperty('--ty', `${ty.toFixed(1)}vh`);
    if (isRibbon) {
      el.style.setProperty('--mx', `${(tx * 0.58).toFixed(1)}vw`);
      el.style.setProperty('--my', `${(ty * 0.58 - 10).toFixed(1)}vh`);
    }
    el.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 520)}deg`);
    el.style.setProperty('--c', palette[i % palette.length]);
    el.style.setProperty('--w', `${isStar ? 14 + Math.round(Math.random() * 6) : 10 + Math.round(Math.random() * 6)}px`);
    el.style.setProperty('--h', `${5 + Math.round(Math.random() * 4)}px`);
    el.style.setProperty('--dur', `${(0.75 + Math.random() * 0.45).toFixed(2)}s`);
    el.style.setProperty('--delay', `${Math.round(Math.random() * 90)}ms`);
    frag.appendChild(el);
  }
  dom.smFxLayer.appendChild(frag);
}

function flushIntroCompletion() {
  if (typeof introOnComplete === 'function') {
    const cb = introOnComplete;
    introOnComplete = null;
    cb();
  }
}

function closeStopMotionIntro(immediate = false) {
  introTimers.forEach((id) => clearTimeout(id));
  introTimers = [];
  if (!dom.introOverlay || dom.introOverlay.hidden) {
    flushIntroCompletion();
    return;
  }

  if (immediate) {
    if (dom.smFxLayer) dom.smFxLayer.innerHTML = '';
    dom.introOverlay.classList.remove('is-exiting');
    dom.introOverlay.hidden = true;
    flushIntroCompletion();
    return;
  }

  dom.introOverlay.classList.add('is-exiting');
  const exitId = setTimeout(() => {
    if (dom.smFxLayer) dom.smFxLayer.innerHTML = '';
    dom.introOverlay.hidden = true;
    dom.introOverlay.classList.remove('is-exiting');
    flushIntroCompletion();
  }, 260);
  introTimers.push(exitId);
}

function playStopMotionIntro(options = {}) {
  const mode = options.mode || 'web';
  const onComplete = typeof options.onComplete === 'function' ? options.onComplete : null;
  introOnComplete = onComplete;

  if (!dom.introOverlay) {
    flushIntroCompletion();
    return;
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    closeStopMotionIntro(true);
    return;
  }

  introTimers.forEach((id) => clearTimeout(id));
  introTimers = [];
  if (dom.smFxLayer) dom.smFxLayer.innerHTML = '';

  const song = state.selectedSong;
  const squadCount = room.isActive() ? Math.max(1, room.getMemberList().length) : 0;

  const frames = mode === 'concert'
    ? [
        { frame: 1, code: 'STAGE 01 / 06', kicker: `${(song?.stage || 'CONCERT STAGE').toUpperCase()}`, headline: 'LIGHTS OUT', at: 0 },
        { frame: 2, code: 'STAGE 02 / 06', kicker: squadCount > 0 ? `WATCH PARTY · ${squadCount} ARMY READY` : `BIAS · ${state.selectedBias.label}`, headline: '03', at: 420 },
        { frame: 4, code: 'STAGE 03 / 06', kicker: 'ARMY BOMB UP · HANDS READY!', headline: '02', at: 840, burst: 22 },
        { frame: 6, code: 'STAGE 04 / 06', kicker: 'MAKE SOME NOISE!', headline: '01', at: 1260, burst: 28 },
        { frame: 7, code: 'STAGE 05 / 06', kicker: `${song?.diffLabel || 'LIVE'} · ${song?.bpm || 120} BPM`, headline: (song?.title || 'BTS LIVE').toUpperCase(), at: 1680, burst: 36 },
        { frame: 8, code: 'STAGE 06 / 06', kicker: 'ARMY STAGE LIVE · ON AIR', headline: 'SHOWTIME!!', at: 2180 }
      ]
    : [
        { frame: 1, code: 'FRM 01 / 08', kicker: 'STADIUM LIGHTS OUT', headline: '03', at: 0 },
        { frame: 2, code: 'FRM 02 / 08', kicker: 'PURPLE OCEAN AWAKENS', headline: '02', at: 380 },
        { frame: 3, code: 'FRM 03 / 08', kicker: 'MAKE SOME NOISE!', headline: '01', at: 760 },
        { frame: 4, code: 'FRM 04 / 08', kicker: 'LIGHTSTICK WAVE · HANDS UP!', headline: 'GO!!', at: 1140 },
        { frame: 5, code: 'FRM 05 / 08', kicker: 'DANCE · SING · FANCHANT', headline: 'SEBERAPA', at: 1540 },
        { frame: 6, code: 'FRM 06 / 08', kicker: 'PROVE YOUR VIBE!', headline: 'ARMY', at: 1940, burst: 30 },
        { frame: 7, code: 'FRM 07 / 08', kicker: 'WARGA +62 · OT7', headline: 'KAH KAMU?!', at: 2340, burst: 38 },
        { frame: 8, code: 'FRM 08 / 08', kicker: 'BTS FAN CONCERT SIMULATOR', headline: 'ARMY STAGE LIVE', at: 2780 }
      ];

  const totalDurationMs = mode === 'concert' ? 2760 : 3480;

  dom.introOverlay.classList.remove('is-exiting');
  dom.introOverlay.hidden = false;

  frames.forEach((f) => {
    const id = setTimeout(() => {
      if (!dom.introOverlay || dom.introOverlay.hidden) return;
      dom.introOverlay.dataset.frame = String(f.frame);
      if (dom.smFrameCode) dom.smFrameCode.textContent = f.code;
      if (dom.smKicker) dom.smKicker.textContent = f.kicker;
      if (dom.smHeadline) dom.smHeadline.textContent = f.headline;
      if (f.burst) spawnIntroSparkBurst(f.burst);
    }, f.at);
    introTimers.push(id);
  });

  // Cleanly exit into lobby or concert arena leaving zero active animations or particles behind
  introTimers.push(setTimeout(() => closeStopMotionIntro(false), totalDurationMs));
}

function launchConcertWithIntro() {
  playStopMotionIntro({
    mode: 'concert',
    onComplete: () => enterConcertArena()
  });
}

function announce(text) {
  dom.srAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    dom.srAnnouncer.textContent = text;
  });
}

function formatTime(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function formatPoints(pts) {
  return String(Math.floor(pts || 0)).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function setPictogram(type) {
  if (state.lastPictogramType === type) return;
  state.lastPictogramType = type;
  dom.cuePictogram.innerHTML = VECTOR_PICTOGRAMS[type] || VECTOR_PICTOGRAMS.free;
}

/* ===================== BIAS & 16:9 STAGE CARDS ===================== */
function renderBiasPicker() {
  dom.biasPicker.innerHTML = '';
  ARMY_BIASES.forEach((bias) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bias-chip';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.selectedBias.id === bias.id));
    btn.dataset.biasId = bias.id;
    btn.textContent = bias.label;

    btn.addEventListener('click', () => {
      state.selectedBias = bias;
      dom.selectedBiasPill.textContent = bias.label;
      dom.biasPicker.querySelectorAll('.bias-chip').forEach((chip) => {
        chip.setAttribute('aria-checked', String(chip.dataset.biasId === bias.id));
      });
      room.updateProfile(getCurrentPlayerProfile());
    });

    dom.biasPicker.appendChild(btn);
  });
}

function renderSongCards() {
  dom.songList.innerHTML = '';
  PRESET_CONCERTS.forEach((song) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-tile';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.selectedSong.id === song.id));
    btn.dataset.songId = song.id;

    let diffBarsHtml = '';
    for (let i = 1; i <= 4; i++) {
      const on = i <= song.difficulty;
      const hard = song.difficulty >= 3 && on;
      diffBarsHtml += `<span class="diff-bar-seg ${on ? 'is-on' : ''} ${hard ? 'is-hard' : ''}"></span>`;
    }

    btn.innerHTML = `
      <div class="tile-media">
        <img src="${getYouTubeThumbUrl(song.videoId)}" alt="${song.title} stage" class="tile-thumb" loading="lazy">
        <div class="tile-scrim"></div>
        <div class="tile-overlay-text">
          <div>
            <p class="tile-title">${song.title}</p>
            <p class="tile-sub">${song.stage} · ${song.channel}</p>
          </div>
          <span class="tile-bpm">${song.bpm} BPM</span>
        </div>
      </div>
      <div class="tile-meta-row">
        <span class="diff-bars">${diffBarsHtml}<span class="diff-text">${song.diffLabel}</span></span>
        <span class="tile-duration">${formatTime(song.durationHint)}</span>
      </div>
    `;

    btn.addEventListener('click', () => {
      if (room.isGuest()) {
        setRoomStatus('Hanya Host Room yang bisa mengganti stage saat sedang Watch Party.', false);
        if (dom.roomDialog && !dom.roomDialog.open) dom.roomDialog.showModal();
        return;
      }
      selectSong(song, true);
      toggleCustomStagePanel(false);
    });
    dom.songList.appendChild(btn);
  });
}

function selectSong(song, animateHero = true, fromSync = false) {
  state.selectedSong = song;
  // Use higher-res hqdefault for the large Hero Preview with fallback to mqdefault
  dom.deckThumb.onerror = () => {
    dom.deckThumb.onerror = null;
    dom.deckThumb.src = getYouTubeThumbUrl(song.videoId);
  };
  dom.deckThumb.src = `https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg`;
  dom.deckDiffTag.textContent = song.diffLabel || 'CUSTOM';
  dom.deckBpmTag.textContent = song.bpm ? `${song.bpm} BPM` : 'LIVE';
  dom.selectedSongTitle.textContent = song.title;
  dom.selectedSongStage.textContent = `${song.stage}${song.channel ? ` · ${song.channel}` : ''}`;

  if (dom.roomStageLabel) {
    dom.roomStageLabel.textContent = `${song.title.toUpperCase()} · ${song.stage}`;
  }

  if (animateHero && dom.heroStageFrame) {
    dom.heroStageFrame.classList.remove('is-switching');
    void dom.heroStageFrame.offsetWidth;
    dom.heroStageFrame.classList.add('is-switching');
  }

  dom.songList.querySelectorAll('.stage-tile').forEach((card) => {
    const active = card.dataset.songId === song.id;
    card.setAttribute('aria-checked', String(active));
    if (active && animateHero) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  });

  if (!fromSync && room.isHost()) {
    room.broadcastSong(song);
  }
}

/* ===================== EVENTS ===================== */
function bindEvents() {
  const lockLandscapeBtn = document.getElementById('lock-landscape-btn');
  const continuePortraitBtn = document.getElementById('continue-portrait-btn');
  const rotateStatusHint = document.getElementById('rotate-status-hint');

  if (lockLandscapeBtn) {
    lockLandscapeBtn.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          await screen.orientation.lock('landscape');
          return;
        }
      } catch {
        // Fallback hint when browser blocks orientation lock (e.g., iOS Safari)
      }
      if (rotateStatusHint) {
        rotateStatusHint.textContent = 'Putar HP secara manual ke posisi miring (aktifkan Auto-Rotate di HP).';
        rotateStatusHint.hidden = false;
      }
    });
  }

  if (continuePortraitBtn) {
    continuePortraitBtn.addEventListener('click', () => {
      document.body.classList.add('allow-portrait');
    });
  }

  if (dom.openRoomBtn && dom.roomDialog) {
    dom.openRoomBtn.addEventListener('click', () => {
      dom.roomDialog.showModal();
    });
  }

  const handleCreateRoom = async () => {
    if (dom.createRoomBtn) {
      dom.createRoomBtn.disabled = true;
      dom.createRoomBtn.textContent = 'MEMBUAT ROOM...';
    }
    if (dom.sideCreateRoomBtn) {
      dom.sideCreateRoomBtn.disabled = true;
      dom.sideCreateRoomBtn.textContent = 'MEMBUAT...';
    }
    try {
      await room.createRoom(getCurrentPlayerProfile(), state.selectedSong);
    } catch (err) {
      setRoomStatus(err.message || 'Gagal membuat room.', true);
    } finally {
      if (dom.createRoomBtn) {
        dom.createRoomBtn.disabled = false;
        dom.createRoomBtn.textContent = 'BUAT ROOM SEKARANG';
      }
      if (dom.sideCreateRoomBtn) {
        dom.sideCreateRoomBtn.disabled = false;
        dom.sideCreateRoomBtn.textContent = 'BUAT ROOM';
      }
    }
  };

  if (dom.createRoomBtn) {
    dom.createRoomBtn.addEventListener('click', handleCreateRoom);
  }
  if (dom.sideCreateRoomBtn) {
    dom.sideCreateRoomBtn.addEventListener('click', handleCreateRoom);
  }

  const doJoinRoom = async (inputEl = dom.roomCodeInput) => {
    if (!inputEl) return;
    const code = sanitizeRoomCode(inputEl.value);
    inputEl.value = code;
    if (dom.roomCodeInput && dom.roomCodeInput !== inputEl) dom.roomCodeInput.value = code;
    if (dom.sideRoomCodeInput && dom.sideRoomCodeInput !== inputEl) dom.sideRoomCodeInput.value = code;
    if (code.length < 4) {
      setRoomStatus('Masukkan kode room 4 huruf dari Host ya!', true);
      inputEl.focus();
      return;
    }
    if (dom.joinRoomBtn) {
      dom.joinRoomBtn.disabled = true;
      dom.joinRoomBtn.textContent = 'MASUK...';
    }
    if (dom.sideJoinRoomBtn) {
      dom.sideJoinRoomBtn.disabled = true;
      dom.sideJoinRoomBtn.textContent = '...';
    }
    try {
      await room.joinRoom(code, getCurrentPlayerProfile());
    } catch (err) {
      setRoomStatus(err.message || 'Gagal masuk room.', true);
    } finally {
      if (dom.joinRoomBtn) {
        dom.joinRoomBtn.disabled = false;
        dom.joinRoomBtn.textContent = 'GABUNG ›';
      }
      if (dom.sideJoinRoomBtn) {
        dom.sideJoinRoomBtn.disabled = false;
        dom.sideJoinRoomBtn.textContent = 'GABUNG';
      }
    }
  };

  if (dom.joinRoomBtn) {
    dom.joinRoomBtn.addEventListener('click', () => doJoinRoom(dom.roomCodeInput));
  }
  if (dom.sideJoinRoomBtn) {
    dom.sideJoinRoomBtn.addEventListener('click', () => doJoinRoom(dom.sideRoomCodeInput));
  }
  if (dom.roomCodeInput) {
    dom.roomCodeInput.addEventListener('input', () => {
      dom.roomCodeInput.value = sanitizeRoomCode(dom.roomCodeInput.value);
    });
    dom.roomCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        doJoinRoom(dom.roomCodeInput);
      }
    });
  }
  if (dom.sideRoomCodeInput) {
    dom.sideRoomCodeInput.addEventListener('input', () => {
      dom.sideRoomCodeInput.value = sanitizeRoomCode(dom.sideRoomCodeInput.value);
    });
    dom.sideRoomCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        doJoinRoom(dom.sideRoomCodeInput);
      }
    });
  }

  const copyInviteLink = async (btn, idleText) => {
    if (!lastRoomState.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(lastRoomState.inviteUrl);
      if (btn) btn.textContent = 'TERSALIN!';
      setRoomStatus('Link undangan disalin! Kirim ke WhatsApp/Discord temanmu.');
      setTimeout(() => { if (btn) btn.textContent = idleText; }, 1800);
    } catch {
      setRoomStatus(`Link Room: ${lastRoomState.inviteUrl}`);
    }
  };

  if (dom.copyRoomLinkBtn) {
    dom.copyRoomLinkBtn.addEventListener('click', () => copyInviteLink(dom.copyRoomLinkBtn, 'COPY LINK UNDANGAN'));
  }
  if (dom.sideCopyRoomLinkBtn) {
    dom.sideCopyRoomLinkBtn.addEventListener('click', () => copyInviteLink(dom.sideCopyRoomLinkBtn, 'SALIN LINK'));
  }
  if (dom.sideManageRoomBtn && dom.roomDialog) {
    dom.sideManageRoomBtn.addEventListener('click', () => {
      dom.roomDialog.showModal();
    });
  }

  if (dom.copyRoomCodeBtn) {
    dom.copyRoomCodeBtn.addEventListener('click', async () => {
      if (!lastRoomState.code) return;
      try {
        await navigator.clipboard.writeText(lastRoomState.code);
        dom.copyRoomCodeBtn.textContent = 'TERSALIN!';
        setTimeout(() => { dom.copyRoomCodeBtn.textContent = 'COPY KODE'; }, 1600);
      } catch {
        setRoomStatus(`Kode Room: ${lastRoomState.code}`);
      }
    });
  }

  if (dom.leaveRoomBtn) {
    dom.leaveRoomBtn.addEventListener('click', () => {
      room.leaveRoom();
    });
  }

  if (dom.playerNameInput) {
    dom.playerNameInput.addEventListener('change', () => {
      room.updateProfile(getCurrentPlayerProfile());
    });
  }

  if (dom.squadHud) {
    dom.squadHud.querySelectorAll('.cheer-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        room.sendCheer(btn.dataset.cheer || 'BORAHAE!');
      });
    });
  }

  if (dom.stageTabPreset) {
    dom.stageTabPreset.addEventListener('click', () => {
      toggleCustomStagePanel(false);
    });
  }
  if (dom.stageTabCustom) {
    dom.stageTabCustom.addEventListener('click', () => {
      toggleCustomStagePanel();
    });
  }
  if (dom.stageSlidePrev && dom.songList) {
    dom.stageSlidePrev.addEventListener('click', () => {
      dom.songList.scrollBy({ left: -280, behavior: 'smooth' });
    });
  }
  if (dom.stageSlideNext && dom.songList) {
    dom.stageSlideNext.addEventListener('click', () => {
      dom.songList.scrollBy({ left: 280, behavior: 'smooth' });
    });
  }
  if (dom.introSkipBtn) {
    dom.introSkipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeStopMotionIntro(false);
    });
  }
  if (dom.introOverlay) {
    dom.introOverlay.addEventListener('click', () => closeStopMotionIntro(false));
  }
  if (dom.replayIntroBtn) {
    dom.replayIntroBtn.addEventListener('click', () => playStopMotionIntro());
  }
  window.addEventListener('keydown', (e) => {
    if (dom.introOverlay && !dom.introOverlay.hidden && (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      closeStopMotionIntro(false);
    }
  });

  dom.openGuideBtn.addEventListener('click', () => dom.guideDialog.showModal());

  [dom.guideDialog, dom.resultDialog, dom.roomDialog].filter(Boolean).forEach((dlg) => {
    dlg.addEventListener('close', () => {
      dlg.returnValue = '';
      if (dlg === dom.resultDialog) cancelResultTally();
    });
  });

  if (dom.resSkipBtn) {
    dom.resSkipBtn.addEventListener('click', skipResultTally);
  }
  if (dom.resRevealTheater) {
    dom.resRevealTheater.addEventListener('click', skipResultTally);
  }

  dom.applyCustomUrlBtn.addEventListener('click', handleCustomYouTubeUrl);
  dom.customUrlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCustomYouTubeUrl();
    }
  });

  dom.enableSensorsBtn.addEventListener('click', handleEnableSensors);
  dom.calibrateNoiseBtn.addEventListener('click', handleCalibrateNoise);

  dom.privacyToggle.addEventListener('change', (e) => {
    sensors.setPrivacyMode(e.target.checked);
    dom.toggleSilhouetteArenaBtn.setAttribute('aria-pressed', String(e.target.checked));
  });

  dom.toggleSilhouetteArenaBtn.addEventListener('click', () => {
    const next = !sensors.privacyMode;
    sensors.setPrivacyMode(next);
    dom.privacyToggle.checked = next;
    dom.toggleSilhouetteArenaBtn.setAttribute('aria-pressed', String(next));
  });

  const toggleCrowdBtn = document.getElementById('toggle-crowd-aura-btn');
  if (toggleCrowdBtn) {
    toggleCrowdBtn.addEventListener('click', () => {
      const on = crowdAura.toggle();
      toggleCrowdBtn.textContent = on ? 'CROWD: ON' : 'CROWD: OFF';
      toggleCrowdBtn.classList.toggle('is-active', on);
      toggleCrowdBtn.setAttribute('aria-pressed', String(on));
    });
  }

  if (dom.toggleFullscreenArenaBtn) {
    dom.toggleFullscreenArenaBtn.addEventListener('click', toggleConcertFullscreen);
  }
  document.addEventListener('fullscreenchange', syncFullscreenButton);

  dom.enterConcertBtn.addEventListener('click', () => {
    if (room.isGuest()) {
      setRoomStatus('Kamu sudah READY! Menunggu Host menekan START CONCERT agar semua layar mulai bareng.');
      if (dom.roomDialog && !dom.roomDialog.open) dom.roomDialog.showModal();
      return;
    }
    crowdAura.ensureContext();
    if (dom.fullscreenOnStartToggle && dom.fullscreenOnStartToggle.checked) {
      requestStageFullscreen();
    }
    if (room.isHost()) {
      room.broadcastStartConcert(state.selectedSong);
    }
    launchConcertWithIntro();
  });
  dom.finishConcertBtn.addEventListener('click', () => finishConcertAndScore(false));
  dom.manualPlayBtn.addEventListener('click', () => {
    if (state.ytPlayer && typeof state.ytPlayer.playVideo === 'function') {
      state.ytPlayer.playVideo();
      dom.stageStatusOverlay.hidden = true;
    }
  });
  dom.fallbackClockBtn.addEventListener('click', () => {
    state.fallbackClockActive = true;
    state.fallbackClockStartMs = performance.now();
    dom.stageStatusOverlay.hidden = true;
    announce('Stage timer aktif.');
  });
  dom.backToLobbyErrorBtn.addEventListener('click', returnToLobby);

  dom.demoControlsBar.querySelectorAll('[data-sim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sensors.injectSimulation(btn.dataset.sim);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (!state.inConcert || dom.resultDialog.open || dom.guideDialog.open) return;
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

    const key = e.key.toLowerCase();
    if (key === 'd') sensors.injectSimulation('dance');
    else if (key === 'w') sensors.injectSimulation('wave');
    else if (key === 'j') sensors.injectSimulation('jump');
    else if (e.code === 'Space') {
      e.preventDefault();
      sensors.injectSimulation('sing');
    }
  });

  dom.downloadTicketBtn.addEventListener('click', downloadResultTicketPng);
  if (dom.replayRevealBtn) {
    dom.replayRevealBtn.addEventListener('click', () => {
      if (lastResultData) runResultTallyAnimation(lastResultData);
    });
  }
  dom.replaySongBtn.addEventListener('click', () => {
    dom.resultDialog.close();
    launchConcertWithIntro();
  });
  dom.backLobbyBtn.addEventListener('click', () => {
    dom.resultDialog.close();
    returnToLobby();
  });
}

function setupDialogLightDismissFallback() {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
  });
}

function handleCustomYouTubeUrl() {
  if (room.isGuest()) {
    dom.customUrlFeedback.textContent = 'Hanya Host Room yang dapat memuat Custom Stage saat Watch Party.';
    dom.customUrlFeedback.classList.add('is-error');
    return;
  }
  const id = parseYouTubeVideoId(dom.customUrlInput.value);
  if (!id) {
    dom.customUrlFeedback.textContent = 'Invalid YouTube link. Contoh: https://www.youtube.com/watch?v=Cb70gcTVvYI';
    dom.customUrlFeedback.classList.add('is-error');
    return;
  }

  dom.customUrlFeedback.classList.remove('is-error');
  dom.customUrlFeedback.textContent = `Custom Stage loaded (${id}). Siap klik START CONCERT!`;

  const customSong = {
    id: `custom-${id}`,
    videoId: id,
    title: 'Custom Stage',
    stage: `YouTube ID · ${id}`,
    channel: 'CUSTOM',
    bpm: 120,
    difficulty: 3,
    diffLabel: 'CUSTOM',
    durationHint: 210,
    isCustom: true,
    cues: generateDynamicCues(210)
  };
  selectSong(customSong, true);
}

/* ===================== SENSORS IN LOBBY ===================== */
async function handleEnableSensors() {
  dom.enableSensorsBtn.disabled = true;
  dom.enableSensorsBtn.textContent = 'REQUESTING ACCESS...';

  try {
    const { hasCamera, hasMic } = await sensors.enableDevices(dom.lobbyVideo);
    sensors.setRenderTarget(dom.lobbyOverlay, 'lobby');
    state.demoMode = !(hasCamera || hasMic);

    dom.previewPlaceholder.hidden = hasCamera;
    dom.calibrateNoiseBtn.disabled = !hasMic;

    if (hasCamera && hasMic) {
      dom.sensorStatusTag.textContent = 'CAM + MIC READY';
      dom.sensorStatusTag.className = 'sensor-pill is-live';
      dom.enableSensorsBtn.textContent = 'SENSORS ACTIVE';
      dom.demoModeNote.textContent = 'Hands-free motion & vocal tracking aktif.';
    } else if (hasCamera) {
      dom.sensorStatusTag.textContent = 'CAMERA READY';
      dom.sensorStatusTag.className = 'sensor-pill is-live';
      dom.enableSensorsBtn.textContent = 'RE-ENABLE SENSORS';
    } else if (hasMic) {
      dom.sensorStatusTag.textContent = 'MIC READY';
      dom.sensorStatusTag.className = 'sensor-pill is-live';
      dom.enableSensorsBtn.textContent = 'RE-ENABLE SENSORS';
    }
    announce('Sensor berhasil diaktifkan.');
  } catch (err) {
    state.demoMode = true;
    dom.sensorStatusTag.textContent = 'SIMULATION';
    dom.sensorStatusTag.className = 'sensor-pill is-warn';
    dom.sensorTip.textContent = `Akses sensor ditolak (${err.message}). Mode Simulasi Keyboard siap dipakai.`;
    dom.enableSensorsBtn.textContent = 'RETRY CAMERA & MIC';
  } finally {
    dom.enableSensorsBtn.disabled = false;
  }
}

async function handleCalibrateNoise() {
  dom.calibrateNoiseBtn.disabled = true;
  dom.calibrateNoiseBtn.textContent = 'CALIBRATING 3S...';
  const floor = await sensors.calibrateNoiseFloor(3000);
  dom.calibrateNoiseBtn.textContent = `CALIBRATED (${Math.round(floor)})`;
  dom.sensorTip.textContent = 'Noise floor terkalibrasi. Deteksi vokal & fanchant siap.';
  setTimeout(() => {
    dom.calibrateNoiseBtn.disabled = false;
  }, 800);
}

function startLobbyMeterUpdates() {
  if (lobbyMeterTimer) clearInterval(lobbyMeterTimer);
  lobbyMeterTimer = setInterval(() => {
    if (state.inConcert) return;
    const m = Math.round(sensors.metrics.motionEnergy);
    const a = Math.round(sensors.metrics.vocalLevel);

    dom.lobbyMotionVal.textContent = `${m}%`;
    dom.lobbyMotionBar.style.inlineSize = `${m}%`;
    dom.lobbyMotionBarWrap.setAttribute('aria-valuenow', String(m));

    dom.lobbyAudioVal.textContent = `${a}%`;
    dom.lobbyAudioBar.style.inlineSize = `${a}%`;
    dom.lobbyAudioBarWrap.setAttribute('aria-valuenow', String(a));
  }, 120);
}

/* ===================== KINETIC SPARKS & PRO COMBO CALLOUT ===================== */
function spawnKineticSparks(count = 6, color = '#2CE8FF') {
  if (!dom.sparkLayer || state.activeSparks >= 12) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'kinetic-spark';
    el.style.insetInlineEnd = '78px';
    el.style.insetBlockStart = '126px';
    el.style.background = i % 2 === 0 ? color : '#FF2D8B';

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
    const dist = 46 + Math.random() * 64;
    el.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
    el.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
    el.style.setProperty('--ang', `${Math.round((angle * 180) / Math.PI)}deg`);

    state.activeSparks++;
    dom.sparkLayer.appendChild(el);
    setTimeout(() => {
      el.remove();
      state.activeSparks = Math.max(0, state.activeSparks - 1);
    }, 620);
  }
}

function showMilestoneRibbon(text) {
  dom.comboMilestoneText.textContent = text;
  dom.comboMilestoneToast.hidden = false;
  if (milestoneToastTimer) clearTimeout(milestoneToastTimer);
  milestoneToastTimer = setTimeout(() => {
    dom.comboMilestoneToast.hidden = true;
  }, 1900);
}

function requestStageFullscreen() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  } catch {
    // Fullscreen may be unavailable in embedded contexts
  }
}

function toggleConcertFullscreen() {
  try {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    } else {
      requestStageFullscreen();
    }
  } catch {
    // Safe fallback
  }
}

function syncFullscreenButton() {
  if (!dom.toggleFullscreenArenaBtn) return;
  const active = Boolean(document.fullscreenElement);
  dom.toggleFullscreenArenaBtn.setAttribute('aria-pressed', String(active));
  dom.toggleFullscreenArenaBtn.textContent = active ? 'EXIT FULL' : 'FULLSCREEN';
}

function getComboMultiplier(combo) {
  if (combo >= 50) return { mult: 4.0, tier: 'fever', tag: '4.0x · MEGASTAR LEGEND' };
  if (combo >= 30) return { mult: 3.0, tier: 'fever', tag: '3.0x · FEVER OVERDRIVE' };
  if (combo >= 15) return { mult: 2.0, tier: 'josjis', tag: '2.0x · JOSJIS SUPERSTAR' };
  if (combo >= 5) return { mult: 1.5, tier: 'borahae', tag: '1.5x · BORAHAE GROOVE' };
  return { mult: 1.0, tier: 'nice', tag: `1.0x · ${state.selectedBias.label} STREAK` };
}

function playComboBreakSound() {
  playTallyTone(240, 0.14, 0.04, 'sawtooth', 0);
  playTallyTone(155, 0.22, 0.045, 'triangle', 0.07);
}

function updateComboGraceBar(pct, warn = false) {
  if (dom.comboGraceFill) {
    dom.comboGraceFill.style.inlineSize = `${Math.max(0, Math.min(100, pct))}%`;
  }
  dom.comboStageHud.dataset.warn = warn ? 'true' : 'false';
}

function updateComboBonusTag(text = '', stackLevel = '') {
  if (!dom.comboBonusTag) return;
  if (!text) {
    dom.comboBonusTag.hidden = true;
    dom.comboBonusTag.dataset.stack = '';
    return;
  }
  dom.comboBonusTag.hidden = false;
  dom.comboBonusTag.textContent = text;
  dom.comboBonusTag.dataset.stack = stackLevel;
}

function triggerComboBreak(reason = 'COMBO BREAK') {
  if (state.combo <= 0) return;

  state.combo = 0;
  state.consecutiveMisses = 0;
  state.grooveBeatCounter = 0;
  state.lastCelebratedMilestone = 0;

  if (comboBreakTimer) clearTimeout(comboBreakTimer);

  dom.arenaCombo.textContent = '0';
  dom.judgmentWord.textContent = 'MISS';
  dom.judgmentWord.dataset.judge = 'miss';
  dom.comboHypeTag.textContent = reason;
  dom.comboStageHud.dataset.tier = 'idle';
  updateComboBonusTag('');
  updateComboGraceBar(0, true);

  dom.comboStageHud.classList.add('is-visible');
  dom.comboStageHud.classList.remove('pop-a', 'pop-b', 'is-break');
  requestAnimationFrame(() => {
    dom.comboStageHud.classList.add('is-break');
  });

  playComboBreakSound();

  comboBreakTimer = setTimeout(() => {
    dom.comboStageHud.classList.remove('is-break');
    if (state.combo < 1) {
      dom.comboStageHud.classList.remove('is-visible');
    }
  }, 1150);
}

function updateComboDisplay(didIncrement, judgeLevel = 'excellent') {
  const c = state.combo;
  dom.arenaCombo.textContent = String(c);

  if (c < 1) {
    if (!dom.comboStageHud.classList.contains('is-break')) {
      dom.comboStageHud.classList.remove('is-visible', 'pop-a', 'pop-b');
      dom.comboStageHud.dataset.tier = 'idle';
      updateComboBonusTag('');
    }
    return;
  }

  if (comboBreakTimer) {
    clearTimeout(comboBreakTimer);
    comboBreakTimer = null;
  }
  dom.comboStageHud.classList.remove('is-break');
  dom.comboStageHud.classList.add('is-visible');

  const judgeMap = {
    marvelous: { label: 'MARVELOUS!', color: '#FF2D8B' },
    excellent: { label: 'EXCELLENT!', color: '#4CFF72' },
    perfect: { label: 'PERFECT!', color: '#4CFF72' },
    super: { label: 'SUPER!', color: '#2CE8FF' },
    good: { label: 'GOOD · HOLD', color: '#38A3FF' }
  };
  const j = judgeMap[judgeLevel] || judgeMap.excellent;
  dom.judgmentWord.textContent = j.label;
  dom.judgmentWord.dataset.judge = judgeLevel;

  const { tier, tag } = getComboMultiplier(c);
  dom.comboStageHud.dataset.tier = tier;
  dom.comboHypeTag.textContent = tag;

  if (didIncrement) {
    updateComboGraceBar(100, false);
    state.comboPopToggle = !state.comboPopToggle;
    dom.comboStageHud.classList.toggle('pop-a', state.comboPopToggle);
    dom.comboStageHud.classList.toggle('pop-b', !state.comboPopToggle);

    if (c % 2 === 0 || c >= 10) {
      spawnKineticSparks(c >= 15 ? 8 : 5, j.color);
    }

    const milestones = [
      { at: 5, text: '5x COMBO · 1.5x BORAHAE GROOVE!' },
      { at: 15, text: '15x COMBO · 2.0x KALIAN JOSJIS!' },
      { at: 30, text: '30x COMBO · 3.0x FEVER OVERDRIVE!' },
      { at: 50, text: '50x COMBO · 4.0x MEGASTAR LEGEND!' },
      { at: 75, text: '75x UNSTOPPABLE PURPLE OCEAN!' }
    ];
    const hit = milestones.find((m) => c >= m.at && state.lastCelebratedMilestone < m.at);
    if (hit) {
      state.lastCelebratedMilestone = hit.at;
      showMilestoneRibbon(hit.text);
      spawnKineticSparks(12, '#FFB800');
      crowdAura.triggerRoar('mega');
    }
  }
}

function updateRankHud(totalScore) {
  const rank = getRankGrade(totalScore);
  dom.hudRankBadge.dataset.grade = rank.grade;
  dom.hudRankLetter.textContent = rank.grade;

  dom.arenaPointsLive.textContent = formatPoints(state.points);
  dom.arenaScoreLive.textContent = `${totalScore}%`;
  dom.arenaScoreBar.style.inlineSize = `${Math.max(3, totalScore)}%`;
  dom.arenaScoreBarWrap.setAttribute('aria-valuenow', String(totalScore));

  dom.rankNodes.forEach((node) => {
    node.classList.toggle('is-reached', totalScore >= Number(node.dataset.at || 0));
  });

  dom.hudStars.forEach((star) => {
    star.classList.toggle('is-lit', totalScore >= Number(star.dataset.at || 0));
  });

  const isFever = totalScore >= 74 || state.combo >= 30;
  dom.hypeTierLabel.hidden = !isFever;
  dom.stageAmbient.classList.toggle('is-fever', isFever);
}

/* ===================== YOUTUBE IFRAME PLAYER API ===================== */
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) {
    state.ytReady = true;
    return;
  }
  window.onYouTubeIframeAPIReady = () => {
    state.ytReady = true;
  };
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
}

function mountYouTubePlayer(videoId) {
  dom.stageStatusOverlay.hidden = false;
  dom.stageStatusText.textContent = 'Menyiapkan panggung konser YouTube...';
  dom.manualPlayBtn.hidden = true;
  dom.fallbackClockBtn.hidden = true;

  const scheduleOverlayFallback = () => {
    setTimeout(() => {
      if (state.inConcert && !state.fallbackClockActive && state.playerState !== window.YT.PlayerState.PLAYING) {
        dom.stageStatusText.textContent = 'Klik PLAY CONCERT untuk memutar video dengan suara penuh, atau START STAGE TIMER jika video diblokir di browser ini.';
        dom.manualPlayBtn.hidden = false;
        dom.fallbackClockBtn.hidden = false;
        dom.stageStatusOverlay.hidden = false;
      }
    }, 1500);
  };

  const initPlayer = () => {
    if (state.ytPlayer && typeof state.ytPlayer.loadVideoById === 'function') {
      state.playerState = -1;
      state.ytPlayer.loadVideoById(videoId);
      scheduleOverlayFallback();
      return;
    }

    const mountEl = document.getElementById('yt-player-mount');
    mountEl.innerHTML = '<div id="yt-iframe-target"></div>';

    state.ytPlayer = new window.YT.Player('yt-iframe-target', {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 1,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        origin: window.location.origin
      },
      events: {
        onReady: (ev) => {
          const iframe = ev.target.getIframe();
          if (iframe) iframe.title = `YouTube concert: ${state.selectedSong.title}`;
          ev.target.playVideo();
          scheduleOverlayFallback();
        },
        onStateChange: (ev) => {
          state.playerState = ev.data;
          if (ev.data === window.YT.PlayerState.PLAYING) {
            state.fallbackClockActive = false;
            dom.stageStatusOverlay.hidden = true;
            if (state.selectedSong.isCustom && !state.customDurationInjected) {
              const dur = ev.target.getDuration();
              if (dur > 20) {
                state.activeCues = generateDynamicCues(dur);
                state.customDurationInjected = true;
              }
            }
          } else if (ev.data === window.YT.PlayerState.ENDED) {
            if (state.inConcert) finishConcertAndScore();
          }
        },
        onError: (ev) => {
          dom.stageStatusOverlay.hidden = false;
          dom.manualPlayBtn.hidden = true;
          dom.fallbackClockBtn.hidden = false;
          dom.stageStatusText.textContent =
            ev.data === 101 || ev.data === 150
              ? 'Pemilik video menonaktifkan pemutaran embed. Pilih panggung lain atau gunakan START STAGE TIMER.'
              : `Video YouTube tidak dapat diputar (kode ${ev.data}). Gunakan START STAGE TIMER atau ganti panggung.`;
        }
      }
    });
  };

  if (state.ytReady && window.YT && window.YT.Player) {
    initPlayer();
  } else {
    const waitTimer = setInterval(() => {
      if (window.YT && window.YT.Player) {
        clearInterval(waitTimer);
        state.ytReady = true;
        initPlayer();
      }
    }, 150);
  }
}

/* ===================== CONCERT ARENA LOOP ===================== */
function enterConcertArena() {
  state.playerName = (dom.playerNameInput.value || 'ARMY +62').trim() || 'ARMY +62';
  state.inConcert = true;
  state.fallbackClockActive = false;
  state.fallbackClockStartMs = 0;
  state.sessionTicks = 0;
  state.motionSamples = [];
  state.vocalSamples = [];
  state.combo = 0;
  state.maxCombo = 0;
  state.points = 0;
  state.lastCelebratedMilestone = 0;

  // BPM-synced 2-beat evaluation window (Rhythm Hive × Just Dance authentic streak cadence)
  const songBpm = Number(state.selectedSong.bpm) || 120;
  state.beatIntervalSec = Math.max(0.72, Math.min(1.08, (60 / songBpm) * 2));
  state.nextBeatEvalTime = state.beatIntervalSec;
  state.beatPeakMotion = 0;
  state.beatPeakVocal = 0;
  state.beatPeakWave = 0;
  state.beatPeakTop = 0;
  state.consecutiveMisses = 0;
  state.grooveBeatCounter = 0;
  state.synergyTicks = 0;
  state.synergyClears = 0;
  state.resolvedMissionIdxs = new Set();

  state.missionStates = new Map();
  state.polaroids = [];
  state.liveArmyScore = 0;
  state.lastAnnouncedCueIdx = -1;
  state.customDurationInjected = false;
  state.activeCues = state.selectedSong.cues.map((c) => ({ ...c }));

  if (comboBreakTimer) {
    clearTimeout(comboBreakTimer);
    comboBreakTimer = null;
  }

  dom.lobbyView.hidden = true;
  dom.concertView.hidden = false;
  document.title = `LIVE · ${state.selectedSong.title} | ARMY STAGE LIVE`;

  if (dom.squadHud) {
    const inRoom = room.isActive();
    dom.squadHud.hidden = !inRoom;
    if (inRoom) renderSquadLeaderboard(room.getMemberList());
  }
  if (dom.roomCheerToast) dom.roomCheerToast.hidden = true;

  dom.arenaTimeDisplay.textContent = `00:00 / ${formatTime(state.selectedSong.durationHint)}`;
  dom.pipBiasLabel.textContent = state.selectedBias.label;
  dom.comboMilestoneToast.hidden = true;
  dom.comboStageHud.classList.remove('is-visible', 'is-break', 'pop-a', 'pop-b');
  updateComboBonusTag('');
  updateComboGraceBar(100, false);
  updateRankHud(0);
  updateComboDisplay(false);
  setPictogram('free');
  syncFullscreenButton();

  sensors.setRenderTarget(dom.fancamCanvas, 'arena');

  const liveSensorActive = sensors.hasCamera || sensors.hasMic;
  state.demoMode = !liveSensorActive;
  dom.demoControlsBar.hidden = !state.demoMode;
  dom.pipModeTag.textContent = state.demoMode ? 'SIM' : 'LIVE';

  mountYouTubePlayer(state.selectedSong.videoId);
  crowdAura.start();

  if (gameTickTimer) clearInterval(gameTickTimer);
  gameTickTimer = setInterval(gameLoopTick, 125);
  announce(`Stage dimulai: ${state.selectedSong.title}`);
}

function getActiveConcertTime() {
  if (state.fallbackClockActive) {
    return (performance.now() - state.fallbackClockStartMs) / 1000;
  }
  if (state.ytPlayer && typeof state.ytPlayer.getCurrentTime === 'function') {
    return state.ytPlayer.getCurrentTime();
  }
  return 0;
}

function evaluateBeatWindowScore(activeCue) {
  const m = state.beatPeakMotion;
  const v = state.beatPeakVocal;
  const w = state.beatPeakWave;
  const t = state.beatPeakTop;

  if (!activeCue) {
    return Math.max(m, v);
  }
  if (activeCue.type === 'wave') {
    return Math.max(w * 1.15, m * 0.72);
  }
  if (activeCue.type === 'jump') {
    return Math.max(t * 1.25, m * 0.68);
  }
  if (activeCue.type === 'sing' || activeCue.type === 'chant') {
    return Math.max(v * 1.25, m * 0.35);
  }
  if (activeCue.type === 'jumbotron') {
    return Math.max(42, m, v);
  }
  return Math.max(m, v);
}

/**
 * 3-Layer Stacked Point Bonus:
 * 1. Active Mission base -> 2. +Motion (+35%) -> 3. +Singing/Shouting (+55% / +85% Roar)
 */
function computeStackedBonus(isMissionActive) {
  const hasMove = state.beatPeakMotion >= 24;
  const hasVocal = state.beatPeakVocal >= 20;
  const isRoar = state.beatPeakVocal >= 48;

  let bonusMult = 1.0;
  let label = isMissionActive ? 'MISSION SYNC' : '';
  let stackLevel = '';

  if (isMissionActive) {
    if (hasMove && hasVocal) {
      bonusMult = isRoar ? 2.2 : 1.9;
      label = isRoar ? 'ALL-IN! MOVE + ROAR +120%' : 'ALL-IN! MOVE + VOCAL +90%';
      stackLevel = 'allin';
      state.synergyTicks++;
    } else if (hasMove) {
      bonusMult = 1.35;
      label = 'MISSION + MOVE +35%';
      stackLevel = 'move';
    } else if (hasVocal) {
      bonusMult = isRoar ? 1.65 : 1.45;
      label = isRoar ? 'MISSION + ROAR +65%' : 'MISSION + VOCAL +45%';
      stackLevel = 'allin';
    }
  } else {
    if (hasMove && hasVocal) {
      bonusMult = isRoar ? 1.65 : 1.45;
      label = isRoar ? 'MOVE + ROAR +65%' : 'MOVE + VOCAL +45%';
      stackLevel = 'allin';
      state.synergyTicks++;
    } else if (hasVocal) {
      bonusMult = isRoar ? 1.35 : 1.2;
      label = isRoar ? 'VOCAL ROAR +35%' : 'SINGING +20%';
      stackLevel = 'move';
    } else if (hasMove) {
      bonusMult = 1.15;
      label = 'GROOVE +15%';
      stackLevel = '';
    }
  }

  return { bonusMult, label, stackLevel, hasMove, hasVocal };
}

function gameLoopTick() {
  if (!state.inConcert) return;

  const m = sensors.metrics;
  // Vertical Dance Central side rails (blockSize)
  dom.pipMotionBar.style.blockSize = `${Math.round(m.motionEnergy)}%`;
  dom.pipVocalBar.style.blockSize = `${Math.round(m.vocalLevel)}%`;

  const isHyped = m.motionEnergy > 28 || m.vocalLevel > 24;
  dom.stageAmbient.classList.toggle('is-hype', isHyped);
  dom.fancamPip.classList.toggle('is-active-glow', isHyped);

  const ytPlaying =
    state.ytPlayer &&
    window.YT &&
    state.playerState === window.YT.PlayerState.PLAYING;

  if (!ytPlaying && !state.fallbackClockActive) return;

  const currentTime = getActiveConcertTime();
  const duration =
    ytPlaying && state.ytPlayer.getDuration
      ? state.ytPlayer.getDuration()
      : state.selectedSong.durationHint;
  dom.arenaTimeDisplay.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;

  if (state.fallbackClockActive && currentTime >= duration) {
    finishConcertAndScore();
    return;
  }

  state.sessionTicks++;
  state.motionSamples.push(m.motionEnergy);
  state.vocalSamples.push(m.vocalLevel);

  // Accumulate peaks across 125ms ticks inside the current BPM beat window
  if (m.motionEnergy > state.beatPeakMotion) state.beatPeakMotion = m.motionEnergy;
  if (m.vocalLevel > state.beatPeakVocal) state.beatPeakVocal = m.vocalLevel;
  if (m.waveScore > state.beatPeakWave) state.beatPeakWave = m.waveScore;
  if (m.topZoneEnergy > state.beatPeakTop) state.beatPeakTop = m.topZoneEnergy;

  // Check if any past mission ended without enough progress -> MISSION MISS breaks combo
  state.activeCues.forEach((cue, idx) => {
    if (currentTime > cue.end && !state.resolvedMissionIdxs.has(idx)) {
      state.resolvedMissionIdxs.add(idx);
      const ms = state.missionStates.get(idx);
      if (cue.type !== 'jumbotron' && (!ms || ms.progress < 50) && state.combo > 0) {
        triggerComboBreak('MISSION MISS');
      }
    }
  });

  const cueIdx = state.activeCues.findIndex((c) => currentTime >= c.start && currentTime <= c.end);
  const activeCue = cueIdx !== -1 ? state.activeCues[cueIdx] : null;
  if (activeCue) {
    evaluateActiveCue(cueIdx, activeCue, currentTime, m);
  } else {
    renderFreeFlowCue(currentTime);
  }

  // Handle video seek backwards cleanly
  if (currentTime + state.beatIntervalSec * 2 < state.nextBeatEvalTime) {
    state.nextBeatEvalTime = currentTime + state.beatIntervalSec;
  }

  // Evaluate Mission-Synced Beat Combo once per BPM beat window
  if (currentTime >= state.nextBeatEvalTime) {
    const nextTarget = state.nextBeatEvalTime + state.beatIntervalSec;
    state.nextBeatEvalTime = nextTarget < currentTime ? currentTime + state.beatIntervalSec : nextTarget;

    const beatEnergy = evaluateBeatWindowScore(activeCue);
    const { mult } = getComboMultiplier(state.combo);
    const stack = computeStackedBonus(Boolean(activeCue));

    if (activeCue) {
      // MISSION ACTIVE: Combo is tightly synced to executing the active mission!
      const mState = state.missionStates.get(cueIdx);
      if (mState && beatEnergy >= 24) {
        if (stack.hasMove) mState.moveBonusHits = (mState.moveBonusHits || 0) + 1;
        if (stack.hasVocal) mState.vocalBonusHits = (mState.vocalBonusHits || 0) + 1;
      }

      if (beatEnergy >= 52) {
        state.consecutiveMisses = 0;
        state.combo++;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        state.points += Math.round((700 + beatEnergy * 8) * mult * stack.bonusMult);
        updateComboDisplay(true, 'marvelous');
        updateComboBonusTag(stack.label, stack.stackLevel);
      } else if (beatEnergy >= 26) {
        state.consecutiveMisses = 0;
        state.combo++;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        state.points += Math.round((450 + beatEnergy * 5.5) * mult * stack.bonusMult);
        updateComboDisplay(true, 'excellent');
        updateComboBonusTag(stack.label, stack.stackLevel);
      } else if (beatEnergy >= 15) {
        // GOOD: holds combo steady without incrementing or breaking
        state.consecutiveMisses = 0;
        state.points += Math.round((200 + beatEnergy * 3) * mult * stack.bonusMult);
        if (state.combo > 0) {
          updateComboGraceBar(74, false);
          updateComboDisplay(false, 'good');
          updateComboBonusTag(stack.label, stack.stackLevel);
        }
      } else {
        // Ignoring active mission -> 1-beat warning, 2nd miss -> MISSION MISS COMBO BREAK!
        if (state.combo > 0) {
          state.consecutiveMisses++;
          if (state.consecutiveMisses === 1) {
            updateComboGraceBar(36, true);
            updateComboBonusTag('DO THE MISSION!', 'allin');
          } else {
            triggerComboBreak('MISSION MISS');
          }
        }
      }
    } else {
      // FREE GROOVE (between missions): earn points + hold streak safely; strong energy builds gentle groove combo
      if (beatEnergy >= 34) {
        state.consecutiveMisses = 0;
        state.grooveBeatCounter++;
        const isAllIn = stack.hasMove && stack.hasVocal;
        const shouldIncrement = isAllIn || state.grooveBeatCounter % 2 === 0 || state.combo === 0;
        if (shouldIncrement) {
          state.combo++;
          if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        }
        const base = beatEnergy >= 56 ? 520 : 340;
        state.points += Math.round((base + beatEnergy * 5) * mult * stack.bonusMult);
        updateComboDisplay(shouldIncrement, beatEnergy >= 56 ? 'marvelous' : 'excellent');
        updateComboBonusTag(stack.label, stack.stackLevel);
      } else if (beatEnergy >= 15) {
        state.consecutiveMisses = 0;
        state.points += Math.round((160 + beatEnergy * 2.5) * mult * stack.bonusMult);
        if (state.combo > 0) {
          updateComboGraceBar(80, false);
          updateComboDisplay(false, 'good');
          updateComboBonusTag(stack.label || 'FREE GROOVE · HOLD', '');
        }
      } else {
        if (state.combo > 0) {
          state.consecutiveMisses++;
          if (state.consecutiveMisses < 3) {
            updateComboGraceBar(state.consecutiveMisses === 1 ? 62 : 30, state.consecutiveMisses === 2);
          } else {
            triggerComboBreak('COMBO BREAK');
          }
        }
      }
    }

    // Reset peaks for the next beat window
    state.beatPeakMotion = 0;
    state.beatPeakVocal = 0;
    state.beatPeakWave = 0;
    state.beatPeakTop = 0;
  }

  if (state.sessionTicks % 4 === 0) {
    const { total } = computeScores();
    state.liveArmyScore = total;
    updateRankHud(total);
    if (room.isActive()) {
      const rankInfo = getRankGrade(total);
      room.broadcastScore({
        points: state.points,
        armyScore: total,
        combo: state.combo,
        maxCombo: state.maxCombo,
        grade: rankInfo.grade
      });
      if (room.isHost()) {
        room.broadcastClock(currentTime, true);
      }
    }
  }
}

function evaluateActiveCue(cueIdx, cue, currentTime, m) {
  let mState = state.missionStates.get(cueIdx);
  if (!mState) {
    mState = { progress: 0, completed: false, snapped: false, moveBonusHits: 0, vocalBonusHits: 0 };
    state.missionStates.set(cueIdx, mState);
  }

  if (state.lastAnnouncedCueIdx !== cueIdx) {
    state.lastAnnouncedCueIdx = cueIdx;
    announce(`${cue.badge}: ${cue.headline}`);
  }

  dom.cueBanner.dataset.type = cue.type;
  setPictogram(cue.type);
  dom.cueBadge.textContent = cue.badge;
  dom.cueBadge.dataset.type = cue.type;
  dom.cueHeadline.textContent = cue.headline;
  dom.cueSubtext.textContent = cue.subtext;

  if (cue.type === 'jumbotron') {
    dom.fancamPip.classList.add('is-jumbotron-focus');

    const timeLeft = Math.max(0, cue.end - currentTime);
    const snapTriggerPoint = 2.0;

    if (!mState.snapped && timeLeft > snapTriggerPoint) {
      const countdown = Math.min(3, Math.max(1, Math.ceil(timeLeft - snapTriggerPoint)));
      dom.pipJumbotronBadge.hidden = false;
      dom.pipCountdown.textContent = String(countdown);
      mState.progress = Math.min(95, ((currentTime - cue.start) / (cue.end - cue.start - snapTriggerPoint)) * 100);
    } else if (!mState.snapped) {
      mState.snapped = true;
      mState.completed = true;
      mState.progress = 100;
      dom.pipJumbotronBadge.hidden = true;
      triggerJumbotronFlash();
      spawnKineticSparks(10, '#FFB800');

      const photoUrl = sensors.capturePolaroid(
        state.selectedSong.title,
        formatTime(currentTime),
        state.selectedBias.label
      );
      state.polaroids.push({
        url: photoUrl,
        caption: `${state.selectedBias.label} · ${cue.badge} · ${formatTime(currentTime)}`
      });
      const vocalBonus = m.vocalLevel >= 22 ? 2000 : 0;
      state.points += 5000 + vocalBonus;
      state.combo += 3;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      updateComboDisplay(true, 'marvelous');
      if (vocalBonus > 0) updateComboBonusTag('JUMBOTRON + ROAR +2,000!', 'allin');
    }

    dom.cueFeedbackChip.hidden = !mState.completed;
    dom.cueFeedbackChip.textContent = mState.completed ? 'CAPTURED +5,000' : '';
    dom.cueProgressFill.style.inlineSize = `${Math.round(mState.progress)}%`;
    return;
  }

  dom.fancamPip.classList.remove('is-jumbotron-focus');
  dom.pipJumbotronBadge.hidden = true;

  let hitDelta = 0;
  if (cue.type === 'wave') {
    if (m.waveScore >= 24) hitDelta = 5.4;
    else if (m.motionEnergy >= 24) hitDelta = 2.8;
  } else if (cue.type === 'jump') {
    if (m.topZoneEnergy >= 20) hitDelta = 6.2;
    else if (m.motionEnergy >= 36) hitDelta = 3.2;
  } else if (cue.type === 'sing') {
    if (m.vocalLevel >= 18) hitDelta = 5.2;
    else if (m.motionEnergy >= 22) hitDelta = 1.6;
  } else if (cue.type === 'chant') {
    if (m.vocalLevel >= 25) hitDelta = 6.0;
    else if (m.vocalLevel >= 14 || m.topZoneEnergy >= 20) hitDelta = 2.8;
  }

  const liveMoveBonus = m.motionEnergy >= 24;
  const liveVocalBonus = m.vocalLevel >= 20;

  if (hitDelta > 0 && !mState.completed) {
    // Stacking Motion + Singing accelerates mission clear slightly too!
    const synergySpeed = liveMoveBonus && liveVocalBonus ? 1.25 : 1.0;
    mState.progress = Math.min(100, mState.progress + hitDelta * synergySpeed);
    if (mState.progress >= 100) {
      mState.completed = true;
      const moveBonusPts = mState.moveBonusHits > 0 || liveMoveBonus ? 1500 : 0;
      const vocalBonusPts = mState.vocalBonusHits > 0 || liveVocalBonus ? 2500 : 0;
      const clearTotal = 3000 + moveBonusPts + vocalBonusPts;
      mState.clearBonusLabel =
        moveBonusPts && vocalBonusPts
          ? `ALL-IN CLEAR! +${clearTotal.toLocaleString('en-US')}`
          : vocalBonusPts
            ? `CLEAR + VOCAL! +${clearTotal.toLocaleString('en-US')}`
            : moveBonusPts
              ? `CLEAR + MOVE! +${clearTotal.toLocaleString('en-US')}`
              : `CLEAR! +${clearTotal.toLocaleString('en-US')}`;

      if (moveBonusPts && vocalBonusPts) state.synergyClears++;

      state.points += clearTotal;
      state.combo += 3;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      updateComboDisplay(true, 'marvelous');
      updateComboBonusTag(mState.clearBonusLabel, moveBonusPts && vocalBonusPts ? 'allin' : 'move');
      spawnKineticSparks(moveBonusPts && vocalBonusPts ? 14 : 10, '#4CFF72');
    }
  }

  dom.cueFeedbackChip.hidden = !(hitDelta > 0 || mState.completed);
  dom.cueFeedbackChip.textContent = mState.completed
    ? mState.clearBonusLabel || 'CLEAR! +3,000'
    : liveMoveBonus && liveVocalBonus
      ? 'ALL-IN! MOVE + VOCAL!'
      : hitDelta >= 5
        ? 'MARVELOUS!'
        : 'EXCELLENT!';
  dom.cueProgressFill.style.inlineSize = `${Math.round(mState.progress)}%`;
}

function renderFreeFlowCue(currentTime) {
  dom.fancamPip.classList.remove('is-jumbotron-focus');
  dom.pipJumbotronBadge.hidden = true;
  dom.cueFeedbackChip.hidden = true;

  dom.cueBanner.dataset.type = 'free';
  setPictogram('free');
  dom.cueBadge.textContent = 'FREE GROOVE';
  dom.cueBadge.dataset.type = 'free';

  const nextCue = state.activeCues.find((c) => c.start > currentTime);
  if (nextCue) {
    const secsAway = Math.ceil(nextCue.start - currentTime);
    dom.cueHeadline.textContent = 'KEEP MOVING & SING ALONG';
    dom.cueSubtext.textContent = `NEXT: ${nextCue.badge} IN ${secsAway}S`;
    const pct = Math.max(6, Math.min(100, 100 - secsAway * 4));
    dom.cueProgressFill.style.inlineSize = `${pct}%`;
  } else {
    dom.cueHeadline.textContent = 'ENCORE FINALE · APOBANGPO';
    dom.cueSubtext.textContent = 'Tekan FINISH kapan saja atau lanjut sampai konser berakhir.';
    dom.cueProgressFill.style.inlineSize = '100%';
  }
}

function triggerJumbotronFlash() {
  dom.jumbotronFlash.classList.add('is-flashing');
  setTimeout(() => {
    dom.jumbotronFlash.classList.remove('is-flashing');
  }, 160);
}

/* ===================== SCORING & STEEPER B-TO-EX DIFFICULTY CURVE ===================== */
function computeScores() {
  const avgMotion = state.motionSamples.length
    ? state.motionSamples.reduce((a, b) => a + b, 0) / state.motionSamples.length
    : 0;
  const activeMotionRatio = state.motionSamples.length
    ? state.motionSamples.filter((v) => v >= 16).length / state.motionSamples.length
    : 0;
  const motion = Math.min(100, Math.round(avgMotion * 1.15 + activeMotionRatio * 24));

  const avgVocal = state.vocalSamples.length
    ? state.vocalSamples.reduce((a, b) => a + b, 0) / state.vocalSamples.length
    : 0;
  const activeVocalRatio = state.vocalSamples.length
    ? state.vocalSamples.filter((v) => v >= 15).length / state.vocalSamples.length
    : 0;
  const vocal = Math.min(100, Math.round(avgVocal * 1.22 + activeVocalRatio * 26));

  let mission = 0;
  if (state.missionStates.size > 0) {
    let sum = 0;
    state.missionStates.forEach((ms) => { sum += ms.progress; });
    mission = Math.min(100, Math.round(sum / state.missionStates.size));
  } else {
    // Before first mission arrives, cap proxy mission score so players must clear real missions for Rank A+
    mission = Math.min(35, Math.round((motion + vocal) * 0.35));
  }

  const combo = Math.min(100, Math.round((state.maxCombo / 48) * 100));
  const synergyBonus = Math.min(8, state.synergyTicks * 0.45 + state.synergyClears * 2.5);
  const rawScore = Math.min(
    100,
    mission * 0.36 + motion * 0.24 + vocal * 0.24 + combo * 0.16 + synergyBonus
  );

  // Smooth progressive difficulty curve above Rank B (25%):
  // C->B is approachable; B->A (55%), A->S (74%), S->SS (86%), SS->EX (95%) get progressively harder!
  const total =
    rawScore <= 25
      ? Math.round(rawScore)
      : Math.min(100, Math.round(25 + 75 * Math.pow((rawScore - 25) / 75, 1.38)));

  return { total, motion, mission, vocal, combo };
}

function finishConcertAndScore(fromHostSync = false) {
  crowdAura.triggerRoar('mega');
  setTimeout(() => crowdAura.stop(), 1600);
  if (gameTickTimer) {
    clearInterval(gameTickTimer);
    gameTickTimer = null;
  }

  if (state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
    state.ytPlayer.pauseVideo();
  }

  if (state.polaroids.length === 0) {
    const t = formatTime(getActiveConcertTime());
    state.polaroids.push({
      url: sensors.capturePolaroid(state.selectedSong.title, t, state.selectedBias.label),
      caption: `${state.selectedBias.label} · STAGE SNAPSHOT · ${t}`
    });
  }

  const scores = computeScores();
  const evaluation = evaluateArmyTier(scores.total, scores);

  if (room.isActive()) {
    room.lastScoreSentAt = 0;
    room.broadcastScore({
      points: state.points,
      armyScore: scores.total,
      combo: state.combo,
      maxCombo: state.maxCombo,
      grade: evaluation.grade
    });
    if (room.isHost() && !fromHostSync) {
      room.broadcastFinish();
    }
  }

  if (dom.resSquadPodium && dom.resSquadList) {
    const members = room.isActive() ? room.getMemberList() : [];
    dom.resSquadPodium.hidden = members.length <= 1;
    dom.resSquadList.innerHTML = '';
    members.forEach((m, idx) => {
      const li = document.createElement('li');
      li.className = 'res-squad-item';
      const left = document.createElement('span');
      left.textContent = `#${idx + 1} ${m.name} (${m.bias || 'OT7'})`;
      const right = document.createElement('strong');
      right.className = 'mono-num';
      right.textContent = `${(m.points || 0).toLocaleString('en-US')} PTS · ${m.grade || 'C'}`;
      li.append(left, right);
      dom.resSquadList.appendChild(li);
    });
  }
  lastResultData = {
    playerName: state.playerName,
    bias: state.selectedBias,
    songTitle: state.selectedSong.title,
    stage: state.selectedSong.stage,
    points: state.points,
    scores,
    maxCombo: state.maxCombo,
    evaluation,
    polaroids: [...state.polaroids]
  };

  const primaryShot = state.polaroids[0];
  const metaLine = `${state.selectedBias.label} · ${state.playerName.toUpperCase()} · ${state.selectedSong.title.toUpperCase()}`;
  const serialNum = `${state.selectedBias.label} · #${String(Math.max(1000, (state.points % 8999) + 1000))}`;

  // Populate static theater & Collector Card metadata up front so SKIP works instantaneously
  dom.resPlayerMeta.textContent = metaLine;
  dom.resSpotlightImg.src = primaryShot.url;
  dom.resSpotlightCaption.textContent = primaryShot.caption;
  dom.resStampText.textContent = evaluation.title;

  dom.cardSerialCode.textContent = serialNum;
  dom.cardJumbotronImg.src = primaryShot.url;
  dom.cardPhotoCaption.textContent = primaryShot.caption;
  dom.cardStampTitle.textContent = evaluation.title;
  dom.cardPlayerMeta.textContent = metaLine;
  dom.cardTierQuote.textContent = evaluation.quote;
  dom.cardPersonaTag.textContent = evaluation.persona;
  dom.cardMaxComboChip.textContent = `MAX COMBO ${state.maxCombo}x`;
  dom.cardRankGrade.textContent = evaluation.grade;
  dom.cardTotalScore.textContent = `${scores.total}%`;
  dom.cardTotalPoints.textContent = formatPoints(state.points);
  dom.cardRingWrap.style.setProperty('--rank-color', evaluation.color);
  const CARD_CIRC = 314.16;
  dom.cardRingArc.style.strokeDashoffset = (CARD_CIRC - (CARD_CIRC * scores.total) / 100).toFixed(2);

  dom.cardMotionScore.textContent = `${scores.motion}%`;
  dom.cardMotionBar.style.inlineSize = `${scores.motion}%`;
  dom.cardMissionScore.textContent = `${scores.mission}%`;
  dom.cardMissionBar.style.inlineSize = `${scores.mission}%`;
  dom.cardVocalScore.textContent = `${scores.vocal}%`;
  dom.cardVocalBar.style.inlineSize = `${scores.vocal}%`;
  dom.cardComboScore.textContent = `${scores.combo}%`;
  dom.cardComboBar.style.inlineSize = `${scores.combo}%`;

  if (!dom.resultDialog.open) {
    dom.resultDialog.showModal();
  }
  const resultBody = dom.resultDialog.querySelector('.result-body');
  if (resultBody) resultBody.scrollTop = 0;

  runResultTallyAnimation(lastResultData);
  announce(`Stage selesai! Rank ${evaluation.grade}, ARMY Index ${scores.total} persen.`);
}

/* ===================== FESTIVE 5-BEAT REVEAL & STAMP ENGINE ===================== */
function getTallyAudioContext() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!tallyAudioCtx) tallyAudioCtx = new AudioCtx();
    if (tallyAudioCtx.state === 'suspended') {
      tallyAudioCtx.resume().catch(() => {});
    }
    return tallyAudioCtx;
  } catch {
    return null;
  }
}

function playTallyTone(freq, durationSec, volume, type = 'triangle', delaySec = 0) {
  try {
    const ctx = getTallyAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Audio playback is optional enhancement
  }
}

function playRankUpChime(grade) {
  const pitchMap = { C: 523, B: 587, A: 659, S: 784, SS: 880, EX: 1046 };
  const base = pitchMap[grade] || 659;
  playTallyTone(base, 0.14, 0.045, 'sine', 0);
  playTallyTone(base * 1.25, 0.16, 0.035, 'triangle', 0.045);
}

function playCelebrationFanfare() {
  // Bright festive arcade chord arpeggio
  playTallyTone(523.25, 0.28, 0.045, 'triangle', 0);
  playTallyTone(659.25, 0.28, 0.045, 'triangle', 0.055);
  playTallyTone(783.99, 0.32, 0.05, 'sine', 0.11);
  playTallyTone(1046.5, 0.52, 0.055, 'sine', 0.165);
  playTallyTone(1318.5, 0.48, 0.035, 'triangle', 0.22);
}

function playShutterSnap() {
  playTallyTone(1320, 0.04, 0.035, 'square', 0);
  playTallyTone(880, 0.05, 0.025, 'triangle', 0.025);
}

function playStampThud() {
  try {
    const ctx = getTallyAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  } catch {
    // Optional audio
  }
  playTallyTone(987.77, 0.24, 0.035, 'triangle', 0.04);
}

function playCardRevealChime() {
  playTallyTone(587.33, 0.24, 0.035, 'sine', 0);
  playTallyTone(880.0, 0.32, 0.04, 'sine', 0.06);
  playTallyTone(1174.66, 0.42, 0.038, 'triangle', 0.12);
}

function spawnFullScreenCelebration(totalScore = 50, mode = 'finale') {
  if (!dom.resConfettiLayer) return;

  const isMegastar = totalScore >= 80;
  const isStrong = totalScore >= 48;

  const palette = isMegastar
    ? ['#FFB800', '#FF2D8B', '#2CE8FF', '#A855F7', '#FFF2A6', '#4CFF72', '#FFFFFF']
    : isStrong
      ? ['#2CE8FF', '#FF2D8B', '#A855F7', '#FFB800', '#4CFF72', '#FFFFFF']
      : ['#2CE8FF', '#A855F7', '#FF2D8B', '#FFB800', '#FFFFFF'];

  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;

  const launchWave = (waveDelayMs, scaleFactor = 1) => {
    const frag = document.createDocumentFragment();
    const nodes = [];

    const starCount = Math.round((mode === 'stamp' ? 24 : isMegastar ? 48 : isStrong ? 36 : 26) * scaleFactor);
    const cannonPerSide = Math.round((mode === 'stamp' ? 12 : isMegastar ? 34 : isStrong ? 24 : 16) * scaleFactor);
    const rainCount = Math.round((mode === 'stamp' ? 0 : isMegastar ? 54 : isStrong ? 34 : 20) * scaleFactor);

    // 1. Center-to-edge full-screen 4-point glowing star & confetti burst
    for (let i = 0; i < starCount; i++) {
      const el = document.createElement('span');
      const isStar = i % 2 === 0;
      el.className = `confetti-shard${isStar ? ' is-star' : ''}`;
      const angle = (Math.PI * 2 * i) / starCount + (Math.random() - 0.5) * 0.24;
      const dist = (0.28 + Math.random() * 0.42) * Math.max(vw, vh);
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist - vh * 0.04);
      const rot = Math.round((Math.random() - 0.5) * 760);
      const w = isStar ? 12 + Math.round(Math.random() * 14) : 9 + Math.round(Math.random() * 9);
      const h = isStar ? w : 5 + Math.round(Math.random() * 6);
      const dur = (1.35 + Math.random() * 0.95).toFixed(2);
      const delay = waveDelayMs + Math.round(Math.random() * 160);

      el.style.setProperty('--sx', '50vw');
      el.style.setProperty('--sy', '48vh');
      el.style.setProperty('--tx', `${tx}px`);
      el.style.setProperty('--ty', `${ty}px`);
      el.style.setProperty('--rot', `${rot}deg`);
      el.style.setProperty('--w', `${w}px`);
      el.style.setProperty('--h', `${h}px`);
      el.style.setProperty('--c', palette[i % palette.length]);
      el.style.setProperty('--dur', `${dur}s`);
      el.style.setProperty('--delay', `${delay}ms`);
      frag.appendChild(el);
      nodes.push(el);
    }

    // 2. Left & Right Bottom-Corner Stadium Cannons blasting full-screen arcs!
    ['left', 'right'].forEach((side) => {
      const fromLeft = side === 'left';
      for (let i = 0; i < cannonPerSide; i++) {
        const el = document.createElement('span');
        el.className = `confetti-shard is-ribbon${i % 4 === 0 ? ' is-star' : ''}`;
        const spreadX = (0.18 + Math.random() * 0.78) * vw * (fromLeft ? 1 : -1);
        const peakY = -(0.58 + Math.random() * 0.42) * vh;
        const endX = spreadX * (1.1 + Math.random() * 0.25);
        const endY = peakY + (0.45 + Math.random() * 0.55) * vh;
        const rot = Math.round((Math.random() - 0.5) * 960);
        const w = 11 + Math.round(Math.random() * 10);
        const h = 5 + Math.round(Math.random() * 6);
        const dur = (1.75 + Math.random() * 1.15).toFixed(2);
        const delay = waveDelayMs + Math.round(Math.random() * 240);

        el.style.setProperty('--sx', fromLeft ? '2vw' : '98vw');
        el.style.setProperty('--sy', '96vh');
        el.style.setProperty('--mx', `${Math.round(spreadX * 0.58)}px`);
        el.style.setProperty('--my', `${Math.round(peakY)}px`);
        el.style.setProperty('--tx', `${Math.round(endX)}px`);
        el.style.setProperty('--ty', `${Math.round(endY)}px`);
        el.style.setProperty('--rot', `${rot}deg`);
        el.style.setProperty('--w', `${w}px`);
        el.style.setProperty('--h', `${h}px`);
        el.style.setProperty('--c', palette[(i + (fromLeft ? 0 : 2)) % palette.length]);
        el.style.setProperty('--dur', `${dur}s`);
        el.style.setProperty('--delay', `${delay}ms`);
        frag.appendChild(el);
        nodes.push(el);
      }
    });

    // 3. Full-Screen Overhead Confetti & Glitter Rain (0vw -> 100vw)
    for (let i = 0; i < rainCount; i++) {
      const el = document.createElement('span');
      const isStar = i % 3 === 0;
      el.className = `confetti-shard is-rain${isStar ? ' is-star' : ''}`;
      const startX = (Math.random() * 98 + 1).toFixed(1);
      const sway = Math.round((Math.random() - 0.5) * 140);
      const rot = Math.round((Math.random() - 0.5) * 840);
      const w = isStar ? 11 + Math.round(Math.random() * 11) : 9 + Math.round(Math.random() * 8);
      const h = isStar ? w : 5 + Math.round(Math.random() * 5);
      const dur = (2.1 + Math.random() * 1.65).toFixed(2);
      const delay = waveDelayMs + Math.round(Math.random() * 680);

      el.style.setProperty('--sx', `${startX}vw`);
      el.style.setProperty('--sway', `${sway}px`);
      el.style.setProperty('--rot', `${rot}deg`);
      el.style.setProperty('--w', `${w}px`);
      el.style.setProperty('--h', `${h}px`);
      el.style.setProperty('--c', palette[i % palette.length]);
      el.style.setProperty('--dur', `${dur}s`);
      el.style.setProperty('--delay', `${delay}ms`);
      frag.appendChild(el);
      nodes.push(el);
    }

    dom.resConfettiLayer.appendChild(frag);
    // Clean up DOM nodes automatically after animations complete (survives Beat 5 transition!)
    setTimeout(() => {
      nodes.forEach((n) => n.remove());
    }, waveDelayMs + 4600);
  };

  launchWave(0, 1);
  if (mode === 'finale' && isStrong) {
    scheduleStageTimer(() => launchWave(0, 0.72), 420);
  }
  if (mode === 'finale' && isMegastar) {
    scheduleStageTimer(() => launchWave(0, 0.8), 860);
  }
}

function scheduleStageTimer(fn, delayMs) {
  const id = setTimeout(fn, delayMs);
  resultStageTimers.push(id);
  return id;
}

function cancelResultTally(clearParticles = true) {
  if (resultTallyRaf) {
    cancelAnimationFrame(resultTallyRaf);
    resultTallyRaf = null;
  }
  resultStageTimers.forEach((id) => clearTimeout(id));
  resultStageTimers = [];
  resultTallySkipFn = null;
  if (clearParticles && dom.resConfettiLayer) {
    dom.resConfettiLayer.innerHTML = '';
  }
}

function skipResultTally() {
  if (typeof resultTallySkipFn === 'function') {
    resultTallySkipFn();
  }
}

function showFinalCollectorCard(animated = true, keepParticles = false) {
  cancelResultTally(!keepParticles);
  dom.resRevealTheater.hidden = true;
  dom.resSkipBtn.hidden = true;
  dom.resCollectorWrap.hidden = false;
  dom.resCollectorWrap.classList.remove('is-entering');

  if (animated) {
    requestAnimationFrame(() => {
      dom.resCollectorWrap.classList.add('is-entering');
    });
    playCardRevealChime();
  }
}

function runResultTallyAnimation({ points, scores, maxCombo, evaluation }) {
  cancelResultTally(true);

  const RING_CIRCUMFERENCE = 540.35; // 2 * PI * 86
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion) {
    showFinalCollectorCard(false);
    return;
  }

  // Reset theater & hide final Collector Card until Beat 5
  dom.resCollectorWrap.hidden = true;
  dom.resCollectorWrap.classList.remove('is-entering');
  dom.resRevealTheater.hidden = false;
  dom.resRevealTheater.dataset.phase = 'tally';
  dom.resRevealTheater.classList.remove('is-impact-shake');
  dom.resConfettiLayer.innerHTML = '';
  dom.resSkipBtn.hidden = false;

  dom.resTallyStage.hidden = false;
  dom.resTallyStage.classList.remove('is-exiting');
  dom.resStampStage.hidden = true;
  dom.resStampStage.classList.remove('is-shutter', 'is-stamped');

  const metricTracks = [
    {
      scoreEl: dom.resMotionScore,
      barEl: dom.resMotionBar,
      boxEl: dom.resMotionBar.closest('.mini-metric'),
      target: scores.motion,
      start: 80,
      duration: 840,
      done: false
    },
    {
      scoreEl: dom.resMissionScore,
      barEl: dom.resMissionBar,
      boxEl: dom.resMissionBar.closest('.mini-metric'),
      target: scores.mission,
      start: 240,
      duration: 840,
      done: false
    },
    {
      scoreEl: dom.resVocalScore,
      barEl: dom.resVocalBar,
      boxEl: dom.resVocalBar.closest('.mini-metric'),
      target: scores.vocal,
      start: 400,
      duration: 840,
      done: false
    },
    {
      scoreEl: dom.resComboScore,
      barEl: dom.resComboBar,
      boxEl: dom.resComboBar.closest('.mini-metric'),
      target: scores.combo,
      start: 560,
      duration: 840,
      done: false
    }
  ];

  // Prime starting 0-state before first animation frame
  const startRank = getRankGrade(0);
  dom.resRingWrap.style.setProperty('--rank-color', startRank.color);
  dom.resRingWrap.classList.remove('is-celebrating');
  dom.resRingArc.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  dom.resRankGrade.textContent = startRank.grade;
  dom.resRankGrade.classList.remove('rank-bump-a', 'rank-bump-b', 'is-slam');
  dom.resTotalScore.textContent = '0%';
  dom.resTotalPoints.textContent = formatPoints(0);
  dom.resPtsReveal.classList.remove('is-popped');
  dom.resMaxComboChip.textContent = 'MAX COMBO 0x';

  metricTracks.forEach((track) => {
    track.scoreEl.textContent = '0%';
    track.barEl.style.inlineSize = '0%';
    if (track.boxEl) {
      track.boxEl.classList.remove('is-tallying', 'is-done');
    }
  });

  const HERO_START = 100;
  const HERO_DURATION = 1750;
  const TALLY_END = HERO_START + HERO_DURATION;

  let startTime = 0;
  let lastGrade = startRank.grade;
  let gradeBumpToggle = false;
  let lastTickAudioMs = -999;

  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  resultTallySkipFn = () => showFinalCollectorCard(true, false);

  const startPostTallySequence = () => {
    // Snap Beat 1 values & launch Beat 2: Full-Viewport Score-Scaled Festive Celebration!
    const finalOffset = RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * scores.total) / 100;
    dom.resRingWrap.style.setProperty('--rank-color', evaluation.color);
    dom.resRingArc.style.strokeDashoffset = finalOffset.toFixed(2);
    dom.resRankGrade.textContent = evaluation.grade;
    dom.resTotalScore.textContent = `${scores.total}%`;
    dom.resTotalPoints.textContent = formatPoints(points);
    dom.resMaxComboChip.textContent = `MAX COMBO ${maxCombo}x`;

    metricTracks.forEach((track) => {
      track.scoreEl.textContent = `${track.target}%`;
      track.barEl.style.inlineSize = `${track.target}%`;
      if (track.boxEl) {
        track.boxEl.classList.remove('is-tallying');
        track.boxEl.classList.add('is-done');
      }
    });

    dom.resRevealTheater.dataset.phase = 'celebrate';
    dom.resRankGrade.classList.remove('rank-bump-a', 'rank-bump-b');
    dom.resRankGrade.classList.add('is-slam');
    dom.resRingWrap.classList.add('is-celebrating');
    dom.resPtsReveal.classList.add('is-popped');
    spawnFullScreenCelebration(scores.total, 'finale');
    playCelebrationFanfare();

    // Beat 3: Transition to Jumbotron Live Capture Spotlight FIRST
    scheduleStageTimer(() => {
      dom.resTallyStage.classList.add('is-exiting');
    }, 1050);

    scheduleStageTimer(() => {
      dom.resTallyStage.hidden = true;
      dom.resRevealTheater.dataset.phase = 'jumbotron';
      dom.resStampStage.hidden = false;
      dom.resStampStage.classList.add('is-shutter');
      playShutterSnap();
    }, 1320);

    // Beat 4: Pure-Text Rubber Stamp Slam RIGHT OVER the Jumbotron
    scheduleStageTimer(() => {
      dom.resRevealTheater.dataset.phase = 'stamp';
      dom.resStampStage.classList.add('is-stamped');
      dom.resRevealTheater.classList.remove('is-impact-shake');
      requestAnimationFrame(() => {
        dom.resRevealTheater.classList.add('is-impact-shake');
      });
      spawnFullScreenCelebration(scores.total, 'stamp');
      playStampThud();
    }, 2020);

    // Beat 5: Unfold Final Holographic VIP Collector Card while confetti still tumbles full-screen!
    scheduleStageTimer(() => {
      showFinalCollectorCard(true, true);
    }, 3150);
  };

  const step = (now) => {
    if (!startTime) startTime = now;
    const elapsed = now - startTime;

    // Update compact staggered 4-metric strip below the ring
    metricTracks.forEach((track) => {
      if (elapsed < track.start) return;
      const raw = Math.min(1, (elapsed - track.start) / track.duration);
      const eased = easeOutCubic(raw);
      const val = track.target * eased;

      track.scoreEl.textContent = `${Math.round(val)}%`;
      track.barEl.style.inlineSize = `${val.toFixed(2)}%`;

      if (track.boxEl) {
        if (raw < 1) {
          track.boxEl.classList.add('is-tallying');
        } else if (!track.done) {
          track.done = true;
          track.boxEl.classList.remove('is-tallying');
          track.boxEl.classList.add('is-done');
        }
      }
    });

    // Update Giant Center Ring, %, PTS & Max Combo
    if (elapsed >= HERO_START) {
      const heroRaw = Math.min(1, (elapsed - HERO_START) / HERO_DURATION);
      const heroEased = easeOutCubic(heroRaw);

      const curPct = scores.total * heroEased;
      const curPts = points * heroEased;
      const curCombo = maxCombo * heroEased;

      const curOffset = RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * curPct) / 100;
      dom.resRingArc.style.strokeDashoffset = curOffset.toFixed(2);
      dom.resTotalScore.textContent = `${Math.round(curPct)}%`;
      dom.resTotalPoints.textContent = formatPoints(Math.round(curPts));
      dom.resMaxComboChip.textContent = `MAX COMBO ${Math.round(curCombo)}x`;

      const liveRank = getRankGrade(Math.round(curPct));
      if (liveRank.grade !== lastGrade) {
        lastGrade = liveRank.grade;
        dom.resRankGrade.textContent = liveRank.grade;
        dom.resRingWrap.style.setProperty('--rank-color', liveRank.color);
        gradeBumpToggle = !gradeBumpToggle;
        dom.resRankGrade.classList.remove('rank-bump-a', 'rank-bump-b');
        dom.resRankGrade.classList.add(gradeBumpToggle ? 'rank-bump-a' : 'rank-bump-b');
        playRankUpChime(liveRank.grade);
      }

      if (heroRaw < 0.96 && (points > 0 || scores.total > 0) && elapsed - lastTickAudioMs >= 62) {
        lastTickAudioMs = elapsed;
        playTallyTone(460 + heroEased * 360, 0.045, 0.022, 'triangle', 0);
      }
    }

    if (elapsed < TALLY_END) {
      resultTallyRaf = requestAnimationFrame(step);
    } else {
      resultTallyRaf = null;
      startPostTallySequence();
    }
  };

  resultTallyRaf = requestAnimationFrame(step);
}

function returnToLobby() {
  crowdAura.stop();
  cancelResultTally(true);
  if (comboBreakTimer) {
    clearTimeout(comboBreakTimer);
    comboBreakTimer = null;
  }
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
  state.inConcert = false;
  if (gameTickTimer) {
    clearInterval(gameTickTimer);
    gameTickTimer = null;
  }
  if (state.ytPlayer && typeof state.ytPlayer.stopVideo === 'function') {
    state.ytPlayer.stopVideo();
  }
  dom.concertView.hidden = true;
  dom.lobbyView.hidden = false;
  if (dom.squadHud) dom.squadHud.hidden = true;
  if (dom.roomCheerToast) dom.roomCheerToast.hidden = true;
  updateRoomStartButtonLabel();
  document.title = 'ARMY STAGE LIVE — Interactive BTS Concert Experience';
  sensors.setRenderTarget(dom.lobbyOverlay, 'lobby');
}

/* ===================== DOWNLOADABLE VIP COLLECTOR CARD PNG ===================== */
function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function downloadResultTicketPng() {
  if (!lastResultData) return;
  const { playerName, bias, songTitle, stage, points, scores, maxCombo, evaluation, polaroids } = lastResultData;

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  // Outer cosmic studio background
  ctx.fillStyle = '#060814';
  ctx.fillRect(0, 0, 1080, 640);

  // Collector Card Frame with Holographic Gradient Border
  const borderGrad = ctx.createLinearGradient(28, 28, 1052, 612);
  borderGrad.addColorStop(0, '#2CE8FF');
  borderGrad.addColorStop(0.38, '#A855F7');
  borderGrad.addColorStop(0.72, '#FF2D8B');
  borderGrad.addColorStop(1, '#FFB800');

  drawRoundedRectPath(ctx, 28, 28, 1024, 584, 24);
  ctx.fillStyle = borderGrad;
  ctx.fill();

  drawRoundedRectPath(ctx, 32, 32, 1016, 576, 21);
  const cardBg = ctx.createLinearGradient(32, 32, 1048, 608);
  cardBg.addColorStop(0, '#131b3d');
  cardBg.addColorStop(0.55, '#0a0f26');
  cardBg.addColorStop(1, '#160e2e');
  ctx.fillStyle = cardBg;
  ctx.fill();

  ctx.save();
  drawRoundedRectPath(ctx, 32, 32, 1016, 576, 21);
  ctx.clip();

  // Ambient neon spotlights inside card
  const spot1 = ctx.createRadialGradient(160, 110, 10, 160, 110, 320);
  spot1.addColorStop(0, 'rgba(44, 232, 255, 0.22)');
  spot1.addColorStop(1, 'transparent');
  ctx.fillStyle = spot1;
  ctx.fillRect(32, 32, 1016, 576);

  const spot2 = ctx.createRadialGradient(920, 140, 10, 920, 140, 340);
  spot2.addColorStop(0, 'rgba(255, 45, 139, 0.24)');
  spot2.addColorStop(1, 'transparent');
  ctx.fillStyle = spot2;
  ctx.fillRect(32, 32, 1016, 576);

  // Subtle halftone dots texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let gx = 48; gx < 1036; gx += 22) {
    for (let gy = 48; gy < 596; gy += 22) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // Card Top Header Strip
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 800 18px "Barlow Condensed", sans-serif';
  ctx.fillText('ARMY STAGE LIVE · VIP COLLECTOR PASS', 64, 74);

  ctx.fillStyle = '#2CE8FF';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${bias.label} · #${String(Math.max(1000, (points % 8999) + 1000))}`, 1016, 74);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, 92);
  ctx.lineTo(1016, 92);
  ctx.stroke();

  // Left Column: Jumbotron Photo + Pure-Text Rubber Stamp
  if (polaroids.length > 0) {
    const img = await loadImg(polaroids[0].url);
    ctx.strokeStyle = 'rgba(44, 232, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 120, 344, 258);
    if (img) {
      ctx.drawImage(img, 66, 122, 340, 254);
    }
    const scrim = ctx.createLinearGradient(66, 250, 66, 376);
    scrim.addColorStop(0, 'transparent');
    scrim.addColorStop(1, 'rgba(6, 9, 22, 0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(66, 250, 340, 126);

    // Pure-text tilted stamp over Jumbotron bottom
    ctx.save();
    ctx.translate(236, 336);
    ctx.rotate(-0.08);
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 30px "Barlow Condensed", sans-serif';
    ctx.fillStyle = 'rgba(7, 10, 23, 0.95)';
    ctx.fillText(evaluation.title, 3, 3);
    ctx.fillStyle = '#FF2D8B';
    ctx.fillText(evaluation.title, 0, 0);
    ctx.restore();

    ctx.fillStyle = '#9AA7CC';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(polaroids[0].caption, 236, 398);
    ctx.textAlign = 'left';
  }

  // Right Column: Meta, Circular Rank Ring, Big PTS, Chips & Quote
  ctx.fillStyle = '#2CE8FF';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText(`${bias.label} · ${playerName.toUpperCase()} · ${songTitle.toUpperCase()} (${stage})`, 444, 144);

  // Circular Rank Emblem
  ctx.beginPath();
  ctx.arc(512, 234, 62, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 9;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 234, 62, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * scores.total) / 100);
  ctx.strokeStyle = evaluation.color;
  ctx.lineWidth = 9;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 900 48px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(evaluation.grade, 512, 245);
  ctx.fillStyle = '#FFB800';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText(`${scores.total}%`, 512, 270);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px "JetBrains Mono", monospace';
  ctx.fillText(`${formatPoints(points)} PTS`, 602, 234);

  ctx.fillStyle = '#FFB800';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText(`${evaluation.persona}  ·  MAX COMBO ${maxCombo}x`, 602, 268);

  ctx.fillStyle = '#D6DFF5';
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`"${evaluation.quote.slice(0, 76)}"`, 444, 344);
  if (evaluation.quote.length > 76) {
    ctx.fillText(`${evaluation.quote.slice(76, 150)}"`, 444, 368);
  }

  // Perforated Concert Ticket Divider
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, 434);
  ctx.lineTo(1024, 434);
  ctx.stroke();
  ctx.restore();

  // Simple Compact 4-Metric Strip at Bottom
  const metrics = [
    { label: 'MOTION', val: scores.motion, color: '#2CE8FF' },
    { label: 'MISSIONS', val: scores.mission, color: '#FF2D8B' },
    { label: 'VOCAL', val: scores.vocal, color: '#4CFF72' },
    { label: 'STAMINA', val: scores.combo, color: '#FFB800' }
  ];

  metrics.forEach((m, i) => {
    const x = 64 + i * 244;
    const w = 216;
    ctx.fillStyle = '#9AA7CC';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(m.label, x, 476);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.fillText(`${m.val}%`, x + w, 476);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, 488, w, 7);
    ctx.fillStyle = m.color;
    ctx.fillRect(x, 488, (w * m.val) / 100, 7);
  });

  // Footer
  ctx.fillStyle = '#7C89B0';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('OFFICIAL FAN PERFORMANCE PASS · UNOFFICIAL NON-COMMERCIAL · APOBANGPO OT7', 64, 566);

  ctx.restore();

  const link = document.createElement('a');
  link.download = `army-collector-card-${playerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

init();
