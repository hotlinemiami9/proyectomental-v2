<script setup lang="ts">
import { meteorStyles, useMeteorStyle } from '~/utils/meteor-styles'
import { skyModes, skyPreset, type SkySettings } from '~/utils/sky-settings'

const style = useMeteorStyle()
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
      <select v-model="style" class="meteor-style" :aria-label="t('sky.meteorStyle')">
        <option v-for="id in meteorStyles" :key="id" :value="id">{{ t('sky.' + id) }}</option>
      </select>
      <p class="hidden motion-reduce:block">{{ t('sky.reduced') }}</p>
    </template>
  </UPopover>
</template>
