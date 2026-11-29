<template>
  <div class="units-section">
    <div class="units-inner container">
      <h2 class="section-title">Learning Units</h2>
      <p class="section-sub">
        Structured lessons combining vocabulary, phrases, and sentence practice.
      </p>
      <div class="units-grid">
        <router-link
          v-for="entry in entries"
          :key="entry.key"
          :to="entry.to"
          class="unit-card accent-scope"
          :style="{ '--accent': entry.color }"
        >
          <div class="unit-card-icon">{{ entry.icon }}</div>
          <div class="unit-card-body">
            <div class="unit-card-title">{{ entry.title }}</div>
            <div class="unit-card-chinese">
              <span lang="zh-Hant">{{ entry.titleChinese }}</span>
              <span v-if="entry.tag" class="card-tag inline">{{ entry.tag }}</span>
            </div>
            <div class="unit-card-desc">{{ entry.description }}</div>
          </div>
          <div class="unit-card-arrow">→</div>
        </router-link>
        <!-- Coming soon placeholder -->
        <div class="unit-card disabled">
          <div class="unit-card-icon">🛒</div>
          <div class="unit-card-body">
            <div class="unit-card-title">Shopping</div>
            <div class="unit-card-chinese">購物</div>
            <div class="unit-card-desc">Prices, bargaining, and shopping vocabulary.</div>
          </div>
          <div class="card-tag">Coming soon</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { RouteLocationRaw } from 'vue-router'
import { allMenus } from '@learn-chinese/util/menus'
import { allUnits } from '@learn-chinese/util/units'

interface IUnitsEntry {
  key: string
  to: RouteLocationRaw
  icon: string
  color: string
  title: string
  titleChinese: string
  description: string
  tag?: string
}

const entries: IUnitsEntry[] = [
  ...allUnits.map((unit) => ({
    key: `unit-${unit.id}`,
    to: { name: 'UnitLesson', params: { unitId: unit.id } },
    icon: unit.icon,
    color: unit.color,
    title: unit.title,
    titleChinese: unit.titleChinese,
    description: unit.description,
  })),
  ...allMenus.map((menu) => ({
    key: `menu-${menu.id}`,
    to: { name: 'MenuModule', params: { menuId: menu.id } },
    icon: menu.icon,
    color: menu.color,
    title: menu.title,
    titleChinese: menu.titleChinese,
    description: menu.description,
    tag: 'Real menu',
  })),
]
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.units-section {
  max-width: 840px;
  width: 100%;
  padding: 0 24px;
  margin-top: 64px;
}

.units-inner {
  padding: 0 0 96px;
}

.section-title {
  @mixin title 32px;
  color: $color2;
  margin-bottom: 8px;
}

.section-sub {
  @mixin text 17px;
  color: $text2;
  margin-bottom: 40px;
}

.units-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.unit-card {
  @mixin surface-card;
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 24px 20px;
  border-radius: 18px;
  text-decoration: none;
  color: $text1;
  transition: all 0.2s;
  position: relative;
  cursor: pointer;

  &:not(.disabled):hover {
    transform: translateY(-3px);
    box-shadow: 0 10px 28px var(--accent-glow);
    border-color: var(--accent-light);
    background: white;
  }

  &.disabled {
    cursor: default;
    pointer-events: none;
    opacity: 0.55;
  }
}

.unit-card-icon {
  font-size: 36px;
  flex-shrink: 0;
  line-height: 1;
  margin-top: 2px;
}

.unit-card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.unit-card-title {
  @mixin title 18px;
  color: $text1;
}

.unit-card-chinese {
  @mixin title 15px;
  color: var(--accent-ink);
}

.unit-card-desc {
  @mixin text 14px;
  color: $text2;
  margin-top: 4px;
  line-height: 1.5;
  min-height: 64px;
}

.unit-card-arrow {
  @mixin title 20px;
  color: var(--accent);
  flex-shrink: 0;
  align-self: center;
  transition: transform 0.2s;
  .unit-card:hover & {
    transform: translateX(4px);
  }
}

.card-tag {
  position: absolute;
  top: 12px;
  right: 14px;
  @mixin title-regular 12px;
  color: var(--accent-deep);
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  border-radius: 999px;
  padding: 4px 10px;
  &.inline {
    position: static;
    margin-left: 8px;
    padding: 2px 8px;
    vertical-align: 2px;
  }
}

@media (max-width: 720px) {
  .units-inner {
    padding: 56px 0 72px;
  }
  .section-title {
    font-size: 26px;
  }
  .section-sub {
    font-size: 15px;
    margin-bottom: 28px;
  }
  .units-grid {
    grid-template-columns: 1fr;
  }
}
</style>
