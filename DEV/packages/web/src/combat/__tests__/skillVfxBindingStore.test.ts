import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBatchThemeToUnit,
  collectUsedVfxKindsForUnit,
  getBundledSkillVfxCatalog,
  getActiveSkillVfxCatalog,
  orderVfxOptionsWithPinned,
  saveActiveSkillVfxCatalog,
  resetActiveSkillVfxCatalog,
  lookupSkillVfxBinding,
  syncClassSkillByName,
} from '../skillVfxBindingStore.js';
import { resolveCombatActionPixelVfx } from '../vfxBindingResolver.js';

describe('skillVfxBindingStore & runtime resolver integration', () => {
  it('loads bundled catalog with all 10 classes and 6 dungeons', () => {
    const cat = getBundledSkillVfxCatalog();
    assert.equal(cat.classes.length, 10);
    assert.equal(cat.dungeons.length, 6);
  });

  it('respects lore-accurate audited themes for key spells', () => {
    resetActiveSkillVfxCatalog();
    assert.equal(
      lookupSkillVfxBinding({ bossId: 'vishas', spellId: 'vishas_smite', isEnemy: true })?.theme,
      'holy'
    );
    assert.equal(
      lookupSkillVfxBinding({
        bossId: 'mograine_whitemane',
        spellId: 'whitemane_resurrection',
        isEnemy: true,
      })?.theme,
      'holy'
    );
    assert.equal(
      lookupSkillVfxBinding({
        classId: 'SHAMAN',
        specId: 'ELEMENTAL',
        spellId: 'shaman_chain_lightning',
      })?.theme,
      'frost'
    );
  });

  it('applies live JSON edits in resolveCombatActionPixelVfx and resets cleanly', () => {
    const cat = getActiveSkillVfxCatalog();
    const mage = cat.classes.find((c) => c.classId === 'MAGE');
    assert.ok(mage);
    const fireSpec = mage.specs.find((s) => s.specId === 'FIRE');
    assert.ok(fireSpec);
    const sample = fireSpec.skills[0];
    assert.ok(sample);

    const origKind = sample.vfxKind;
    const origTheme = sample.theme;

    sample.vfxKind = 'boss_ground';
    sample.theme = 'shadow';
    saveActiveSkillVfxCatalog(cat);

    const resolved = resolveCombatActionPixelVfx({
      action: { actorId: 'p1', spellId: sample.spellId, spellName: sample.name, kind: 'DAMAGE' },
      actorUnit: { id: 'p1', classId: 'MAGE', spec: 'FIRE', role: 'DPS' } as never,
      playerScale: 1,
    });
    assert.ok(resolved);
    assert.equal(resolved.kind, 'boss_ground');
    assert.equal(resolved.theme, 'shadow');

    resetActiveSkillVfxCatalog();
    const restored = lookupSkillVfxBinding({
      classId: 'MAGE',
      specId: 'FIRE',
      spellId: sample.spellId,
    });
    assert.equal(restored?.vfxKind, origKind);
    assert.equal(restored?.theme, origTheme);
  });

  it('syncs same-class same-name skills across all specs with one edit', () => {
    const cat = getBundledSkillVfxCatalog();
    const warrior = cat.classes.find((c) => c.classId === 'WARRIOR');
    assert.ok(warrior);
    // Find a skill name that appears in at least 2 specs of WARRIOR
    const nameCounts = new Map<string, number>();
    for (const sp of warrior.specs) {
      for (const sk of sp.skills) {
        nameCounts.set(sk.name, (nameCounts.get(sk.name) ?? 0) + 1);
      }
    }
    const shared = [...nameCounts.entries()].find(([, cnt]) => cnt >= 2);
    assert.ok(shared, 'Expected at least one shared skill name across Warrior specs');
    const [sharedName, expectedCount] = shared;

    const updated = syncClassSkillByName(cat, 'WARRIOR', sharedName, {
      vfxKind: 'melee_spear_aoe',
      theme: 'fire',
    });
    assert.equal(updated, expectedCount);
    for (const sp of warrior.specs) {
      for (const sk of sp.skills) {
        if (sk.name === sharedName) {
          assert.equal(sk.vfxKind, 'melee_spear_aoe');
          assert.equal(sk.theme, 'fire');
        }
      }
    }
  });

  it('batch-overrides color theme for a class, boss, or add', () => {
    const cat = getBundledSkillVfxCatalog();
    const clsCount = applyBatchThemeToUnit(cat, { scope: 'classes', classId: 'PALADIN' }, 'holy');
    assert.ok(clsCount > 0);
    const paladin = cat.classes.find((c) => c.classId === 'PALADIN')!;
    for (const sp of paladin.specs) {
      for (const sk of sp.skills) assert.equal(sk.theme, 'holy');
    }

    const firstDungeon = cat.dungeons[0];
    const firstBoss = firstDungeon.bosses[0];
    const bossCount = applyBatchThemeToUnit(
      cat,
      { scope: 'bosses', dungeonId: firstDungeon.dungeonId, bossId: firstBoss.bossId },
      'shadow'
    );
    assert.equal(bossCount, firstBoss.skills.length);
    for (const sk of firstBoss.skills) assert.equal(sk.theme, 'shadow');

    const firstAdd = firstDungeon.adds[0];
    const addCount = applyBatchThemeToUnit(
      cat,
      { scope: 'adds', dungeonId: firstDungeon.dungeonId, addId: firstAdd.addId },
      'nature'
    );
    assert.equal(addCount, firstAdd.skills.length);
    for (const sk of firstAdd.skills) assert.equal(sk.theme, 'nature');
  });

  it('pins unit-used VFX kinds to the top while preserving original option order', () => {
    const cat = getBundledSkillVfxCatalog();
    const used = collectUsedVfxKindsForUnit(cat, { scope: 'classes', classId: 'MAGE' });
    assert.ok(used.size > 0);
    const allOptions = [
      { value: 'melee_sword_single' as const, label: 'A' },
      { value: 'ranged_single' as const, label: 'B' },
      { value: 'ranged_aoe' as const, label: 'C' },
      { value: 'ward_shield' as const, label: 'D' },
      { value: 'none' as const, label: 'E' },
    ];
    const { pinned, rest } = orderVfxOptionsWithPinned(allOptions, used);
    assert.equal(pinned.length + rest.length, allOptions.length);
    // Verify original relative order is preserved in both pinned and rest
    const idxOf = (v: string) => allOptions.findIndex((o) => o.value === v);
    for (let i = 1; i < pinned.length; i++) {
      assert.ok(idxOf(pinned[i - 1].value) < idxOf(pinned[i].value));
    }
    for (let i = 1; i < rest.length; i++) {
      assert.ok(idxOf(rest[i - 1].value) < idxOf(rest[i].value));
    }
    for (const p of pinned) assert.ok(used.has(p.value));
    for (const r of rest) assert.ok(!used.has(r.value));
  });
});
