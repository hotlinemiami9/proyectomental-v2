<script setup lang="ts">
import { typeLabels } from '~/data/chart-labels'
import { typeContent } from '~/data/interpretations'

const { t } = useI18n()
const design = useState<string>('design')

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
            {{ t('home.title') }} <em>{{ t('home.subtitle') }}</em>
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
      <a
        v-if="design === 'orion'"
        href="/orion-creditos.txt"
        class="block text-xs text-moon-500 underline-offset-4 hover:underline"
        >Datos estelares de HYG · Créditos y licencia</a
      >
    </section>
  </main>
</template>
