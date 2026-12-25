<script setup lang="ts">
import type { ChartData } from '~/types/chart'
import { centerLabels, getChannelName } from '~/data/chart-labels'
import {
  centerContent,
  getAuthorityContent,
  getProfileContent,
  getTypeContent,
} from '~/data/interpretations'
import { exportElementAsPdf, exportElementAsPng } from '~/utils/export-chart'

const props = defineProps<{ chart: ChartData }>()

const reportRef = ref<HTMLElement | null>(null)
const graphRef = ref<HTMLElement | null>(null)
const exporting = ref<'png' | 'pdf' | null>(null)

const typeContent = computed(() => getTypeContent(props.chart.summary.type))
const authorityContent = computed(() => getAuthorityContent(props.chart.summary.authority))
const profileContent = computed(() => getProfileContent(props.chart.summary.profile))
const definedChannels = computed(() => props.chart.channels.filter((channel) => channel.defined))

function formatDate(value: string) {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

async function downloadPng() {
  if (!graphRef.value) return
  exporting.value = 'png'
  try {
    await exportElementAsPng(graphRef.value, props.chart.input.name)
  } finally {
    exporting.value = null
  }
}

async function downloadPdf() {
  if (!reportRef.value) return
  exporting.value = 'pdf'
  try {
    await exportElementAsPdf(reportRef.value, props.chart.input.name)
  } finally {
    exporting.value = null
  }
}
</script>

<template>
  <div>
    <div class="result-heading flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-sm text-moon-300">Carta de Diseño Humano</p>
        <h1 class="mt-2 font-serif text-4xl sm:text-5xl">{{ chart.input.name }}</h1>
        <p class="mt-2 text-sm text-moon-300">
          {{ formatDate(chart.input.date) }} · {{ chart.input.time }} h · {{ chart.input.city }},
          {{ chart.input.country }}
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <UButton
          variant="outline"
          color="neutral"
          icon="i-lucide-image"
          :loading="exporting === 'png'"
          @click="downloadPng"
        >
          PNG
        </UButton>
        <UButton
          variant="outline"
          color="neutral"
          icon="i-lucide-file-text"
          :loading="exporting === 'pdf'"
          @click="downloadPdf"
        >
          PDF
        </UButton>
      </div>
    </div>

    <div
      v-if="chart.stability"
      class="mt-6 rounded-2xl border border-gold-300/30 bg-gold-300/5 p-4 text-sm leading-relaxed text-moon-300"
    >
      <strong class="text-gold-300">Hora aproximada.</strong>
      La carta se ha calculado con la hora indicada. En un margen de ±30 minutos
      <span v-if="chart.stability.unstableFields.length">
        pueden variar: {{ chart.stability.unstableFields.join(', ') }}.
      </span>
      <span v-else>los campos principales se mantienen estables.</span>
    </div>

    <div ref="reportRef" class="report mt-8 space-y-12 p-3 sm:p-8">
      <section class="overview">
        <div ref="graphRef" class="map-panel">
          <BodyGraph :chart="chart" />
        </div>
        <div class="summary">
          <h2 class="sr-only">Resumen de la carta</h2>
          <dl>
            <div>
              <dt>Tipo</dt>
              <dd>{{ chart.summary.typeLabel }}</dd>
              <dd class="reading">
                <strong>{{ typeContent.title }}.</strong> {{ typeContent.body }}
              </dd>
            </div>
            <div>
              <dt>Estrategia</dt>
              <dd>{{ chart.summary.strategyLabel }}</dd>
            </div>
            <div>
              <dt>Autoridad</dt>
              <dd>{{ chart.summary.authorityLabel.replace(/^Autoridad (?:del )?/, '') }}</dd>
              <dd class="reading">
                <strong>{{ authorityContent.title }}.</strong> {{ authorityContent.body }}
              </dd>
            </div>
            <div>
              <dt>Perfil</dt>
              <dd>{{ chart.summary.profile }}</dd>
              <dd class="reading">
                <strong>{{ profileContent.title }}.</strong> {{ profileContent.body }}
              </dd>
            </div>
            <div>
              <dt>Definición</dt>
              <dd>
                {{
                  chart.summary.definitionLabel.replace(/^Definición (.)/, (_, initial) =>
                    initial.toUpperCase(),
                  )
                }}
              </dd>
            </div>
          </dl>
        </div>
      </section>
      <section>
        <h2>Los nueve centros</h2>
        <div class="center-list">
          <article v-for="center in chart.centers" :key="center.id">
            <h3>
              {{ center.label }}
              <span :class="{ 'text-aurora-300': center.defined }">{{
                center.defined ? 'Definido' : 'Abierto'
              }}</span>
            </h3>
            <p>{{ centerContent[center.id].body }}</p>
          </article>
        </div>
      </section>
      <section>
        <h2>Canales activos</h2>
        <dl v-if="definedChannels.length" class="channel-list">
          <div v-for="channel in definedChannels" :key="channel.key">
            <dt>{{ channel.key }}</dt>
            <dd>{{ getChannelName(channel.key, channel.name) }}</dd>
            <dd>{{ centerLabels[channel.centers[0]] }} y {{ centerLabels[channel.centers[1]] }}</dd>
          </div>
        </dl>
        <p v-else>No hay canales completos activos en esta carta.</p>
      </section>
      <section>
        <h2 id="gates-title">Puertas activas</h2>
        <table class="gates" aria-labelledby="gates-title">
          <thead>
            <tr>
              <th scope="col">Puerta <span class="sr-only">y centro</span></th>
              <th scope="col">Personalidad</th>
              <th scope="col">Diseño</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="gate in chart.gates" :key="gate.gate">
              <th scope="row">
                <span>{{ gate.gate }}</span> {{ centerLabels[gate.center] }}
              </th>
              <td>{{ gate.personality.join(', ') || '—' }}</td>
              <td>{{ gate.design.join(', ') || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <footer class="border-t border-white/10 pt-4 text-xs leading-relaxed text-moon-500">
        Esta lectura es una invitación a la autoobservación, no una descripción definitiva ni una
        recomendación médica, psicológica o financiera.
      </footer>
    </div>

    <div class="mt-6 flex flex-wrap gap-3">
      <UButton to="/cartas" variant="outline" color="neutral" icon="i-lucide-library">
        Mis cartas
      </UButton>
      <UButton to="/" variant="ghost" color="neutral" icon="i-lucide-plus"> Calcular otra </UButton>
    </div>
  </div>
</template>
