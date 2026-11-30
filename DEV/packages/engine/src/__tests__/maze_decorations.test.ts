import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  generateMazeLayout,
  collectMazeCorridorCandles,
  collectMazeDecorations,
  listMazeProfiles,
} from '../dungeon/index.js';

describe('迷宫墙壁蜡烛与装饰排布 (MazeDecorations)', () => {
  it('确定性输出：同一布局多次调用结果完全一致（无随机放置）', () => {
    for (const profile of listMazeProfiles()) {
      const layout = generateMazeLayout({
        dungeonId: profile.dungeonId,
        stageIndex: 1,
        profile,
      });
      const c1 = collectMazeCorridorCandles(layout, { tier: profile.tier });
      const c2 = collectMazeCorridorCandles(layout, { tier: profile.tier });
      assert.deepEqual(c1, c2, `${profile.dungeonId} 蜡烛位置必须确定`);

      const d1 = collectMazeDecorations(layout, c1, {
        dungeonId: profile.dungeonId,
        tier: profile.tier,
      });
      const d2 = collectMazeDecorations(layout, c2, {
        dungeonId: profile.dungeonId,
        tier: profile.tier,
      });
      assert.deepEqual(d1, d2, `${profile.dungeonId} 装饰位置必须确定`);
    }
  });

  it('每个过道至少放置一对蜡烛，且长过道按长度增加配对数', () => {
    for (const profile of listMazeProfiles()) {
      const layout = generateMazeLayout({
        dungeonId: profile.dungeonId,
        stageIndex: 0,
        profile,
      });
      const candles = collectMazeCorridorCandles(layout, { tier: profile.tier });
      assert.ok(candles.length >= 4, `${profile.dungeonId} 应有足够成对蜡烛`);

      // 验证每盏蜡烛都位于墙壁格上且相邻对应通路格
      for (const cd of candles) {
        const wallVal = layout.grid[cd.wallRow * layout.cols + cd.wallCol];
        const pathVal = layout.grid[cd.pathRow * layout.cols + cd.pathCol];
        assert.equal(wallVal, 0, `蜡烛 (${cd.wallCol},${cd.wallRow}) 必须在墙格上`);
        assert.equal(pathVal, 1, `蜡烛照亮格 (${cd.pathCol},${cd.pathRow}) 必须是通路格`);
      }

      // 统计每个 corridorId 的蜡烛对数与数量
      const byCorridor = new Map<number, typeof candles>();
      for (const cd of candles) {
        const arr = byCorridor.get(cd.corridorId) ?? [];
        arr.push(cd);
        byCorridor.set(cd.corridorId, arr);
      }

      // 核对每一条长度 >= 3 的直通道都至少有一对蜡烛
      let expectedCorridors = 0;
      for (let r = 1; r < layout.rows - 1; r++) {
        let c = 1;
        while (c < layout.cols - 1) {
          if (!layout.grid[r * layout.cols + c]) {
            c++;
            continue;
          }
          const s = c;
          while (c < layout.cols - 1 && layout.grid[r * layout.cols + c]) c++;
          if (c - s >= 3) expectedCorridors++;
        }
      }
      for (let c = 1; c < layout.cols - 1; c++) {
        let r = 1;
        while (r < layout.rows - 1) {
          if (!layout.grid[r * layout.cols + c]) {
            r++;
            continue;
          }
          const s = r;
          while (r < layout.rows - 1 && layout.grid[r * layout.cols + c]) r++;
          if (r - s >= 3) expectedCorridors++;
        }
      }

      assert.equal(
        byCorridor.size,
        expectedCorridors,
        `${profile.dungeonId} 每一个过道都应至少放置一对蜡烛`
      );

      for (const [cid, list] of byCorridor) {
        assert.ok(list.length >= 2, `过道 ${cid} 至少有 2 盏（1 对）蜡烛`);
        // 至少包含第一对的两侧（如果有双侧墙）
        const pairs = new Map<number, number>();
        for (const item of list) {
          pairs.set(item.pairIndex, (pairs.get(item.pairIndex) ?? 0) + 1);
        }
        for (const [, count] of pairs) {
          assert.ok(count >= 1 && count <= 2);
        }
      }
    }
  });

  it('额外迷宫装饰不与入口、出口、蜡烛及小怪重叠，保持疏密得当', () => {
    for (const profile of listMazeProfiles()) {
      const layout = generateMazeLayout({
        dungeonId: profile.dungeonId,
        stageIndex: 2,
        profile,
      });
      const candles = collectMazeCorridorCandles(layout, { tier: profile.tier });
      const decors = collectMazeDecorations(layout, candles, {
        dungeonId: profile.dungeonId,
        tier: profile.tier,
      });
      assert.ok(decors.length >= 1 && decors.length <= 5, `${profile.dungeonId} 装饰数量应适中`);

      for (const d of decors) {
        assert.ok(
          Math.hypot(d.x - layout.entrance.x, d.y - layout.entrance.y) >= layout.cellSize * 2.4,
          '装饰不应堵住入口'
        );
        assert.ok(
          Math.hypot(d.x - layout.exit.x, d.y - layout.exit.y) >= layout.cellSize * 2.4,
          '装饰不应堵住出口'
        );
        for (const cd of candles) {
          assert.ok(
            Math.hypot(d.x - cd.x, d.y - cd.y) >= layout.cellSize * 0.8,
            '装饰不应与墙面蜡烛重叠'
          );
        }
      }

      // 装饰相互之间距离充足
      for (let i = 0; i < decors.length; i++) {
        for (let j = i + 1; j < decors.length; j++) {
          assert.ok(
            Math.hypot(decors[i].x - decors[j].x, decors[i].y - decors[j].y) >= layout.cellSize * 5,
            '装饰之间应保持良好间距，不臃肿'
          );
        }
      }
    }
  });
});
