<script setup lang="ts">
import { fadeModes, useMeteorFade } from '~/utils/meteor'
import { skyModes, skyPreset, type SkySettings } from '~/utils/sky-settings'

const fade = useMeteorFade()
const rate = useState('meteor-preview-rate', () => 100)
const sky = useState<SkySettings>('sky')
const meteors = useState('meteors', () => true)
const preview = useState('meteor-preview', () => 0)
const open = ref(false)
function showMeteor() {
  open.value = false
  preview.value++
}
const controls = ['intensity', 'speed', 'amount', 'glow'] as const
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
      <label v-for="key in controls" :key="key" class="sky-slider">
        {{ t('sky.' + key) }}
        <span aria-hidden="true">{{ sky[key] }} %</span>
        <input
          v-model.number="sky[key]"
          type="range"
          :min="key === 'speed' ? 25 : 0"
          :max="key === 'speed' ? 200 : 100"
          :style="{ '--fill': (key === 'speed' ? ((sky[key] - 25) / 175) * 100 : sky[key]) + '%' }"
          :aria-valuetext="sky[key] + ' %'"
        />
      </label>
      <div class="meteor-controls">
        <USwitch v-model="meteors" :label="t('sky.meteors')" size="sm" />
        <button type="button" @click="showMeteor">{{ t('sky.preview') }}</button>
      </div>
      <label class="meteor-fade">
        {{ t('sky.fadeLabel') }}
        <select v-model="fade">
          <option v-for="mode in fadeModes" :key="mode" :value="mode">
            {{ t('sky.fade.' + mode) }}
          </option>
        </select>
      </label>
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
