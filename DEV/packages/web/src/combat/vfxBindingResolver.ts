import {
  getSpellByAnyId,
  isMeleeClassSpec,
  type Unit,
} from '@cata-raid-sim/engine';
import {
  MELEE_VFX_CLASS_BINDING,
  type PixelLinkVariant,
  type PixelVfxKind,
  type PixelVfxTheme,
} from '../canvas/pixelPaperDoll/pixelVfx.js';
import {
  buildUnitAnchorGeometry,
  normalizeVfxAnchorProfile,
  resolveVfxAnchorPlan,
  type VfxAnchorProfile,
  type VfxUnitAnchorGeometry,
} from '../canvas/vfxAnchorSystem.js';
import {
  getEffectiveVfxDefaultAnchor,
  lookupSkillVfxBinding,
} from './skillVfxBindingStore.js';

export type ResolvedCombatPixelVfxKind =
  | 'heal_single'
  | 'heal_aoe'
  | 'melee_sword_single'
  | 'melee_sword_aoe'
  | 'melee_spear_single'
  | 'melee_spear_aoe'
  | 'ranged_single'
  | 'ranged_aoe'
  | 'boss_cone'
  | 'boss_ground'
  | 'link_tether'
  | 'chain_bounce'
  | 'ward_shield'
  | 'sm_resurrection_pillar'
  | 'boss_beam_resurrect'
  | 'void_mists_veil'
  | 'sh_death_pact_beam'
  | 'full_screen_mist'
  | 'charge_afterimage';

export interface ResolvedCombatVfxSpec {
  kind: ResolvedCombatPixelVfxKind;
  theme: PixelVfxTheme;
  durationMs: number;
  loop?: boolean;
  useActorAsTarget?: boolean;
  /** Ground FX target radius in world px when scaling terrain particles (e.g. healing_rain = 60px) */
  groundRadiusPx?: number;
  scaleMult: number;
  dedupeRadius?: number;
  maxRangePx?: number;
  /** Pixel link/chain sub-style variant */
  linkVariant?: PixelLinkVariant;
  /** 统一锚点配置（优先采用技能覆盖，否则继承特效默认锚点配置） */
  anchorProfile?: VfxAnchorProfile;
}

export interface CombatActionVfxInput {
  actorId: string;
  spellId?: string;
  spellName?: string;
  kind?: string;
  visualTone?: string;
  targetId?: string;
  radius?: number;
  chainTargetIds?: string[];
}

/**
 * Determine whether an actor is strictly an enemy unit (boss / summoned add / trash mob).
 * Never infer enemy from action `visualTone === 'ENEMY'`, because player harmful spells also log ENEMY tone.
 */
export function isEnemyActorStrict(actorUnit: Unit | undefined | null, actorId: string): boolean {
  if (actorId === 'boss' || actorId.startsWith('boss') || actorId.startsWith('trash')) {
    return true;
  }
  if (!actorUnit) return false;
  if (
    actorUnit.unitKind === 'BOSS' ||
    actorUnit.unitKind === 'ADD' ||
    actorUnit.role === 'ENEMY' ||
    actorUnit.classId === 'BOSS' ||
    actorUnit.classId === 'NPC'
  ) {
    return true;
  }
  return false;
}

function schoolToPixelTheme(
  school: string | undefined,
  fallback: PixelVfxTheme = 'physical'
): PixelVfxTheme {
  switch (school) {
    case 'FIRE':
      return 'fire';
    case 'FROST':
      return 'frost';
    case 'NATURE':
      return 'nature';
    case 'SHADOW':
      return 'shadow';
    case 'HOLY':
      return 'holy';
    case 'ARCANE':
      return 'frost';
    case 'PHYSICAL':
      return 'physical';
    default:
      return fallback;
  }
}

function inferThemeFromSpellText(
  spText: string,
  classId?: string,
  defaultTheme: PixelVfxTheme = 'physical'
): PixelVfxTheme {
  if (/pyroblast|fireball|fire|flame|molten|lava|immolat|incinerate|conflag|scorch|living_bomb|blaster|cannon|cataclysm|炎爆|炎|火|熔岩|烈焰|灼烧|献祭|烧尽|爆裂|火枪|大灾变/i.test(spText)) {
    return 'fire';
  }
  if (/frost|ice|blizzard|frozen|howling_blast|icy|lightning|thunder|storm|riptide|healing_wave|healing_surge|healing_rain|water|寒冰|冰|霜|冻结|凛风|闪电|雷电|风暴|激流|治疗波|治疗之涌|治疗之雨|水/i.test(spText)) {
    return 'frost';
  }
  if (/shadow|void|death|necrotic|curse|corruption|bane|haunt|mind_|vampiric|agony|twilight|desecration|暗影|虚空|邪能|死亡|凋零|诅咒|腐蚀|鬼影|心灵|暮光|亵渎|黑血|灾厄/i.test(spText)) {
    return 'shadow';
  }
  if (/holy|light|smite|penance|flash_heal|greater_heal|\bheal\b|renew|word_of_glory|judgement|judgment|crusader|templar|avengers|resurrection|whitemane|圣光|神圣|惩击|苦修|快速治疗|强效治疗|治疗术|恢复|荣耀圣令|审判|十字军|复活/i.test(spText)) {
    return 'holy';
  }
  if (/nature|poison|venom|acid|toxic|cobra|serpent|chimera|envenom|rupture|wrath|sunfire|efflorescence|swiftmend|tranquility|lifebloom|rejuvenation|regrowth|wild_growth|healing_tide|chain_heal|自然|毒|酸|蛇|奇美拉|毒化|割裂|愤怒|日火|百花|迅捷|宁静|生命|回春|愈合|野性|治疗之潮|治疗链/i.test(spText)) {
    return 'nature';
  }
  if (/arcane|starfire|starsurge|moonfire|starfall|奥术|星火|星涌|月火|星辰/i.test(spText)) {
    return classId === 'DRUID' ? 'nature' : 'frost';
  }
  if (classId === 'WARLOCK') return 'shadow';
  if (classId === 'PRIEST') return 'holy';
  if (classId === 'PALADIN') return 'holy';
  if (classId === 'MAGE') return 'frost';
  if (classId === 'DRUID') return 'nature';
  if (classId === 'DK') return 'frost';
  return defaultTheme;
}

/**
 * Resolve enemy unit weapon / combat archetype (bosses & summoned adds).
 * Ensures gun/cannon/caster bosses never emit sword slashes for projectiles, and melee bosses
 * never downgrade INSTANT melee strikes into generic ranged orbs.
 */
function resolveEnemyWeaponCategory(actorUnit: Unit | undefined | null, actorId: string): {
  defaultStyle: 'gun' | 'caster' | 'spear' | 'sword';
  defaultTheme: PixelVfxTheme;
} {
  const identity = `${actorId} ${actorUnit?.id ?? ''} ${actorUnit?.name ?? ''} ${actorUnit?.summonSpellId ?? ''}`.toLowerCase();

  // Firearm / cannon / gunner enemies
  if (/godfrey|willey|rifleman|火枪|炮手|高弗雷|威利/.test(identity)) {
    return {
      defaultStyle: 'gun',
      defaultTheme: /godfrey|高弗雷/.test(identity) ? 'shadow' : 'fire',
    };
  }

  // Dedicated spellcaster / alchemist bosses & adds
  if (
    /doan|thalnoren|whitemane|vishas|ashbury|silverlaine|walden|venoxis|zanzil|jindo|hagara|yorsahj|zonozz|ultraxion|glubtok|acolyte|warlock|goblin_tech|杜安|萨尔诺斯|怀特迈恩|韦沙斯|阿什伯里|亚什布里|席瓦莱恩|沃登|温诺希斯|赞吉尔|金度|哈甲拉|约萨希|佐诺兹|奥卓克希昂|戈洛克托克|侍僧|术士/.test(
      identity
    )
  ) {
    const casterTheme: PixelVfxTheme = /thalnoren|萨尔诺斯|goblin_tech|glubtok|戈洛克托克/.test(identity)
      ? 'fire'
      : /whitemane|怀特迈恩|scourge_acolyte|scarlet_acolyte/.test(identity)
        ? 'holy'
        : /hagara|哈甲拉/.test(identity)
          ? 'frost'
          : /venoxis|walden|zanzil|温诺希斯|沃登|赞吉尔/.test(identity)
            ? 'nature'
            : 'shadow';
    return { defaultStyle: 'caster', defaultTheme: casterTheme };
  }

  // Polearm / spear enemies
  if (/scarlet_footman|scarlet_centurion|loksey|mandokir|百夫长|步兵|洛克希|曼多基尔/.test(identity)) {
    return { defaultStyle: 'spear', defaultTheme: 'physical' };
  }

  // Melee heavy/blade/claw bosses & adds (Herod, Mograine, Rivendare, Ramstein, Foe Reaper, Ripsnarl, Vanessa, Cookie, Springvale, Blackhorn, Morchok, Kilnara, Ghouls, Wolves, etc.)
  const meleeTheme: PixelVfxTheme = /rivendare|springvale|blackhorn|balnazzar|瑞文戴尔|斯普林维尔|黑角|巴纳扎尔/.test(identity)
    ? 'shadow'
    : /mograine|莫格莱尼/.test(identity)
      ? 'holy'
      : /vanessa|梵妮莎/.test(identity)
        ? 'nature'
        : 'physical';
  return { defaultStyle: 'sword', defaultTheme: meleeTheme };
}

/**
 * Resolve melee weapon style (sword/axe/hammer/dagger vs spear/polearm/staff/claw)
 * aligned with pixel paper doll models and `MELEE_VFX_CLASS_BINDING`.
 */
export function resolvePlayerMeleeStyle(
  actorUnit: Unit | undefined | null,
  spText: string
): 'sword' | 'spear' {
  if (/spear|lance|jab|thrust|sweep|impale|mangle|shred|rake|swipe|lacerate|stormstrike|lava_lash|突刺|穿刺|横扫|长枪|长柄|裂伤|撕碎|斜掠|割伤|风暴打击|熔岩猛击/i.test(spText)) {
    return 'spear';
  }
  const cid = actorUnit?.classId as keyof typeof MELEE_VFX_CLASS_BINDING | undefined;
  if (cid && cid in MELEE_VFX_CLASS_BINDING) {
    return MELEE_VFX_CLASS_BINDING[cid];
  }
  return 'sword';
}

/**
 * Unified combat action -> pixel VFX resolver shared by BOSS_COMBAT and tests.
 * Returns null for CAST_START / passive no-op actions that shouldn't double-spawn.
 * Applies overrides from `skillVfxBindings.json` (and any user edits in localStorage).
 */
export function resolveCombatActionPixelVfx(opts: {
  action: CombatActionVfxInput;
  actorUnit?: Unit | null;
  targetUnit?: Unit | null;
  playerScale: number;
  bossScale?: number;
  targetScale?: number;
}): ResolvedCombatVfxSpec | null {
  const { action: act, actorUnit, playerScale, bossScale = 0.85 } = opts;
  if (act.kind === 'CAST_START') return null;

  const base = resolveCombatActionPixelVfxCore(opts);
  const isEnemy = isEnemyActorStrict(actorUnit, act.actorId);
  const jsonBinding = act.spellId
    ? lookupSkillVfxBinding({
        classId: !isEnemy ? actorUnit?.classId : undefined,
        specId: !isEnemy ? actorUnit?.spec : undefined,
        bossId: isEnemy ? actorUnit?.id : undefined,
        addName: isEnemy ? actorUnit?.name : undefined,
        spellId: act.spellId,
        isEnemy,
      })
    : null;

  if (!jsonBinding) {
    if (!base) return null;
    return {
      ...base,
      anchorProfile: base.anchorProfile ?? getEffectiveVfxDefaultAnchor(base.kind),
    };
  }
  if (jsonBinding.vfxKind === 'none') return null;
  const effectiveAnchorProfile = jsonBinding.anchorOverride
    ? normalizeVfxAnchorProfile(jsonBinding.anchorOverride, jsonBinding.vfxKind)
    : getEffectiveVfxDefaultAnchor(jsonBinding.vfxKind);
  if (base) {
    return {
      ...base,
      kind: jsonBinding.vfxKind,
      theme: jsonBinding.theme,
      anchorProfile: effectiveAnchorProfile,
    };
  }
  return {
    kind: jsonBinding.vfxKind,
    theme: jsonBinding.theme,
    durationMs: jsonBinding.vfxKind.startsWith('melee_') ? 380 : 520,
    scaleMult: isEnemy ? bossScale : playerScale,
    anchorProfile: effectiveAnchorProfile,
  };
}

function resolveCombatActionPixelVfxCore(opts: {
  action: CombatActionVfxInput;
  actorUnit?: Unit | null;
  targetUnit?: Unit | null;
  playerScale: number;
  bossScale?: number;
  targetScale?: number;
}): ResolvedCombatVfxSpec | null {
  const { action: act, actorUnit, targetUnit, playerScale, bossScale = 0.85, targetScale } = opts;
  if (act.kind === 'CAST_START') return null;
  const effectiveTargetScale = targetScale ?? playerScale;

  const spText = `${act.spellId ?? ''} ${act.spellName ?? ''}`.toLowerCase();
  const isEnemy = isEnemyActorStrict(actorUnit, act.actorId);
  const spellDef = act.spellId ? getSpellByAnyId(act.spellId) : undefined;
  const themeClassId = actorUnit?.classId;
  const schoolTheme = spellDef
    ? schoolToPixelTheme(spellDef.school, inferThemeFromSpellText(spText, themeClassId))
    : undefined;

  // 死神 5000 收割（harvest）已由权威 CONE_WARNING 矢量扇形精确绘制覆盖范围，不再叠加错位的像素 boss_cone
  if (/^harvest$/i.test(act.spellId || '') || spText.includes('收割')) {
    return null;
  }
  if (/death_pact|pact_beam|sh_death_pact|死亡契约/i.test(spText)) {
    return {
      kind: 'sh_death_pact_beam',
      theme: 'shadow',
      durationMs: 1100,
      scaleMult: isEnemy ? bossScale * 0.9 : 1.35,
      dedupeRadius: 36,
    };
  }
  if (/sm_resurrection_pillar|resurrection_pillar|whitemane_res|whitemane_resurrection|大教堂复活|圣光复活光柱/i.test(spText)) {
    return {
      kind: 'sm_resurrection_pillar',
      theme: 'holy',
      durationMs: 1400,
      scaleMult: 1.5,
      dedupeRadius: 36,
    };
  }
  if (/boss_beam_resurrect|灵魂接引/i.test(spText)) {
    return {
      kind: 'boss_beam_resurrect',
      theme: 'shadow',
      durationMs: 1200,
      scaleMult: 1.5,
      dedupeRadius: 36,
    };
  }
  if (/swirling_vapors|void_mists_veil|mists_veil|twilight_veil|迷雾降临|暮光压制|全屏迷雾/i.test(spText)) {
    return {
      kind: 'void_mists_veil',
      theme: 'shadow',
      durationMs: 1800,
      scaleMult: 1.85,
      dedupeRadius: 36,
    };
  }
  if (/herod_charge|go_for_throat|charge|冲锋|撕喉冲锋/i.test(spText) && act.kind !== 'GROUND_PLACE') {
    return {
      kind: 'charge_afterimage',
      theme: isEnemy ? 'fire' : inferThemeFromSpellText(spText, themeClassId, 'physical'),
      durationMs: 420,
      scaleMult: isEnemy ? bossScale * 0.72 : playerScale * 0.9,
    };
  }
  const hasChainTargets = Array.isArray(act.chainTargetIds) && act.chainTargetIds.length > 0;
  if (
    hasChainTargets ||
    /tether|link|chain|heal_chain|chain_heal|chain_lightning|锁链|连线|链接|弹跳|闪电链|治疗链/i.test(spText)
  ) {
    const isChain = hasChainTargets || /chain|bounce|heal_chain|弹跳|闪电链|治疗链/i.test(spText);
    const isChainHeal = /heal_chain|chain_heal|治疗链/i.test(spText) || (isChain && act.visualTone === 'HEAL');
    const isChainLightning = /chain_lightning|闪电链/i.test(spText);
    const linkVariant: PixelLinkVariant = isChainHeal
      ? 'chain_heal'
      : isChainLightning
        ? 'chain_lightning'
        : /toxic_link|毒性链接/i.test(spText)
          ? 'toxic_link'
          : /resonating_crystal|共鸣水晶/i.test(spText)
            ? 'resonating_crystal'
            : /conductive_crystal|传导水晶/i.test(spText)
              ? 'conductive_crystal'
              : 'default';
    const resolvedTheme: PixelVfxTheme =
      isChainLightning || /lightning|frost|冰霜|寒冰|闪电/i.test(spText)
        ? 'frost'
        : isChainHeal || /toxic|venom|毒|酸|nature|自然/i.test(spText)
          ? 'nature'
          : /shadow|void|death|暗影|虚空/i.test(spText)
            ? 'shadow'
            : /holy|圣光|神圣|sacred|power_word|真言术/i.test(spText) ||
                themeClassId === 'PALADIN' ||
                themeClassId === 'PRIEST'
              ? 'holy'
              : schoolTheme ?? 'frost';
    return {
      kind: isChain ? 'chain_bounce' : 'link_tether',
      theme: resolvedTheme,
      linkVariant,
      durationMs: isChainHeal ? 420 : isChainLightning ? 340 : 780,
      scaleMult: (isEnemy ? bossScale : playerScale) * 0.95,
    };
  }

  // 2) Healing actions (Player/Friendly)
  // Color rule: player healing ground terrains are GREEN ('nature') by default, allowing Healing Rain ('frost' blue) as exception.
  if (act.visualTone === 'HEAL') {
    const isHealingRain = /healing_rain|治疗之雨/i.test(spText);
    const isTerrainHeal =
      /healing_rain|efflorescence|swiftmend|healing_tide|lightwell|tranquility|治疗之雨|百花齐放|治疗之潮|圣光井|宁静/i.test(
        spText
      );
    if (isHealingRain) {
      // 治疗之雨粒子特效由活跃 groundEffects（remainingMs > 0）实时驱动，确保技能倒计时结束立刻消失
      return null;
    }
    if (isTerrainHeal) {
      // Persistent ground rings & heal_aoe particles already render from groundEffects (`HEAL_ZONE`/`TOTEM`) in GREEN ('nature')
      return null;
    }
    const healTheme: PixelVfxTheme =
      /riptide|healing_wave|greater_healing_wave|healing_surge|激流|治疗波|治疗之涌/i.test(spText)
        ? 'frost'
        : /flash_heal|greater_heal|\bheal\b|renew|word_of_glory|holy_light|divine_light|flash_of_light|holy_shock|light_of_dawn|holy_radiance|penance|circle_of_healing|prayer_of|divine_hymn|快速治疗|强效治疗|治疗术|恢复|荣耀圣令|圣光|神圣震击|黎明圣光|苦修|祷言|治疗之环|神圣赞美诗/i.test(
              spText
            )
          ? 'holy'
          : schoolTheme ?? 'nature';
    return {
      kind: 'heal_single',
      theme: healTheme,
      durationMs: 420,
      scaleMult: effectiveTargetScale * 1.45,
    };
  }

  // 3) Enemy (Boss + Summoned Add) routing BEFORE player skill regexes
  if (isEnemy) {
    const enemyProfile = resolveEnemyWeaponCategory(actorUnit, act.actorId);
    const enemyTheme =
      schoolTheme && schoolTheme !== 'physical'
        ? schoolTheme
        : inferThemeFromSpellText(spText, undefined, enemyProfile.defaultTheme);

    const isCone =
      /cone|breath|harvest|shockwave|shield_of_perfidious|pistol_barrage|锥|吐息|收割|冲击波|背信之盾|双枪弹幕/i.test(
        spText
      ) && !/pool|zone|fire|void|地裂|毒池|火区|危险|领域/i.test(spText);
    if (isCone) {
      return {
        kind: 'boss_cone',
        theme: enemyTheme === 'physical' ? 'fire' : enemyTheme,
        durationMs: 900,
        useActorAsTarget: false, // Point cone from boss toward primary target
        scaleMult: bossScale,
        dedupeRadius: 36,
      };
    }

    const isEnemyGroundAoe =
      act.kind === 'GROUND_PLACE' ||
      /nova|quake|pool|zone|desecration|blizzard|overdrive|cataclysm|eruption|sludge|black_blood|black_blood_ball|void_diffusion|call_blood|call_aids|summon_|rain|blaze|explosion|slam|stomp|地震|震荡|践踏|地裂|毒池|火区|黑血|亵渎|大灾变|爆发|烈焰爆|奥术爆炸|抛掷药剂|熔岩|酸|虚空/i.test(
        spText
      );
    if (isEnemyGroundAoe) {
      return {
        kind: 'boss_ground',
        theme: enemyTheme,
        durationMs: 1200,
        scaleMult: bossScale,
        dedupeRadius: 36,
      };
    }

    const isMeleeAoe =
      /whirlwind|cleave|bladestorm|swipe|旋风斩|顺劈/i.test(spText);
    if (isMeleeAoe) {
      return {
        kind: enemyProfile.defaultStyle === 'spear' ? 'melee_spear_aoe' : 'melee_sword_aoe',
        theme: enemyTheme,
        durationMs: enemyProfile.defaultStyle === 'spear' ? 420 : 650,
        useActorAsTarget: true,
        scaleMult: bossScale * 0.68,
        dedupeRadius: 36,
      };
    }

    const isExplicitMeleeAttack =
      (enemyProfile.defaultStyle !== 'gun' &&
        (act.kind === 'MELEE' || act.spellId === 'auto_attack')) ||
      /strike|slash|smite|knockout|bloodletting|devastate|crush_armor|torso_assault|focused_assault|reaper_strike|malefic_strike|vanessa_strike|jindo_strike|zanzil_strike|thalnoren_strike|loksey_strike|herod_strike|fists_of_frost|glubtok|cookie|oaf_smash|打击|重击|重殴|放血|爪|撕|拳|啃咬|砍/i.test(
        spText
      );
    const isExplicitRangedAttack =
      act.kind === 'RANGED' ||
      /shot|bullet|barrage|bolt|spike|shards|elixir|throw_food|throw|arrow|fireball|frostbolt|arcane|flame_spike|ice_shards|disrupting_shadows|searing_blood|shadow_bolt|cursed_bullets|willey_shot|射击|弹|抛掷|暗影箭|碎片|尖刺|药剂|箭|炮/i.test(
        spText
      );

    // Respect weapon identity: ranged gun/caster bosses shoot even on basic attacks, melee/spear bosses & adds slash/thrust
    if (!isExplicitRangedAttack && (isExplicitMeleeAttack || enemyProfile.defaultStyle === 'sword' || enemyProfile.defaultStyle === 'spear')) {
      const style = enemyProfile.defaultStyle === 'spear' ? 'melee_spear_single' : 'melee_sword_single';
      const isBossSize = actorUnit?.unitKind === 'BOSS' || act.actorId === 'boss' || act.actorId.startsWith('boss');
      const unitScale = isBossSize ? bossScale * 0.58 : playerScale * 0.85;
      return {
        kind: style,
        theme: enemyTheme,
        durationMs: style === 'melee_spear_single' ? 320 : 380,
        scaleMult: unitScale,
      };
    }

    const isBossSize = actorUnit?.unitKind === 'BOSS' || act.actorId === 'boss' || act.actorId.startsWith('boss');
    return {
      kind: 'ranged_single',
      theme: enemyTheme,
      durationMs: 540,
      scaleMult: isBossSize ? bossScale * 0.56 : playerScale * 0.72,
    };
  }

  // 4) Knockback skills: single-target → 突刺 (melee_spear_single), AoE → 横扫 (melee_sword_aoe)
  const isKnockbackSpell =
    act.kind === 'KNOCKBACK' ||
    /knockback|typhoon|thunderstorm|blast_wave|shockwave|whiplash|gust_of_wind|击退|台风|雷霆风暴|冲击波|震荡波/i.test(
      spText
    );
  if (isKnockbackSpell) {
    const isKnockbackAoe =
      spellDef?.targetType === 'AOE_ENEMY' ||
      /typhoon|thunderstorm|blast_wave|shockwave|台风|雷霆风暴|冲击波|震荡波/i.test(spText) ||
      (typeof act.radius === 'number' && act.radius > 0);
    const resolvedTheme =
      schoolTheme && schoolTheme !== 'physical'
        ? schoolTheme
        : inferThemeFromSpellText(spText, themeClassId, 'physical');
    return {
      kind: isKnockbackAoe ? 'melee_sword_aoe' : 'melee_spear_single',
      theme: resolvedTheme,
      durationMs: isKnockbackAoe ? 520 : 320,
      useActorAsTarget: false,
      scaleMult: playerScale * (isKnockbackAoe ? 0.9 : 0.78),
      dedupeRadius: isKnockbackAoe ? 36 : undefined,
    };
  }

  // 5) Player / Friendly AI actions: consult ClassRegistry spell school/range + weapon binding
  const isSpecMelee = isMeleeClassSpec(actorUnit?.classId, actorUnit?.spec);
  const spellIsExplicitRanged =
    act.kind === 'RANGED' ||
    /shot|arrow|kill_command|serpent_sting|black_arrow|cobra_shot|arcane_shot|aimed_shot|steady_shot|chimera_shot|explosive_shot|explosive_trap|multi_shot|kill_shot|silencing_shot|bolt|fireball|pyroblast|frostbolt|ice_lance|deep_freeze|frozen_orb|blizzard|flamestorm|living_bomb|scorch|arcane_|starfire|wrath|starsurge|moonfire|sunfire|starfall|hurricane|mind_blast|mind_flay|mind_sear|shadow_word|vampiric_touch|smite|penance|corruption|bane_of|unstable_affliction|haunt|drain_soul|seed_of_corruption|hand_of_guldan|incinerate|immolation|chaos_bolt|conflagrate|shadowburn|rain_of_fire|lightning|lava_burst|earth_shock|flame_shock|wind_shear|judgement|judgment|avengers_shield|hammer_of_wrath|exorcism|death_coil|howling_blast|outbreak|箭|射击|火球|炎爆|寒冰箭|冰枪|宝珠|暴风雪|烈焰风暴|奥术|星火|愤怒|星涌|月火|日火|星辰|飓风|震爆|鞭笞|灼烧|痛|灭|吸血鬼|惩击|苦修|腐蚀|灾祸|痛苦无常|鬼影|吸取|古尔丹|烧尽|献祭|混乱之箭|燃烧|火焰之雨|闪电|熔岩爆裂|震击|风剪|审判|复仇者之盾|愤怒之锤|凋零缠绕|凛风冲击/i.test(
      spText
    );

  const isPlayerMelee =
    !spellIsExplicitRanged &&
    (act.kind === 'MELEE' ||
      (act.spellId === 'auto_attack' && (isSpecMelee || themeClassId === 'ROGUE' || themeClassId === 'WARRIOR' || themeClassId === 'DK' || themeClassId === 'PALADIN')) ||
      /whirlwind|bladestorm|cleave|thunder_clap|shockwave|blade_flurry|fan_of_knives|strike|slash|slam|stomp|swipe|mangle|shred|rake|lacerate|ferocious_bite|rip|raptor|crusader|templar|shield_of_the_righteous|hammer_of_the_righteous|divine_storm|mutilate|backstab|eviscerate|hemorrhage|envenom|rupture|ambush|sinister_strike|bloodthirst|raging_blow|colossus_smash|mortal_strike|overpower|execute|revenge|shield_slam|devastate|pummel|kick|rebuke|skull_bash|heroic_strike|heart_strike|death_strike|rune_strike|obliterate|frost_strike|scourge_strike|festering_strike|stormstrike|lava_lash|普攻|平砍|砍击|劈砍|重击|打击|旋风斩|剑刃风暴|剑刃乱舞|刀扇|顺劈|雷霆一击|震荡波|猛禽|裂伤|撕碎|斜掠|割伤|凶猛撕咬|割裂|横扫|十字军|裁决|正义盾击|正义之锤|神圣风暴|毁伤|背刺|刺骨|出血|毒化|伏击|影袭|嗜血|怒击|巨人打击|致死打击|压制|猛击|斩杀|复仇|盾牌猛击|英勇打击|心脏打击|灵界打击|符文打击|湮灭|冰霜打击|天灾打击|脓疮打击|风暴打击|熔岩猛击|拳击|脚踢|责难/i.test(
        spText
      ) ||
      (spellDef != null && (spellDef.rangePx ?? 320) <= 100 && spellDef.targetType !== 'AOE_ALLY' && spellDef.targetType !== 'SINGLE_ALLY' && isSpecMelee));

  if (isPlayerMelee) {
    const style = resolvePlayerMeleeStyle(actorUnit, spText);
    const isSpear = style === 'spear';
    const isAoe =
      (/whirlwind|bladestorm|cleave|thunder_clap|shockwave|blade_flurry|fan_of_knives|divine_storm|hammer_of_the_righteous|swipe|heart_strike|fire_nova|thunderstorm|旋风斩|剑刃风暴|剑刃乱舞|刀扇|顺劈|雷霆一击|震荡波|神圣风暴|正义之锤|横扫|心脏打击/i.test(
        spText
      ) ||
        spellDef?.targetType === 'AOE_ENEMY') &&
      !/raptor|猛禽/i.test(spText);
    const resolvedTheme =
      schoolTheme && schoolTheme !== 'physical'
        ? schoolTheme
        : inferThemeFromSpellText(spText, themeClassId, 'physical');
    return {
      kind: isSpear
        ? isAoe
          ? 'melee_spear_aoe'
          : 'melee_spear_single'
        : isAoe
          ? 'melee_sword_aoe'
          : 'melee_sword_single',
      theme: resolvedTheme,
      durationMs: isSpear ? (isAoe ? 420 : 320) : isAoe ? 650 : 380,
      useActorAsTarget: false, // Keep target direction so spears/slashes aim toward victim
      scaleMult: playerScale * (isAoe ? 0.85 : 0.72),
      dedupeRadius: isAoe ? 36 : undefined,
    };
  }

  // Ranged / Caster Player abilities (skip pure self/raid buff cries)
  if (
    spellDef &&
    spellDef.targetType === 'AOE_ALLY' &&
    !/rain_of_fire|blizzard|flamestorm|starfall|hurricane|immolation_aura|arcane_explosion|fan_of_knives|thunderstorm|fire_nova|blood_boil|mind_sear/i.test(spText)
  ) {
    return null;
  }

  const isRangedAoe =
    /volley|meteor|rain|blizzard|starfall|hurricane|flamestorm|seed_of_corruption|hand_of_guldan|mind_sear|arcane_explosion|multi_shot|explosive_trap|blood_boil|fire_nova|thunderstorm|雨|暴风雪|烈焰风暴|流星|箭雨|弹幕|群体|星辰|飓风|多重射击|爆炸陷阱|古尔丹|腐蚀之种|精神灼烧|魔爆|血液沸腾|火焰新星|雷霆风暴/i.test(
      spText
    ) ||
    spellDef?.targetType === 'AOE_ENEMY' ||
    spellDef?.targetType === 'GROUND';

  const resolvedTheme =
    schoolTheme ??
    inferThemeFromSpellText(
      spText,
      themeClassId,
      themeClassId === 'HUNTER' ? 'nature' : 'physical'
    );

  // Target check when target is player-owned summon/pet: still shoot toward targetUnit or target coords
  void targetUnit;

  return {
    kind: isRangedAoe ? 'ranged_aoe' : 'ranged_single',
    theme: resolvedTheme,
    durationMs: isRangedAoe ? 720 : 540,
    groundRadiusPx: act.radius ?? spellDef?.aoeRadiusPx,
    scaleMult: playerScale * (isRangedAoe ? 1.05 : 0.68),
    dedupeRadius: isRangedAoe ? 36 : undefined,
    maxRangePx: actorUnit?.isPlayer ? 360 : undefined,
  };
}

/**
 * Compute actual world-space coordinates for a combat VFX entry (used for camera depth sorting).
 * Kept separate from draw anchor endpoints (e.g. projectile draws weaponPos -> bodyCenter arc,
 * while actualPos tracks the physical trajectory along the ground/flight path).
 */
export function resolveCombatVfxActualPos(opts: {
  kind: ResolvedCombatPixelVfxKind | 'cc_imprison';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
}): { x: number; y: number } {
  const { kind, fromX, fromY, toX, toY, progress } = opts;
  if (kind === 'ranged_single') {
    const fastT = Math.min(1, (((progress % 1) + 1) % 1) * 2);
    const ft = Math.min(1, fastT / 0.72);
    return {
      x: fromX + (toX - fromX) * ft,
      y: fromY + (toY - fromY) * ft,
    };
  }
  if (kind === 'melee_spear_aoe' || kind === 'boss_cone') {
    return { x: fromX, y: fromY };
  }
  if (
    kind === 'link_tether' ||
    kind === 'chain_bounce' ||
    kind === 'sh_death_pact_beam' ||
    kind === 'charge_afterimage'
  ) {
    return { x: (fromX + toX) * 0.5, y: (fromY + toY) * 0.5 };
  }
  return { x: toX, y: toY };
}

/**
 * Compute world-space depth for a combat VFX entry so the 2.5D painter's sort
 * occludes behind-boss/behind-pillar effects while keeping front-facing effects visible.
 * Larger depth = closer to camera = drawn later.
 */
export function resolveCombatVfxDepth(opts: {
  kind: ResolvedCombatPixelVfxKind | 'cc_imprison';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
  depthAt: (wx: number, wy: number) => number;
}): number {
  const { kind, fromX, fromY, toX, toY, progress, depthAt } = opts;

  if (
    kind === 'void_mists_veil' ||
    kind === 'full_screen_mist'
  ) {
    return Number.POSITIVE_INFINITY;
  }

  const dFrom = depthAt(fromX, fromY);
  const dTo = depthAt(toX, toY);

  if (kind === 'ranged_single') {
    // Interpolate current flight coordinates (matches flyEnd=0.72 impact phase)
    const fastT = Math.min(1, ((progress % 1) + 1) % 1 * 2);
    const ft = Math.min(1, fastT / 0.72);
    const curX = fromX + (toX - fromX) * ft;
    const curY = fromY + (toY - fromY) * ft;
    return depthAt(curX, curY) + 0.15;
  }

  if (kind === 'melee_sword_single' || kind === 'melee_spear_single') {
    const delta = dFrom - dTo;
    if (Math.abs(delta) < 0.5) return dTo + 0.35;
    // Place contact slightly toward attacker side of target:
    // attacker behind boss (dFrom < dTo) => depth < dTo (occluded by boss);
    // attacker in front of boss (dFrom > dTo) => depth > dTo (drawn in front of boss).
    return dTo + Math.sign(delta) * Math.min(6, Math.abs(delta) * 0.45);
  }

  if (kind === 'melee_spear_aoe' || kind === 'boss_cone') {
    return dFrom + 0.25;
  }

  if (kind === 'link_tether' || kind === 'chain_bounce' || kind === 'sh_death_pact_beam' || kind === 'charge_afterimage') {
    return (dFrom + dTo) * 0.5 + 0.25;
  }

  if (kind === 'ranged_aoe') {
    return dTo + 0.1;
  }

  // heal_single, ward_shield, cc_imprison, melee_sword_aoe, sm_resurrection_pillar, boss_beam_resurrect
  return dTo + 0.25;
}

/**
 * Resolve dynamic visual scale ratio for a combat unit (player / add / boss)
 * relative to the player character scale:
 * - Player & Add: 2x player scale
 * - Boss: 4x player scale
 */
export function resolveVfxEntityScaleFactor(opts: {
  unit?: Unit | null;
  actorId?: string;
  playerScale: number;
  bossScale: number;
  monsterScale: number;
  monsterBodyScale?: number;
}): number {
  const { unit, actorId = '', playerScale } = opts;
  const isBoss =
    actorId === 'boss' ||
    actorId.startsWith('boss') ||
    unit?.unitKind === 'BOSS' ||
    unit?.classId === 'BOSS';
  if (isBoss) {
    return playerScale * 4;
  }
  return playerScale * 2;
}

export const HEAVY_HIT_DURATION_MS = 500;
export const HEAVY_HIT_MAX_HP_RATIO = 0.2;
export const HEAVY_HIT_REMAINING_HP_RATIO = 0.3;

export type CharacterActionPose = 'hit' | 'move' | 'cast' | 'idle';

/**
 * Determine whether a single hit qualifies as a heavy hit:
 * >= 20% of maxHp OR >= 30% of pre-hit remaining Hp.
 */
export function isHeavyHitDamage(
  dmg: number,
  maxHp: number,
  prevRemainingHp: number
): boolean {
  if (!(dmg > 0)) return false;
  if (maxHp > 0 && dmg >= maxHp * HEAVY_HIT_MAX_HP_RATIO) return true;
  if (prevRemainingHp > 0 && dmg >= prevRemainingHp * HEAVY_HIT_REMAINING_HP_RATIO) return true;
  return false;
}

/**
 * Resolve character animation pose with strict priority:
 * 受击 (hit) > 走路 (move) > 施法 (cast) > 呼吸 (idle).
 */
export function resolveCharacterActionState(opts: {
  isHit: boolean;
  isMoving: boolean;
  isCasting: boolean;
}): CharacterActionPose {
  if (opts.isHit) return 'hit';
  if (opts.isMoving) return 'move';
  if (opts.isCasting) return 'cast';
  return 'idle';
}

/**
 * Resolve crisp character-density particle scale for ground AoE pixel overlays
 * (like healing_rain / heal_aoe) so raindrops stay sharp rather than scaling with zone radius.
 */
export function resolveAoeParticlePixelScale(charScale: number, zoomMul: number): number {
  return Math.round(Math.min(2.4, Math.max(0.55, (charScale / 0.384) * 0.38 * zoomMul)) * 20) / 20;
}

/**
 * Resolve Maze trash mob attack pixel VFX matching modeled weapons.
 */
export function resolveMazeTrashVfx(mobModel: string | undefined, mobName?: string): {
  kind: 'melee_sword_single' | 'melee_spear_single' | 'ranged_single';
  theme: PixelVfxTheme;
  durationMs: number;
} {
  const model = (mobModel || '').toUpperCase();
  const label = `${model} ${mobName || ''}`.toLowerCase();

  if (model === 'SCARLET_ACOLYTE' || model === 'ACOLYTE_ZIGGURAT' || /侍僧|acolyte/.test(label)) {
    return { kind: 'ranged_single', theme: model === 'SCARLET_ACOLYTE' ? 'holy' : 'shadow', durationMs: 480 };
  }
  if (model === 'VENOM_WARLOCK' || /术士|warlock/.test(label)) {
    return { kind: 'ranged_single', theme: 'shadow', durationMs: 480 };
  }
  if (model === 'GOBLIN_TECH' || /技师|goblin_tech/.test(label)) {
    return { kind: 'ranged_single', theme: 'fire', durationMs: 460 };
  }
  if (model === 'SCARLET_TRACKER' || /追踪者|猎手|弓/.test(label)) {
    return { kind: 'ranged_single', theme: 'nature', durationMs: 440 };
  }
  if (model === 'LAVA_DRAKE' || model === 'SKYFIRE_DRAKE' || /幼龙|飞龙|drake/.test(label)) {
    return { kind: 'ranged_single', theme: 'fire', durationMs: 480 };
  }
  if (model === 'GARGOYLE_SENTRY' || /石像鬼|gargoyle/.test(label)) {
    return { kind: 'ranged_single', theme: 'shadow', durationMs: 480 };
  }
  if (model === 'SCARLET_FOOTMAN' || model === 'SCARLET_CENTURION' || /步兵|百夫长|长矛|长枪/.test(label)) {
    return { kind: 'melee_spear_single', theme: 'physical', durationMs: 320 };
  }
  if (model === 'DARK_WOLF' || model === 'WORGEN_PATROL' || /狼人|黑狼|猎犬/.test(label)) {
    return { kind: 'melee_sword_single', theme: 'shadow', durationMs: 360 };
  }
  if (model === 'TROLL_BERSERKER' || /狂战士/.test(label)) {
    return { kind: 'melee_sword_single', theme: 'physical', durationMs: 360 };
  }
  return { kind: 'melee_sword_single', theme: 'physical', durationMs: 360 };
}

/**
 * Resolve Maze player attack pixel VFX matching class weapons and melee/ranged specs.
 */
export function resolveMazePlayerVfx(caster: Unit): {
  kind: 'melee_sword_single' | 'melee_spear_single' | 'ranged_single';
  theme: PixelVfxTheme;
  durationMs: number;
} {
  if (isMeleeClassSpec(caster.classId, caster.spec)) {
    const style = MELEE_VFX_CLASS_BINDING[caster.classId as keyof typeof MELEE_VFX_CLASS_BINDING] ?? 'sword';
    const theme: PixelVfxTheme =
      caster.classId === 'DK'
        ? 'frost'
        : caster.classId === 'PALADIN'
          ? 'holy'
          : caster.classId === 'DRUID' || caster.classId === 'SHAMAN'
            ? 'nature'
            : 'physical';
    return {
      kind: style === 'spear' ? 'melee_spear_single' : 'melee_sword_single',
      theme,
      durationMs: style === 'spear' ? 320 : 360,
    };
  }
  const theme: PixelVfxTheme =
    caster.classId === 'MAGE'
      ? 'frost'
      : caster.classId === 'WARLOCK'
        ? 'shadow'
        : caster.classId === 'PRIEST'
          ? 'holy'
          : caster.classId === 'SHAMAN'
            ? 'frost'
            : 'nature';
  return { kind: 'ranged_single', theme, durationMs: 480 };
}

const CC_BUFF_TAG_SET = new Set([
  'STUN',
  'ROOT',
  'CC',
  'FREEZE',
  'SILENCE',
  'FEAR',
  'POLYMORPH',
  'MIND_CONTROL',
  'CHARM',
  'SLEEP',
  'DISORIENT',
]);

/**
 * Resolve persistent CC/control buff pixel VFX (cc_imprison + theme) for a unit.
 * Covers stun, root, fear, mind control, silence, polymorph, freeze, asphyxiate, ice tomb, etc.
 */
export function resolveUnitCcVfx(
  unit: { buffs?: Array<{ spellId?: string; name?: string; tags?: string[] }> } | null | undefined
): { kind: 'cc_imprison'; theme: PixelVfxTheme } | null {
  const buffs = unit?.buffs;
  if (!buffs || buffs.length === 0) return null;

  const ccBuff = buffs.find((b) => {
    const sid = (b.spellId || '').toLowerCase();
    if (
      sid === 'asphyxiate' ||
      sid === 'ice_tomb' ||
      sid.includes('fear') ||
      sid.includes('mind_control') ||
      sid.includes('polymorph') ||
      sid.includes('silence') ||
      sid.includes('hammer_of_justice') ||
      sid.includes('frost_nova') ||
      sid.includes('deep_freeze') ||
      sid.includes('entangling_roots')
    ) {
      return true;
    }
    return Boolean(b.tags?.some((t) => CC_BUFF_TAG_SET.has(String(t).toUpperCase())));
  });

  if (!ccBuff) return null;

  const sid = (ccBuff.spellId || '').toLowerCase();
  const tags = (ccBuff.tags || []).map((t) => String(t).toUpperCase());

  let theme: PixelVfxTheme = 'physical';
  if (
    sid === 'ice_tomb' ||
    sid.includes('frost') ||
    sid.includes('freeze') ||
    sid.includes('polymorph') ||
    sid.includes('silence') ||
    tags.includes('FREEZE') ||
    tags.includes('POLYMORPH') ||
    tags.includes('SILENCE')
  ) {
    theme = 'frost';
  } else if (
    sid === 'asphyxiate' ||
    sid.includes('fear') ||
    sid.includes('mind_control') ||
    tags.includes('FEAR') ||
    tags.includes('MIND_CONTROL') ||
    tags.includes('CHARM')
  ) {
    theme = 'shadow';
  } else if (sid.includes('hammer_of_justice') || sid.includes('holy')) {
    theme = 'holy';
  } else if (sid.includes('entangling_roots') || sid.includes('nature')) {
    theme = 'nature';
  }

  return { kind: 'cc_imprison', theme };
}

export interface UnitVfxAnchors {
  bottomCenter: { x: number; y: number };
  bodyCenter: { x: number; y: number };
  weaponPos: { x: number; y: number };
  bodyWidthPx: number;
  bodyHeightPx: number;
  /** 标准化 5 位置锚点几何体（含 unitCoord / geometricCenter / regions.weapon|head|chest|feet / 包围盒） */
  geometry: VfxUnitAnchorGeometry;
}

/**
 * Resolve unit screen-space geometry anchors assuming the unit's feet center is planted at (screenX, screenY).
 * Provides bottomCenter (feet), symmetric bodyCenter (overall bounding midpoint), and facing-aware weaponPos.
 */
export function resolveUnitVfxAnchors(opts: {
  unit?: Unit | null;
  unitId?: string;
  screenX: number;
  screenY: number;
  viewFacingRad?: number;
  zoom?: number;
  charScale?: number;
  bossScale?: number;
  monsterScale?: number;
  monsterBodyScale?: number;
}): UnitVfxAnchors {
  const {
    unit,
    unitId = '',
    screenX,
    screenY,
    viewFacingRad = Math.PI / 2,
    zoom = 1,
    charScale = 0.384,
    bossScale = 0.627,
    monsterScale = 0.6,
    monsterBodyScale = 1,
  } = opts;
  const z = zoom > 0 ? zoom : 1;
  const isBoss =
    unit?.unitKind === 'BOSS' ||
    unit?.classId === 'BOSS' ||
    unitId === 'boss' ||
    unitId.startsWith('boss');
  const isPet = Boolean(unit?.isPet || unit?.unitKind === 'PET');
  const isAdd =
    !isBoss &&
    !isPet &&
    (unit?.unitKind === 'ADD' ||
      unit?.role === 'ENEMY' ||
      unitId.startsWith('add_') ||
      unitId.startsWith('trash_'));

  let bodyWidthPx: number;
  let bodyHeightPx: number;
  let weaponForwardPx: number;
  let weaponRightPx: number;
  const weaponLiftRatio = 0.52;

  if (isBoss) {
    const s = 1.05 * bossScale * z;
    bodyWidthPx = 64 * s;
    bodyHeightPx = 84 * s;
    weaponForwardPx = 28 * s;
    weaponRightPx = 8 * s;
  } else if (isAdd) {
    const s = 0.92 * monsterScale * monsterBodyScale * z;
    bodyWidthPx = 48 * s;
    bodyHeightPx = 56 * s;
    weaponForwardPx = 18 * s;
    weaponRightPx = 5 * s;
  } else if (isPet) {
    const s = 0.78 * charScale * z;
    bodyWidthPx = 44 * s;
    bodyHeightPx = 56 * s;
    weaponForwardPx = 14 * s;
    weaponRightPx = 4 * s;
  } else {
    const bodyMult = unit?.isPlayer ? 1.05 : 0.96;
    const s = bodyMult * charScale * z;
    bodyWidthPx = 44 * s;
    bodyHeightPx = 62 * s;
    weaponForwardPx = 16 * s;
    weaponRightPx = 5 * s;
  }

  const geometry = buildUnitAnchorGeometry({
    unitId: unitId || unit?.id,
    feetX: screenX,
    feetY: screenY,
    bodyWidthPx,
    bodyHeightPx,
    viewFacingRad,
    weaponForwardPx,
    weaponRightPx,
    weaponLiftRatio,
  });

  return {
    bottomCenter: geometry.unitCoord,
    bodyCenter: geometry.geometricCenter,
    weaponPos: geometry.regions.weapon,
    bodyWidthPx,
    bodyHeightPx,
    geometry,
  };
}

/**
 * Resolve exact VFX start & end screen positions via the unified `vfxAnchorSystem`:
 * - Uses explicit `anchorProfile` (skill override or VFX default from JSON) when provided,
 *   otherwise resolves `getEffectiveVfxDefaultAnchor(kind)`.
 * - Supports all 5 placement modes (`coord`, `unit_coord`, `geometric_center`, `region`, `random_range`).
 */
export function resolveVfxScreenEndpoints(opts: {
  kind: PixelVfxKind;
  fallbackFrom: { x: number; y: number };
  fallbackTo: { x: number; y: number };
  fromAnchor?: UnitVfxAnchors | null;
  toAnchor?: UnitVfxAnchors | null;
  fromIsTerrain?: boolean;
  hitJitterX?: number;
  hitJitterY?: number;
  anchorProfile?: VfxAnchorProfile | null;
  /** 多点链式特效的中间跳（from 已是前一个中间节点而非施法者，按 middle 槽位解析起点） */
  isChainContinuationHop?: boolean;
}): { from: { x: number; y: number }; to: { x: number; y: number } } {
  const {
    kind,
    fallbackFrom,
    fallbackTo,
    fromAnchor,
    toAnchor,
    fromIsTerrain = false,
    hitJitterX = 0,
    hitJitterY = 0,
    anchorProfile,
    isChainContinuationHop = false,
  } = opts;

  const baseProfile = anchorProfile
    ? normalizeVfxAnchorProfile(anchorProfile, kind)
    : getEffectiveVfxDefaultAnchor(kind);

  // 对于单段绘制（包括已拆分成单跳的 multi 段），统一把 multi 映射为当前跳对应的 dual 槽位进行解析
  const effectiveProfile: VfxAnchorProfile =
    baseProfile.topology === 'multi'
      ? {
          topology: 'dual',
          start: isChainContinuationHop
            ? {
                ...(baseProfile.middle ?? baseProfile.end),
                object: 'self',
              }
            : baseProfile.start ?? { object: 'self', placement: 'region', region: 'weapon' },
          end: {
            ...baseProfile.end,
            object: baseProfile.end.object === 'targets' ? 'target' : baseProfile.end.object,
          },
        }
      : baseProfile;

  // 若旧测试/调用方直接传入未带 geometry 的 UnitVfxAnchors，则平滑兼容转换
  const toGeom = (a: UnitVfxAnchors | null | undefined): VfxUnitAnchorGeometry | null => {
    if (!a) return null;
    if (a.geometry) return a.geometry;
    return {
      unitCoord: a.bottomCenter,
      geometricCenter: a.bodyCenter,
      regions: {
        weapon: a.weaponPos,
        head: { x: a.bottomCenter.x, y: a.bottomCenter.y - a.bodyHeightPx * 0.88 },
        chest: { x: a.bottomCenter.x, y: a.bottomCenter.y - a.bodyHeightPx * 0.56 },
        feet: a.bottomCenter,
      },
      bodyWidthPx: a.bodyWidthPx,
      bodyHeightPx: a.bodyHeightPx,
    };
  };

  // 将 [-0.2, 0.2] 抖动范围映射到 [-0.5, 0.5] 归一化范围以匹配中心 40% 体域
  const normJx = Math.max(-0.5, Math.min(0.5, hitJitterX / 0.4));
  const normJy = Math.max(-0.5, Math.min(0.5, hitJitterY / 0.4));

  const plan = resolveVfxAnchorPlan(effectiveProfile, {
    self: toGeom(fromAnchor),
    target: toGeom(toAnchor),
    fromCoord: fallbackFrom,
    toCoord: fallbackTo,
    fromIsTerrain,
    jitterX: normJx,
    jitterY: normJy,
  });

  const seg = plan.segments[0];
  if (!seg) {
    return { from: { ...fallbackFrom }, to: { ...fallbackTo } };
  }
  return {
    from: { x: seg.from.x, y: seg.from.y },
    to: { x: seg.to.x, y: seg.to.y },
  };
}
