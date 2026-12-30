<script setup lang="ts">
import { typeLabels } from '~/data/chart-labels'
import { typeContent } from '~/data/interpretations'

// Keep the form mounted when switching between the two sky compositions.
definePageMeta({ path: '/:skyVariant(ondas)?', key: 'landing' })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

onMounted(async () => {
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (navigation?.type !== 'reload') return

  // Keep section links shareable, but start a refreshed landing at the top.
  if (route.hash === '#explora' || route.hash === '#birth') {
    await router.replace({ path: route.path, query: route.query, hash: '' })
  } else if (route.hash) {
    return
  }
  window.scrollTo({ top: 0, behavior: 'instant' })
})

useSeoMeta({
  title: formatPageTitle('Tu carta de Diseño Humano'),
  description:
    'Calcula tu carta de Diseño Humano con tus datos de nacimiento. Sin registro obligatorio y con una lectura clara para empezar.',
})

const types = Object.entries(typeContent)
</script>

<template>
  <main>
    <section class="sky">
      <div class="hero">
        <div class="intro">
          <h1>
            {{ t('home.title') }}
            <em>{{ t('home.subtitle') }}<GlassSurface title /></em>
          </h1>
          <p class="lead">{{ t('home.description') }}</p>
        </div>
        <BirthForm />
      </div>
      <a class="explore" href="#explora"
        ><UIcon name="i-lucide-arrow-down" />{{ t('home.explore') }}</a
      >
    </section>
    <section id="explora" class="guide">
      <h2>Los cinco tipos de energía</h2>
      <p class="lead">
        En Diseño Humano, el tipo describe cómo inicias una actividad o respondes a lo que te
        propone otra persona. Aquí puedes leer sobre cada uno.
      </p>
      <details v-for="[key, content] in types" :key="key" name="types">
        <summary>{{ typeLabels[key] ?? key }}<UIcon name="i-lucide-plus" /></summary>
        <p>{{ content.body }}</p>
      </details>
      <UButton to="#birth" variant="link" icon="i-lucide-arrow-up">Volver al formulario</UButton>
      <p class="mt-4 text-xs text-moon-300">
        Datos de localidades de
        <a href="https://www.geonames.org/" class="underline">GeoNames</a> (<a
          href="https://creativecommons.org/licenses/by/4.0/"
          class="underline"
          >CC BY 4.0</a
        >).
      </p>
    </section>
  </main>
</template>
