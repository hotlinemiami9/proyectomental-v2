<script setup lang="ts">
import { skyModes, skyPreset, type SkySettings } from '~/utils/sky-settings'

const rate = useState('meteor-preview-rate', () => 100)
const sky = useState<SkySettings>('sky')
const meteors = useState('meteors', () => true)
const preview = useState('meteor-preview', () => 0)
const open = ref(false)
function showMeteor() {
  open.value = false
  preview.value++
}
const controls = [
  { key: 'intensity', min: 0, max: 100 },
  { key: 'speed', min: 25, max: 200 },
  { key: 'amount', min: 0, max: 100 },
  { key: 'glow', min: 0, max: 200 },
] as const
const { t } = useI18n()
const panel = computed(() => ({ align: 'end' as const, 'aria-label': t('sky.title') }))
</script>

<template>
  <UPopover v-model:open="open" :content="panel" :ui="{ content: 'sky-panel ring-0' }">
    <button type="button" class="sky-trigger">
      <UIcon name="i-lucide-moon-star" />
      {{ t('sky.title') }}
    </button>
    <template #content>
      <div class="sky-panel-head">
        <h2>{{ t('sky.mode') }}</h2>
        <button type="button" @click="sky = skyPreset(sky.mode)">{{ t('sky.reset') }}</button>
      </div>
      <div class="sky-modes" role="group" :aria-label="t('sky.mode')">
        <button
          v-for="mode in skyModes"
          :key="mode"
          type="button"
          :aria-pressed="sky.mode === mode"
          @click="sky = skyPreset(mode)"
        >
          {{ t('sky.' + mode) }}
        </button>
      </div>
      <label v-for="{ key, min, max } in controls" :key="key" class="sky-slider">
        {{ t('sky.' + key) }}
        <span aria-hidden="true">{{ sky[key] }} %</span>
        <input
          v-model.number="sky[key]"
          type="range"
          :min="min"
          :max="max"
          :style="{ '--fill': ((sky[key] - min) / (max - min)) * 100 + '%' }"
          :aria-valuetext="sky[key] + ' %'"
        />
      </label>
      <div class="meteor-controls">
        <USwitch v-model="meteors" :label="t('sky.meteors')" size="sm" />
        <button type="button" @click="showMeteor">{{ t('sky.preview') }}</button>
      </div>
      <label class="sky-slider meteor-rate">
        {{ t('sky.previewSpeed') }}
        <span aria-hidden="true">{{ rate }} %</span>
        <input
          v-model.number="rate"
          type="range"
          min="5"
          max="100"
          step="5"
          :style="{ '--fill': ((rate - 5) / 95) * 100 + '%' }"
          :aria-valuetext="rate + ' %'"
        />
      </label>
      <p class="hidden motion-reduce:block">{{ t('sky.reduced') }}</p>
    </template>
  </UPopover>
</template>
