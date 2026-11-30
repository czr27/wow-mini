import type {
  ClassId,
  RoleId,
  DungeonDifficulty,
  CustomDifficultySettings,
  Buff,
  FloatingCombatText,
} from '../types.js';
import type { LobbyRoom, PlayerInfo } from '../room/RoomTypes.js';
import type { DbmAlert } from '../engine/DbmManager.js';

/** Compact unit state for host→guest combat sync (server does not tick). */
export interface NetworkUnitSnapshot {
  id: string;
  name: string;
  classId: string;
  spec?: string;
  role: string;
  isPlayer: boolean;
  /** Host marks remote/local humans so guests don't treat them as AI stubs incorrectly */
  isHumanControlled?: boolean;
  isAi?: boolean;
  /** Pet / hunter companion / water elemental */
  isPet?: boolean;
  ownerId?: string;
  /** PLAYER | AI | PET | ADD | NPC | BOSS — room-shared spawn identity */
  unitKind?: 'PLAYER' | 'AI' | 'PET' | 'ADD' | 'NPC' | 'BOSS';
  isAlive: boolean;
  hp: number;
  maxHp: number;
  mp?: number;
  maxMp?: number;
  energy?: number;
  rage?: number;
  runicPower?: number;
  focus?: number;
  /** DK rune slots (host→guest HUD / resource sync) */
  runes?: Array<{
    index: number;
    runeType: 'BLOOD' | 'FROST' | 'UNHOLY';
    cooldownMs: number;
    totalCdMs: number;
  }>;
  absorb: number;
  position: { x: number; y: number };
  targetId?: string | null;
  facingRad?: number;
  buffs: Buff[];
  combatStats?: {
    damageDealt: number;
    healingDone: number;
    overhealDone: number;
    damageTaken: number;
    interruptCount: number;
    skillDamage?: Record<string, number>;
    skillHealing?: Record<string, number>;
    skillDamageTaken?: Record<string, number>;
  };
}

/** Cast / channel timeline: guest computes progress from startedAtMs + totalMs. */
export interface NetworkCastTimeline {
  unitId: string;
  spellId: string;
  spellName: string;
  /** Host wall-clock when cast/channel started */
  startedAtMs: number;
  totalMs: number;
  /** V2 施法序号，供 CAST_INTERRUPT 精准匹配 */
  castSeq?: number;
  isChannel?: boolean;
  targetId?: string;
  /** When true, guest must clear this cast immediately */
  interrupted?: boolean;
  interruptible?: boolean;
}

/** Compact ground FX for host→guest (puddles / cones / totems / utility zones). */
export interface NetworkGroundEffectSnapshot {
  id: string;
  kind: 'TOTEM' | 'HEAL_ZONE' | 'DAMAGE_ZONE' | 'CONE_WARNING' | 'UTILITY_ZONE';
  spellId: string;
  ownerId: string;
  x: number;
  y: number;
  radius: number;
  colorHex: string;
  /** 可选：光圈视觉特例配色覆盖，仅用于渲染，不参与结算 */
  visualTheme?: 'nature' | 'holy' | 'fire' | 'frost';
  remainingMs: number;
  facingRad?: number;
  coneAngleRad?: number;
  /** Preserve heal/damage tick identity for remotes (do not zero out). */
  tickIntervalMs?: number;
  tickValue?: number;
}

/** Spell CD timeline for guest ActionBar overlay. */
export interface NetworkCooldownTimeline {
  unitId: string;
  spellId: string;
  startedAtMs: number;
  totalMs: number;
}

export interface NetworkGcdTimeline {
  unitId: string;
  startedAtMs: number;
  totalMs: number;
}

/** Host→guest action echo so clients can play cast/ground/summon VFX on the right target. */
export interface NetworkCombatAction {
  id: string;
  atMs: number;
  actorId: string;
  spellId: string;
  spellName?: string;
  targetId?: string | null;
  kind: 'CAST_START' | 'CAST_LAND' | 'INSTANT' | 'GROUND_PLACE' | 'SUMMON' | 'INTERRUPT' | 'DISPEL';
  x?: number;
  y?: number;
  spawnedUnitId?: string;
  groundEffectId?: string;
  /** AoE ring radius (canvas px) for shared FX */
  radius?: number;
  aoePulse?: boolean;
  visualTone?: 'HEAL' | 'FRIENDLY' | 'ENEMY';
  /** Ordered bounce target unit IDs for chain spells (chain_heal / chain_lightning) */
  chainTargetIds?: string[];
}

export interface TemporaryExtraAction {
  spellId: string;
  name: string;
  hotkey?: string;
  /** 技能冷却时间（ms） */
  cooldownMs?: number;
  /** 本次机制窗口内可使用次数 */
  maxUses?: number;
  /** 生存周期截止时间戳（ms），超时或机制结束自动没收 */
  expiresAtMs?: number;
  /** 授予来源说明 */
  reason?: string;
}

export interface NetworkCombatSnapshot {
  roomId: string;
  seq: number;
  /** Host wall-clock at snapshot send */
  timeMs: number;
  runPhase: string;
  /** Host dungeon progress — guests must follow (maze / boss index) */
  travelRemainingMs?: number;
  totalTravelMs?: number;
  /** 迷宫阶段服务端系统复活进度（0..1，>0 表示正在读条复活） */
  reviveProgress?: number;
  isCorpseRunning?: boolean;
  corpseRunTimerMs?: number;
  currentBossIndex?: number;
  isCleared?: boolean;
  /** Host run clock — guests need this for clear certificates */
  totalDurationSec?: number;
  /**
   * Host-authoritative boss encounter reports.
   * Guests do not sim kills — without this, SUMMARY certificates are empty/incomplete.
   */
  encounterReports?: import('../types.js').EncounterReport[];
  bossTargetId?: string | null;
  /** Host-authoritative boss overhead skill label (covers instant skills + post-cast lingering) */
  bossOverheadSkillName?: string | null;
  /** Temporary encounter extra action granted by host/server during mechanic windows */
  extraAction?: TemporaryExtraAction | null;
  units: NetworkUnitSnapshot[];
  casts?: NetworkCastTimeline[];
  cooldowns?: NetworkCooldownTimeline[];
  gcds?: NetworkGcdTimeline[];
  groundEffects?: NetworkGroundEffectSnapshot[];
  /** Host-authoritative floating combat text — guests mirror for atmosphere numbers */
  floatingTexts?: FloatingCombatText[];
  /**
   * Recent player/AI actions (cast on target, place totem, summon pet/add).
   * Guests use these to trigger local FX tied to actor→target.
   */
  recentActions?: NetworkCombatAction[];
  /** Host-authoritative DBM tactical alerts — guests display if enabled locally */
  dbmAlerts?: DbmAlert[];
  /** Explicit interrupt events since last snapshot (also mirrored on casts[].interrupted) */
  interrupts?: Array<{ unitId: string; spellId?: string; atMs: number }>;
  /** Prim 迷宫：副本+关卡种子，客人本地同构重建 */
  mazeSeed?: number;
  mazeDungeonId?: string;
  mazeStageIndex?: number;
  /** 房主权威：小怪血量 / 墓碑 */
  mazeTrash?: Array<{
    id: string;
    hp: number;
    maxHp: number;
    isDead: boolean;
    isTombstone: boolean;
    dissipateAlpha?: number;
  }>;
  /** 房主赶路前锋距离（可选，客人可用于校正） */
  mazeLeadDist?: number;
  /** 房主迷宫遭遇跳字（客人按 id 合并本地绘制） */
  mazeSctEvents?: Array<{
    id: string;
    text: string;
    x: number;
    y: number;
    color: string;
    createdAt: number;
    isCrit: boolean;
  }>;
  wipeVote?: NetworkVoteState;
  skipTravelVote?: NetworkVoteState;
  /**
   * Host→guest：最近已处理的客人 clientInputId（滚动窗口）。
   * 客人据此停止重传；丢包后下一帧快照仍会带上，保证可补 ack。
   */
  ackedInputIds?: string[];
}

export type NetworkVoteKind = 'WIPE' | 'SKIP_TRAVEL';
export type WipeVoteChoice = 'RETRY' | 'FINISH';
export type SkipTravelVoteChoice = 'YES' | 'NO';

export interface NetworkVoteState {
  kind: NetworkVoteKind;
  roomId: string;
  startedAtMs: number;
  timeoutMs: number;
  /** playerId → choice string */
  votes: Record<string, string>;
  eligiblePlayerIds: string[];
  resolved?: boolean;
  result?: string | null;
}

export interface PlayerInputPayload {
  playerId: string;
  spellId?: string;
  /** @deprecated V2 全局统一用 spellId 查表，不再依赖 spellName */
  spellName?: string;
  /** V2 施法方每次施法单调递增序号，供 CAST_INTERRUPT 精准匹配 */
  castSeq?: number;
  targetId?: string | null;
  /** @deprecated V2 不再传输快捷键槽位 */
  slotIndex?: number;
  kind:
    | 'CAST'
    | 'GROUND_CAST'
    | 'SUMMON'
    | 'TARGET'
    | 'INTERRUPT'
    | 'MOVE'
    | 'DISPEL'
    | 'EXTRA_ACTION'
    | 'READY'
    | 'WIPE_VOTE'
    | 'SKIP_TRAVEL_VOTE'
    | 'REQUEST_SKIP_TRAVEL';
  /** Ground placement / move coordinates (canvas px) */
  x?: number;
  y?: number;
  /** V2 移动速度（px/s），接收方按时间戳排序逐点平滑跑动 */
  moveSpeed?: number;
  /** V2 移动包时间戳（ms） */
  atMs?: number;
  /** Optional spawn hint for SUMMON (pet / add template id) */
  spawnKind?: 'PET' | 'ADD' | 'NPC';
  wipeVote?: WipeVoteChoice;
  skipTravelVote?: SkipTravelVoteChoice;
  /**
   * @deprecated V2 由信封层 reliableSeq / lastRecvSeq 统一替代
   */
  clientInputId?: string;
  /**
   * @deprecated V2 由信封层 reliableSeq / lastRecvSeq 统一替代
   */
  clientInputAttempt?: number;
}

/** 单次发送的确认：必须带 attempt，不能只按 id 合并 */
export interface InputAckEntry {
  clientInputId: string;
  /** Echo of the acked transmission's clientInputAttempt */
  attempt: number;
}

/** Host→guest：轻量确认（按「哪次发送」区分，用于正确 RTT） */
export interface InputAckPayload {
  acks: InputAckEntry[];
  /** @deprecated 仅兼容旧客户端；新路径用 acks */
  ackedInputIds?: string[];
}

/**
 * Sharded-authority combat effect: caster computes values; target authority applies HP/buffs.
 * effectId = `${sourceId}_${epoch}_${seq}` — idempotent across local apply + batch echo.
 */
export type CombatEffectKind =
  | 'DAMAGE'
  | 'HEAL'
  | 'APPLY_BUFF'
  | 'REMOVE_BUFF'
  | 'RESOURCE'
  | 'RESURRECT'
  | 'INTERRUPT'
  | 'SUMMON_SPAWN'
  | 'SUMMON_DESPAWN'
  | 'CAST_START'
  | 'CAST_LAND'
  | 'AOE_PULSE'
  | 'GROUND_PLACE'
  | 'GROUND_DESPAWN'
  | 'DISPEL'
  | 'TAUNT'
  | 'KNOCKBACK';

export interface CombatEffectBuffPayload {
  spellId: string;
  name: string;
  kind?: 'BUFF' | 'DEBUFF';
  tags?: string[];
  /**
   * Absolute stack count after this effect (preferred).
   * Remotes SET to this value — do not +1 per echo.
   */
  stacks?: number;
  /**
   * Relative stack change when absolute stacks omitted.
   * Positive = add layers; negative = peel layers (0 → remove aura).
   */
  stackDelta?: number;
  maxStacks?: number;
  durationMs?: number;
  remainingMs?: number;
  school?: string;
  tickIntervalMs?: number;
  tickValue?: number;
  /** Movement speed multiplier (e.g. 0 = cannot move, 0.5 = 50% slow). */
  moveSpeedMod?: number;
  /** When true, lifebloom-style shared timer (no per-stack peel). */
  sharedTimer?: boolean;
}

export interface CombatEffect {
  effectId: string;
  sourceId: string;
  targetId: string;
  spellId: string;
  /** @deprecated V2 全局统一用 spellId 查表 */
  spellName?: string;
  /** V2 关联的施法序号（CAST_START / CAST_LAND） */
  castSeq?: number;
  kind: CombatEffectKind;
  amount?: number;
  isCrit?: boolean;
  /** Ordered bounce target unit IDs for chain spells (authoritative chain path) */
  chainTargetIds?: string[];
  buff?: CombatEffectBuffPayload;
  removeSpellId?: string;
  x?: number;
  y?: number;
  radius?: number;
  spawnedUnitId?: string;
  resourceKind?: string;
  resourceDelta?: number;
  visualTone?: 'HEAL' | 'FRIENDLY' | 'ENEMY';
  /** Reliable retry id (optional; same RTO path as CAST intents). */
  clientInputId?: string;
  clientInputAttempt?: number;
  atMs?: number;
  /** CAST_START: full cast/channel duration for remote action bars */
  totalMs?: number;
  isChannel?: boolean;
  interruptible?: boolean;
  /** GROUND_PLACE: stable id so remotes share the same ring / snapshot row */
  groundEffectId?: string;
  groundKind?: 'TOTEM' | 'HEAL_ZONE' | 'DAMAGE_ZONE' | 'CONE_WARNING' | 'UTILITY_ZONE';
  colorHex?: string;
  visualTheme?: 'nature' | 'holy' | 'fire' | 'frost';
  remainingMs?: number;
  tickIntervalMs?: number;
  tickValue?: number;
  facingRad?: number;
  coneAngleRad?: number;
}

/** Authority owner's unit + pets/totems slice (~200ms). */
export interface OwnerSnapshot {
  ownerId: string;
  timeMs: number;
  units: NetworkUnitSnapshot[];
  casts?: NetworkCastTimeline[];
  cooldowns?: NetworkCooldownTimeline[];
  gcds?: NetworkGcdTimeline[];
  groundEffects?: NetworkGroundEffectSnapshot[];
  /** Leave/AI takeover: peers must erase this ownerId's seat traces even if units is empty. */
  purge?: boolean;
}

/**
 * Host gathers EFFECTS + OWNER_SNAPSHOTs and fans out ~200ms.
 * Clients unpack by original effectId (no re-id).
 */
export interface CombatBatch {
  roomId: string;
  seq: number;
  timeMs: number;
  effects: CombatEffect[];
  snapshots: OwnerSnapshot[];
  /** Optional host world slice (boss/AI/maze) — may still use NetworkCombatSnapshot fields. */
  world?: Partial<NetworkCombatSnapshot>;
  ackedEffectIds?: string[];
  ackedInputIds?: string[];
}

export type NetMessageType =
  | 'PING'
  | 'PONG'
  | 'PING_PROBE'
  | 'ROOM_KICKED'
  | 'CONNECTED'
  | 'DISCONNECTED'
  | 'AUTH'
  | 'AUTH_OK'
  | 'AUTH_FAIL'
  | 'SESSION_KICKED'
  | 'PRESENCE'
  | 'ROOM_LIST'
  | 'ROOM_LIST_SYNC'
  | 'ROOM_CREATE'
  | 'ROOM_JOIN'
  | 'ROOM_LEAVE'
  | 'ROOM_UPDATE'
  | 'ROOM_CLOSED'
  | 'PRE_START_SYNC'
  | 'ROOM_START'
  | 'ROOM_ACTION'
  | 'HOT_JOIN_REQ'
  | 'HOT_JOIN_ACCEPT'
  | 'HOT_JOIN_DENY'
  | 'PLAYER_INPUT'
  | 'INPUT_ACK'
  | 'RESEND_REQ'
  | 'RESEND_EXPIRED'
  | 'COMBAT_STATE'
  | 'COMBAT_EFFECT'
  | 'OWNER_SNAPSHOT'
  | 'PURGE'
  | 'COMBAT_BATCH'
  | 'SUMMARY_SETTLE'
  | 'SUMMARY_ACK'
  | 'MEMBER_LEFT'
  | 'MEMBER_REPLACE_AI'
  | 'MEMBER_HOT_SWAP'
  | 'HOST_TRANSFER'
  | 'VOTE_START'
  | 'VOTE_CAST'
  | 'VOTE_STATE'
  | 'VOTE_RESULT'
  | 'CAST_INTERRUPT'
  | 'GM_COMMAND'
  | 'ROOM_CHAT'
  | 'ERROR';

export type RoomChatSenderKind = 'PLAYER' | 'BOSS' | 'SYSTEM';

export interface RoomChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderKind: RoomChatSenderKind;
  classId?: ClassId;
  text: string;
  atMs: number;
}

export interface RoomChatSendPayload {
  text: string;
  senderKind?: RoomChatSenderKind;
  senderName?: string;
  senderId?: string;
  classId?: ClassId;
}

export type GmCommandKind =
  | 'FRIENDLY_HP_PCT'
  | 'FRIENDLY_FULL_RESTORE'
  | 'ENEMY_HP_PCT'
  | 'ENEMY_SET_HP_ONE'
  | 'ENEMY_KILL_ALL'
  | 'ENEMY_DMG_MULT'
  | 'TRIGGER_BOSS_SKILL'
  | 'RESET_COOLDOWNS'
  | 'CLEAR_GROUND_HAZARDS'
  | 'FAST_FORWARD_10S'
  | 'ADD_MAZE_TIME_600S'
  | 'SKIP_TRAVEL'
  | 'SPAWN_WILD_PACK'
  | 'TOGGLE_FRIENDLY_INVINCIBLE'
  | 'TOGGLE_ENEMY_INVINCIBLE'
  | 'SET_ROOM_GM_SCALE';

export interface GmCommandPayload {
  /** V2 唯一指令 ID，防重传重复执行 */
  id?: string;
  /** V2 发出者 ID，防止发出方回收自己广播包重复消费 */
  senderId?: string;
  playerId: string;
  kind: GmCommandKind;
  deltaPct?: number;
  mult?: number;
  skillId?: string;
  count?: number;
  /** 召唤野怪时指定的怪物名称/类型（来自当前副本支持的小怪池） */
  wildMobName?: string;
  enabled?: boolean;
  bossScale?: number;
  monsterScale?: number;
  characterScale?: number;
}

export interface CastInterruptPayload {
  unitId: string;
  spellId?: string;
  /** V2 施法方每次施法单调递增序号，非权威方仅匹配当前绘制读条的 castSeq 才杀读条 */
  castSeq?: number;
}

export interface PurgePayload {
  roomId: string;
  ownerId: string;
  reason?: string;
}

export interface SummarySettlePayload {
  roomId: string;
  cleared: boolean;
  totalDurationSec: number;
  encounterReports: import('../types.js').EncounterReport[];
}

export interface NetEnvelope<T = unknown> {
  type: NetMessageType;
  seq?: number;
  /** V2 发送方单调递增可靠序列号（非高频包必带，高频移动不带） */
  reliableSeq?: number;
  /** V2 捎带确认：发送方已连续收到对端的最大 reliableSeq */
  lastRecvSeq?: number;
  roomId?: string;
  timeMs?: number;
  payload?: T;
  error?: string;
}

export interface AuthPayload {
  username: string;
  playerId: string;
  playerName: string;
  classId: ClassId;
  spec: string;
  role?: RoleId;
}

export interface RoomCreatePayload {
  name: string;
  dungeonId?: string;
  difficulty?: DungeonDifficulty;
  customDifficulty?: CustomDifficultySettings;
  host: PlayerInfo;
  /** Create → fill AI → start in one shot (快速游戏). */
  quickStart?: boolean;
}

export interface RoomActionPayload {
  action:
    | 'AUTO_FILL_AI'
    | 'ADD_AI'
    | 'KICK'
    | 'SET_READY'
    | 'SET_DIFFICULTY'
    | 'CHANGE_SPEC'
    | 'SWITCH_MAP'
    | 'HOT_SWAP_QUEUE';
  memberId?: string;
  role?: RoleId;
  ready?: boolean;
  difficulty?: DungeonDifficulty;
  customDifficulty?: CustomDifficultySettings;
  classId?: ClassId;
  spec?: string;
  dungeonId?: string;
  /** AUTO_FILL_AI：先踢光现有 AI 再按配额重分配（一键 AI 按钮） */
  replaceExistingAi?: boolean;
}

export interface PresencePayload {
  onlinePlayerIds: string[];
  roomId?: string;
}

export interface MemberReplaceAiPayload {
  roomId: string;
  playerId: string;
  aiMemberId: string;
  room: LobbyRoom;
}

/** Hot-swap: player takes AI slot, inheriting combat unit state. */
export interface MemberHotSwapPayload {
  roomId: string;
  room: LobbyRoom;
  playerId: string;
  replacedAiId: string;
  /** Explicit joiner identity (avoid relying solely on room.members lookup). */
  playerName?: string;
  classId?: string;
  spec?: string;
  role?: string;
  /** Inherited combat unit after id remap (host-authoritative). */
  unitSnapshot?: NetworkUnitSnapshot;
}

export interface VoteStartPayload {
  vote: NetworkVoteState;
}

export interface VoteCastPayload {
  kind: NetworkVoteKind;
  playerId: string;
  choice: string;
}

export interface VoteResultPayload {
  kind: NetworkVoteKind;
  result: string;
  vote: NetworkVoteState;
}

export function encodeNetMessage(msg: NetEnvelope): string {
  return JSON.stringify(msg);
}

export function decodeNetMessage(raw: string): NetEnvelope | null {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.type !== 'string') return null;
    return parsed as NetEnvelope;
  } catch {
    return null;
  }
}

/** Majority of eligible humans; ties fail. Empty eligible → false. */
export function hasMajorityYes(
  eligiblePlayerIds: string[],
  votes: Record<string, string>,
  yesValue = 'YES'
): boolean {
  const n = eligiblePlayerIds.length;
  if (n <= 0) return false;
  const yes = eligiblePlayerIds.filter((id) => votes[id] === yesValue).length;
  return yes > n / 2;
}

/** Wipe: majority of RETRY vs FINISH among votes cast; if none cast, null. */
export function resolveWipeMajority(
  eligiblePlayerIds: string[],
  votes: Record<string, string>
): WipeVoteChoice | null {
  let retry = 0;
  let finish = 0;
  for (const id of eligiblePlayerIds) {
    const v = votes[id];
    if (v === 'RETRY') retry++;
    else if (v === 'FINISH') finish++;
  }
  if (retry === 0 && finish === 0) return null;
  if (retry === finish) return null;
  return retry > finish ? 'RETRY' : 'FINISH';
}
