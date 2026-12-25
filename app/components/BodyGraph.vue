<script setup lang="ts">
import type { CenterId, ChartData, ChartChannel } from '~/types/chart'
import { centerContent } from '~/data/interpretations'
const props = defineProps<{ chart: ChartData }>()
const selected = ref<CenterId | null>(null)
const active = computed(() => new Set(props.chart.gates.map((g) => g.gate)))
const focusCenter = computed(() => props.chart.centers.find((c) => c.id === selected.value))
const uid = useId()
type Point = [number, number]
interface Geometry {
  shape: string
  gates: Record<number, Point>
}
const map: Record<CenterId, Geometry> = {
  head: { shape: 'M220 8 278 82H162Z', gates: { 64: [190, 69], 61: [220, 69], 63: [250, 69] } },
  ajna: {
    shape: 'M152 109H288L220 195Z',
    gates: {
      47: [190, 122],
      24: [220, 122],
      4: [250, 122],
      17: [195, 147],
      43: [220, 172],
      11: [245, 147],
    },
  },
  throat: {
    shape: 'M165 218H275V309H165Z',
    gates: {
      62: [190, 231],
      23: [220, 231],
      56: [250, 231],
      16: [178, 252],
      20: [178, 275],
      31: [190, 296],
      8: [220, 296],
      33: [250, 296],
      35: [262, 252],
      12: [262, 274],
      45: [235, 268],
    },
  },
  g: {
    shape: 'M220 337 292 409 220 481 148 409Z',
    gates: {
      7: [192, 384],
      1: [220, 356],
      13: [248, 384],
      10: [167, 409],
      25: [273, 409],
      15: [192, 434],
      2: [220, 462],
      46: [248, 434],
    },
  },
  heart: {
    shape: 'M312 421 366 505H275Z',
    gates: { 21: [314, 449], 51: [305, 471], 26: [294, 492], 40: [343, 492] },
  },
  sacral: {
    shape: 'M165 517H275V609H165Z',
    gates: {
      5: [190, 530],
      14: [220, 530],
      29: [250, 530],
      34: [178, 551],
      27: [178, 573],
      59: [262, 562],
      42: [190, 596],
      3: [220, 596],
      9: [250, 596],
    },
  },
  spleen: {
    shape: 'M14 473 126 563 14 653Z',
    gates: {
      48: [27, 500],
      57: [51, 520],
      44: [76, 541],
      50: [105, 563],
      32: [76, 585],
      28: [51, 606],
      18: [27, 626],
    },
  },
  solarplexus: {
    shape: 'M426 473 314 563 426 653Z',
    gates: {
      36: [413, 500],
      22: [389, 520],
      37: [364, 541],
      6: [335, 563],
      49: [364, 585],
      55: [389, 606],
      30: [413, 626],
    },
  },
  root: {
    shape: 'M165 656H275V756H165Z',
    gates: {
      53: [190, 669],
      60: [220, 669],
      52: [250, 669],
      54: [178, 692],
      38: [178, 716],
      58: [178, 740],
      19: [262, 692],
      39: [262, 716],
      41: [262, 740],
    },
  },
}
const points = Object.assign({}, ...Object.values(map).map((c) => c.gates)) as Record<number, Point>
const bends: Record<string, string> = {
  '16-48': 'Q22 278',
  '20-57': 'Q72 333',
  '20-34': 'Q66 408',
  '10-57': 'Q86 426',
  '10-34': 'Q121 483',
  '12-22': 'Q374 327',
  '35-36': 'Q423 268',
  '21-45': 'Q299 330',
  '26-44': 'Q197 477',
  '18-58': 'Q43 742',
  '28-38': 'Q86 701',
  '32-54': 'Q119 666',
  '19-49': 'Q321 666',
  '39-55': 'Q354 701',
  '30-41': 'Q397 742',
}
function path({ gates: [a, b] }: ChartChannel) {
  return `M${points[a]} ${bends[[Math.min(a, b), Math.max(a, b)].join('-')] || 'L'} ${points[b]}`
}
function toggle(id: CenterId) {
  selected.value = selected.value === id ? null : id
}
</script>
<template>
  <figure class="graph">
    <svg viewBox="0 0 440 770" role="img" :aria-labelledby="uid">
      <title :id="uid">BodyGraph de {{ chart.input.name }}</title>
      <desc>
        Nueve centros y 64 puertas. Las puertas activas aparecen en dorado. El detalle se encuentra
        bajo el gráfico.
      </desc>
      <g fill="none" stroke-linecap="round">
        <path
          v-for="c in chart.channels"
          :key="c.key"
          :d="path(c)"
          :class="['channel', { defined: c.defined }]"
        />
      </g>
      <g
        v-for="center in chart.centers"
        :key="center.id"
        class="node"
        :class="{ defined: center.defined, selected: selected === center.id }"
        @click="toggle(center.id)"
      >
        <title>{{ center.label }}</title>
        <path :d="map[center.id].shape" />
        <g
          v-for="([x, y], gate) in map[center.id].gates"
          :key="gate"
          :class="{ lit: active.has(Number(gate)) }"
        >
          <circle :cx="x" :cy="y" r="10" />
          <text :x="x" :y="y + 4" text-anchor="middle" font-size="12" font-weight="700">
            {{ gate }}
          </text>
        </g>
      </g>
    </svg>
    <figcaption class="flex flex-wrap justify-center gap-4 text-xs text-moon-300">
      <span><i />Definido</span><span><i />Abierto</span><span><i />Puerta activa</span
      ><span><i />Canal activo</span>
    </figcaption>
    <div class="center-picker" data-interactive>
      <button
        v-for="c in chart.centers"
        :key="c.id"
        :aria-pressed="selected === c.id"
        @click="toggle(c.id)"
      >
        {{ c.label }}
      </button>
    </div>
    <p class="text-sm leading-relaxed text-moon-300" aria-live="polite" data-interactive>
      <template v-if="focusCenter"
        ><strong
          >{{ focusCenter.label }} · {{ focusCenter.defined ? 'Definido' : 'Abierto' }}. </strong
        >{{ centerContent[focusCenter.id].body }}</template
      >
      <template v-else>Selecciona un centro para leer su significado.</template>
    </p>
  </figure>
</template>
