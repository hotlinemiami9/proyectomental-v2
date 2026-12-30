import { expect, test } from '@playwright/test'

test('renders the application shell', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu carta')
  await expect(page.getByLabel('Nombre')).toBeVisible()
})

test('exposes a healthy service endpoint', async ({ request }) => {
  const response = await request.get('/api/health')

  expect(response.ok()).toBeTruthy()
  expect(await response.json()).toMatchObject({
    status: 'ok',
    service: 'proyectomental-v2',
  })
})

test('calculates, saves and opens a chart', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()

  await page.locator('#birth-name').fill('Prueba E2E')
  await page.locator('#birth-date').fill('15051990')
  await page.locator('#birth-time').fill('1430')
  await page.getByLabel('Lugar de nacimiento').fill('Madrid')
  await expect(page.locator('#birth-date')).toHaveValue('15/05/1990')
  await expect(page.locator('#birth-time')).toHaveValue('14:30')
  await page
    .getByRole('option', { name: /Madrid/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'Calcular mi carta' }).click()

  await expect(page).toHaveURL(/\/carta\//)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Prueba E2E')
  await expect(page.getByRole('img', { name: /BodyGraph/ })).toBeVisible()
  await expect(page.getByText('Estrategia')).toBeVisible()
  await expect(page.getByRole('table', { name: 'Puertas activas' })).toBeVisible()
  await expect(page.locator('.node text')).toHaveCount(64)
  await page.getByRole('button', { name: 'Cabeza', exact: true }).click()
  await expect(page.locator('.graph [aria-live]')).toContainText('Cabeza')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'PNG' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toContain('prueba-e2e')

  const pdfPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'PDF' }).click()
  const pdf = await pdfPromise
  expect(pdf.suggestedFilename()).toContain('prueba-e2e')

  await page.getByRole('link', { name: 'Mis cartas' }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Mis cartas')
  await expect(page.getByText('Prueba E2E')).toBeVisible()
  await page.getByRole('button', { name: 'Opciones de Prueba E2E' }).click()
  await page.getByRole('menuitem', { name: 'Duplicar' }).click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await page.getByRole('button', { name: /Opciones de .*copia/ }).click()
  await page.getByRole('menuitem', { name: 'Renombrar' }).click()
  await page.getByLabel('Nombre de la carta').fill('Otra carta')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByRole('link', { name: 'Otra carta' })).toBeVisible()
  await page.getByRole('button', { name: 'Opciones de Otra carta' }).click()
  await page.getByRole('menuitem', { name: 'Eliminar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('article')).toHaveCount(2)
})

test('keeps form data and design selection on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.evaluate(() => localStorage.setItem('pm.design', 'galaxy'))
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  const variants = page.getByRole('group', { name: 'Versión del diseño' }).getByRole('button')
  await expect(variants).toHaveCount(4)
  await page.getByLabel('Nombre').fill('Ejemplo')
  for (const name of [
    'Horizonte',
    'Horizonte archivo',
    'Horizonte Vía Láctea',
    'Horizonte combinado',
  ]) {
    const choice = page.getByRole('button', { name, exact: true })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Horizonte combinado', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('uses Spectral across Horizonte forms with collapsible navigation', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.evaluate(() => {
    localStorage.setItem('pm.horizonTypography', 'vesper-libre')
    localStorage.setItem('pm.horizonBodyTypography', 'fraunces')
  })
  await page.reload()
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.getByRole('button', { name: 'Horizonte', exact: true }).click()
  await page.getByLabel('Nombre').fill('Ejemplo')
  const heading = page.getByRole('heading', { name: 'Datos de nacimiento' })
  const switcher = page.getByRole('group', { name: 'Versión del diseño' })
  await expect(heading).toHaveCSS('font-family', /Spectral/)
  await expect(page.getByLabel('Nombre')).toHaveCSS('font-family', /Geist/)
  await page.getByRole('button', { name: 'Horizonte archivo', exact: true }).click()
  await expect(heading).toHaveCSS('font-family', /Spectral/)
  await expect(page.getByLabel('Nombre')).toHaveCSS('font-family', /Geist/)
  const layoutBounds = () =>
    Promise.all(
      [
        '.brand',
        '.brand-mark',
        '.library-link',
        '.mast-actions button',
        '.intro h1',
        '#birth',
        '.star-plane',
      ].map((selector) => page.locator(selector).boundingBox()),
    )
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(() => document.fonts.ready)
    const expandedBounds = await layoutBounds()
    await page.getByRole('button', { name: 'Reducir navegación' }).click()
    await expect(switcher).toBeHidden()
    expect(await layoutBounds()).toEqual(expandedBounds)
    await expect(page.getByRole('link', { name: 'Mis cartas' })).toBeVisible()
    await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
    await page.getByRole('button', { name: 'Ampliar navegación' }).click()
    await expect(switcher).toBeVisible()
    expect(await layoutBounds()).toEqual(expandedBounds)
  }
  await page.reload()
  await expect(heading).toHaveCSS('font-family', /Spectral/)
  await expect(page.getByLabel('Nombre')).toHaveCSS('font-family', /Geist/)
  await expect(
    page.getByRole('button', { name: 'Horizonte archivo', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('keeps the same header height when switching forms', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const headerBounds = () =>
    Promise.all(
      ['.mast', '.brand', '.library-link', '.mast-actions button', '.switcher'].map((selector) =>
        page.locator(selector).boundingBox(),
      ),
    )
  for (const width of [320, 420, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }).click()
    const baseline = await headerBounds()
    await page.getByRole('button', { name: 'Horizonte', exact: true }).click()
    expect(await headerBounds()).toEqual(baseline)
    const switcher = (await page.locator('.switcher').boundingBox())!
    const title = (await page.locator('.intro h1').boundingBox())!
    expect(switcher.y + switcher.height).toBeLessThan(title.y)
  }
  await page.setViewportSize({ width: 320, height: 900 })
  await page.getByRole('link', { name: 'Mis cartas' }).click()
  const libraryTitle = page.getByRole('heading', { name: 'Mis cartas', exact: true })
  await expect(libraryTitle).toBeVisible()
  const switcher = (await page.locator('.switcher').boundingBox())!
  expect(switcher.y + switcher.height).toBeLessThan((await libraryTitle.boundingBox())!.y)
})

test('centres the landing content and allows it to grow on short screens', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.getByRole('button', { name: 'Horizonte', exact: true }).click()
  await page.evaluate(() => document.fonts.ready)

  const bounds = async () => ({
    sky: (await page.locator('.sky').boundingBox())!,
    header: (await page.locator('.mast').boundingBox())!,
    intro: (await page.locator('.intro').boundingBox())!,
    form: (await page.locator('#birth').boundingBox())!,
    explore: (await page.locator('.explore').boundingBox())!,
  })

  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [1024, 540],
  ]) {
    await page.setViewportSize({ width, height })
    const { sky, header, intro, form, explore } = await bounds()
    const formCentre = form.y + form.height / 2
    const availableCentre = (header.y + header.height + sky.y + sky.height - 84) / 2
    expect(Math.abs(formCentre - (intro.y + intro.height / 2))).toBeLessThan(1)
    expect(Math.abs(formCentre - availableCentre)).toBeLessThan(1)
    expect(form.y + form.height).toBeLessThan(explore.y)
  }

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Horizonte archivo', exact: true }).click()
  const archiveTitle = (await page.locator('.intro h1').boundingBox())!
  const formHeading = (await page
    .getByRole('heading', { name: 'Datos de nacimiento' })
    .boundingBox())!
  expect(Math.abs(archiveTitle.y - formHeading.y)).toBeLessThan(1)

  await page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }).click()
  for (const [width, height] of [
    [1440, 900],
    [1024, 540],
  ]) {
    await page.setViewportSize({ width, height })
    const { intro, form, explore } = await bounds()
    expect(intro.x + intro.width).toBeLessThan(form.x)
    expect(Math.abs(intro.y + intro.height / 2 - (form.y + form.height / 2))).toBeLessThan(1)
    expect(form.y + form.height).toBeLessThan(explore.y)
  }

  for (const [width, height] of [
    [390, 1050],
    [320, 540],
  ]) {
    await page.setViewportSize({ width, height })
    const { sky, header, intro, form, explore } = await bounds()
    expect(Math.abs(intro.x + intro.width / 2 - width / 2)).toBeLessThan(1)
    expect(Math.abs(form.x + form.width / 2 - width / 2)).toBeLessThan(1)
    expect(intro.y).toBeGreaterThan(header.y + header.height)
    expect(intro.y + intro.height).toBeLessThan(form.y)
    expect(form.y + form.height).toBeLessThan(explore.y)
    if (height === 540) {
      expect(sky.height).toBeGreaterThan(height)
      await page.getByRole('button', { name: 'Calcular mi carta' }).click()
      await expect(page.getByLabel('Nombre')).toBeFocused()
    }
  }
})

test('keeps the glass title proportional during scrolling and resizing', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pm.design', 'horizon-combined'))
  await page.goto('/')
  await page.locator('[data-hydrated=true]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const glass = page.locator('.intro em.glass-ready canvas')
  await expect(glass).toBeVisible()
  const reflection = () => glass.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  const original = await reflection()
  const geometry = () =>
    glass.evaluate((canvas) => {
      const box = canvas.getBoundingClientRect()
      return { top: box.top + scrollY, ratio: box.width / box.height }
    })
  const initial = await geometry()
  await page.evaluate(() => window.scrollTo(0, 200))
  expect(await geometry()).toEqual(initial)
  for (const width of [1440, 1024, 961, 960, 375, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect((await geometry()).ratio).toBeCloseTo(initial.ratio, 2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  // Check after deferred resize work, not just during the gesture.
  await page.waitForTimeout(800)
  expect((await reflection()) === original).toBe(true)
})

test('animates only the star highlights and respects reduced motion', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const plane = page.locator('.star-plane')
  const sky = plane.locator('img')
  await expect(sky).toHaveAttribute('src', '/horizonte.webp')
  await expect(plane).toHaveAttribute('data-mode', 'atmospheric')
  const light = plane.locator('canvas.starlight')
  await expect(light).toBeVisible()
  expect(
    await light.evaluate((el) => el.clientHeight / el.parentElement!.clientHeight),
  ).toBeLessThan(0.69)
  const frame = () => light.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  const first = await frame()
  await expect.poll(async () => (await frame()) !== first).toBe(true)
  await expect(page.locator('.intro em.glass-ready .glass-surface')).toBeVisible()
  await expect(page.locator('.forward.glass-ready canvas')).toBeVisible()
  await expect(page.locator('.forward')).toHaveCSS('border-width', '0px')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(light).toBeHidden()
  await page.getByRole('link', { name: 'Mis cartas' }).click()
  await page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }).click()
  await expect(sky).toHaveAttribute('src', '/horizonte.webp')
  await expect(light).toBeHidden()
})

test('adjusts the sky independently of the form and restores the current preset', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  const trigger = page.getByRole('button', { name: 'Cielo', exact: true })
  const plane = page.locator('.star-plane')
  const light = plane.locator('.starlight')
  const illuminated = () =>
    light.evaluate((el) => {
      const canvas = el as HTMLCanvasElement
      return canvas
        .getContext('2d')!
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.some((value) => value !== 0)
    })
  await page.getByLabel('Nombre').fill('Ejemplo')
  const form = await page.locator('#birth').boundingBox()
  await trigger.click()
  for (const mode of ['Atmosférico', 'Natural', 'Nocturno', 'Intenso', 'Sereno']) {
    const option = page.getByRole('button', { name: mode, exact: true })
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed', 'true')
  }
  expect(await page.locator('#birth').boundingBox()).toEqual(form)
  await expect.poll(illuminated).toBe(true)
  const slider = (name: string) => page.getByRole('slider', { name, exact: true })
  await slider('Velocidad').press('End')
  await expect(slider('Velocidad')).toHaveValue('200')
  await slider('Intensidad').press('Home')
  await expect.poll(illuminated).toBe(false)
  await slider('Intensidad').press('End')
  await expect.poll(illuminated).toBe(true)
  await slider('Estrellas animadas').press('Home')
  await expect.poll(illuminated).toBe(false)
  await slider('Brillo de la estrella').press('End')
  await expect(plane).toHaveAttribute('data-glow', '100')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Horizonte archivo' }).click()
  await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
  await page.reload()
  await expect(plane).toHaveAttribute('data-mode', 'original')
  await trigger.click()
  await expect(slider('Brillo de la estrella')).toHaveValue('100')
  await page.getByRole('button', { name: 'Restablecer' }).click()
  await expect.poll(illuminated).toBe(true)
  await expect(slider('Brillo de la estrella')).toHaveValue('55')
  await expect(slider('Velocidad')).toHaveValue('88')
  await expect(slider('Intensidad')).toHaveValue('45')
})

test('directs keyboard users to invalid fields and city selection', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  const submit = page.getByRole('button', { name: 'Calcular mi carta' })
  await expect(page.getByText('La hora es aproximada')).toHaveCount(0)
  await expect(page.getByText('Tu carta se guarda solo en este navegador.')).toHaveCount(0)
  await expect(page.getByText('Elige una localidad de los resultados.')).toHaveCount(0)
  await submit.click()
  await expect(page.getByLabel('Nombre')).toBeFocused()
  await expect(page.getByLabel('Nombre')).toHaveAccessibleDescription('Escribe tu nombre.')
  await page.getByLabel('Nombre').fill('Ejemplo')
  await page.getByLabel('Fecha', { exact: true }).fill('15/05/1990')
  await page.getByLabel('Hora (24h)', { exact: true }).fill('14:30')
  await submit.click()
  const city = page.getByRole('combobox', { name: 'Lugar de nacimiento' })
  await expect(city).toBeFocused()
  await expect(city).toHaveAccessibleDescription('Elige un lugar de la lista.')
  await city.fill('Teguise')
  await page
    .getByRole('option', { name: /Teguise/ })
    .first()
    .click()
  const changeCity = page.getByRole('button', { name: 'Cambiar lugar' })
  await expect(changeCity).toBeFocused()
  await changeCity.click()
  await expect(city).toBeFocused()
  await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
})

test('compares the three forms without losing birth data', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.getByRole('button', { name: 'Horizonte', exact: true }).click()
  await page.getByLabel('Nombre').fill('Ejemplo')
  await page.getByLabel('Fecha', { exact: true }).fill('15/05/1990')
  await page.getByLabel('Hora (24h)', { exact: true }).fill('14:30')
  const city = page.getByRole('combobox', { name: 'Lugar de nacimiento' })
  await city.fill('Teguise')
  await page
    .getByRole('option', { name: /Teguise/ })
    .first()
    .click()
  await page.evaluate(() => document.fonts.ready)
  const formBounds = await page.locator('#birth').boundingBox()
  await expect(page.getByLabel('Nombre')).toHaveCSS('border-radius', '10px')
  await page.getByRole('button', { name: 'Horizonte archivo', exact: true }).click()
  expect(await page.locator('#birth').boundingBox()).toEqual(formBounds)
  await expect(page.getByLabel('Versión del formulario')).toHaveCount(0)
  await expect(page.locator('#birth')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const name = page.getByLabel('Nombre')
  await expect(name).toHaveCSS('border-radius', '10px')
  await expect(name).toHaveCSS('border-top-width', '0px')
  await expect(name).toHaveCSS('border-bottom-width', '1px')
  await expect(name).toHaveCSS('background-color', /\/ 0\.38\)/)
  expect((await page.locator('#birth').boundingBox())?.width).toBe(formBounds?.width)
  await page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }).click()
  await expect(page.locator('#birth')).toHaveCSS('background-color', /\/ 0\.38\)/)
  await expect(page.locator('#birth')).toHaveCSS('border-radius', '18px')
  await expect(name).toHaveCSS('border-radius', '10px')
  await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
  await expect(page.getByLabel('Fecha', { exact: true })).toHaveValue('15/05/1990')
  await expect(page.getByLabel('Hora (24h)', { exact: true })).toHaveValue('14:30')
  await expect(page.getByRole('button', { name: 'Cambiar lugar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Calcular mi carta' })).toBeVisible()
})

test('previews a single meteor with automatic appearances turned off', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const canvas = page.locator('canvas.meteor')
  await expect(canvas).toHaveAttribute('width', '0')
  const trigger = page.getByRole('button', { name: 'Cielo', exact: true })
  const toggle = page.getByRole('switch', { name: 'Estrellas fugaces' })
  await trigger.click()
  await expect(toggle).toBeChecked()
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await page.getByRole('button', { name: 'Probar una' }).click()
  await expect(toggle).toBeHidden()
  await page.waitForFunction(() => {
    const el = document.querySelector<HTMLCanvasElement>('canvas.meteor')
    if (!el?.width) return false
    return el
      .getContext('2d')
      ?.getImageData(0, 0, el.width, el.height)
      .data.some((v, i) => i % 4 === 3 && v > 100)
  })
  await expect(canvas).toHaveAttribute('width', '0')
  await page.reload()
  await expect(canvas).toHaveAttribute('width', '0')
  await trigger.click()
  await expect(toggle).not.toBeChecked()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(toggle).toBeHidden()
  await expect(canvas).toBeHidden()
})

test('slows the entire persistent trail without changing the twinkle speed', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('canvas.meteor')
  await expect(canvas).toHaveAttribute('width', '0')
  const trigger = page.getByRole('button', { name: 'Cielo', exact: true })
  const rate = page.getByRole('slider', { name: 'Velocidad de prueba' })
  const twinkle = page.getByRole('slider', { name: 'Velocidad', exact: true })
  await trigger.click()
  const speed = await twinkle.inputValue()
  await expect(rate).toHaveValue('100')
  await rate.press('Home')
  await expect(rate).toHaveValue('5')
  await page.getByRole('button', { name: 'Probar una' }).click()
  await expect(canvas).not.toHaveAttribute('width', '0')
  // A normal preview finishes in under two seconds, including the fading trail.
  const start = await page.evaluate(() => performance.now())
  await page.waitForFunction((t) => performance.now() - t > 2150, start)
  await expect(canvas).not.toHaveAttribute('width', '0')
  await trigger.click()
  await expect(twinkle).toHaveValue(speed)
  await expect(rate).toHaveValue('5')
  await rate.press('End')
  await expect(canvas).toHaveAttribute('width', '0')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(rate).toBeHidden()
})

test('keeps the title, fields and action stable throughout place selection', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated=true]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const bounds = () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('.intro, #birth, .field, .forward'), (el) => {
        const r = el.getBoundingClientRect()
        return [r.x + scrollX, r.y + scrollY, r.width, r.height]
      }),
    )
  const place = page.getByRole('combobox', { name: 'Lugar de nacimiento' })
  const popup = page.getByRole('listbox')
  for (const [width, height] of [
    [1280, 720],
    [1440, 1000],
    [375, 800],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.scrollTo(0, 0))
    const initial = await bounds()
    await page.locator('.forward').click()
    await expect(page.locator('#error-city')).toBeVisible()
    await expect(page.locator('#birth-name')).toHaveCSS('outline-style', 'none')
    const message = (await page.locator('#error-name').boundingBox())!
    const label = (await page.locator('label[for="birth-date"]').boundingBox())!
    expect(label.y - message.y - message.height).toBeGreaterThanOrEqual(10)
    expect(await bounds()).toEqual(initial)
    await place.scrollIntoViewIfNeeded()
    await place.fill('Madrid')
    await expect(page.getByRole('option').first()).toBeVisible()
    expect(await bounds()).toEqual(initial)
    await expect(page.locator('.place-popup')).toHaveCSS('backdrop-filter', /blur/)
    const menu = (await page.locator('.place-popup').boundingBox())!
    expect(menu.y).toBeGreaterThanOrEqual(0)
    expect(menu.y + menu.height).toBeLessThanOrEqual(height)
    await place.press('Escape')
    await expect(popup).toBeHidden()
    await place.press('ArrowDown')
    await expect(place).toHaveAttribute('aria-activedescendant', 'place-0')
    await place.press('Enter')
    await expect(page.getByRole('button', { name: 'Cambiar lugar' })).toBeFocused()
    expect(await bounds()).toEqual(initial)
    await page.getByRole('button', { name: 'Cambiar lugar' }).click()
    expect(await bounds()).toEqual(initial)
  }
})

test('keeps the combined form rows equally spaced with validation messages', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const gaps = () =>
    page.locator('#birth').evaluate((form) => {
      const bounds = (selector: string) => form.querySelector(selector)!.getBoundingClientRect()
      const gap = (above: string, below: string) => bounds(below).top - bounds(above).bottom
      const stacked = bounds('#birth-time').top > bounds('#birth-date').bottom
      return [
        gap('#birth-heading', '[for=birth-name]'),
        gap('#birth-name', '[for=birth-date]'),
        ...(stacked ? [gap('#birth-date', '[for=birth-time]')] : []),
        gap('#birth-time', '[for=birth-city]'),
        gap('#birth-city', '.forward'),
        gap('[for=birth-name]', '#birth-name'),
      ]
    })
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.locator('[data-hydrated=true]').waitFor()
    await page.getByRole('button', { name: 'Horizonte combinado', exact: true }).click()
    await page.evaluate(() => document.fonts.ready)
    const expected = width === 320 ? [33, 33, 33, 33, 33, 3] : [33, 33, 33, 33, 3]
    expect(await gaps()).toEqual(expected)
    await page.getByRole('button', { name: 'Calcular mi carta' }).click()
    await expect(page.locator('#error-city')).toBeVisible()
    expect(await gaps()).toEqual(expected)
  }
})

test('formats and validates birth details while typing and editing', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated=true]').waitFor()
  await expect(page.getByLabel('Nombre')).toHaveAttribute('placeholder', 'Nombre y apellidos')
  const date = page.locator('#birth-date')
  const time = page.locator('#birth-time')
  await date.pressSequentially('a29021999')
  await expect(date).toHaveValue('29/02/1999')
  await expect(date).toHaveAttribute('aria-invalid', 'true')
  await date.fill('2000-02-29')
  await expect(date).toHaveValue('29/02/2000')
  await expect(date).toHaveAttribute('aria-invalid', 'false')
  await date.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 2))
  await date.press('Backspace')
  await date.press('8')
  await expect(date).toHaveValue('28/02/2000')
  await time.pressSequentially('24')
  await expect(time).toHaveAttribute('aria-invalid', 'true')
  await time.fill('235')
  await expect(time).toHaveValue('23:5')
  await time.blur()
  await expect(time).toHaveAttribute('aria-invalid', 'true')
  await time.fill('23:59')
  await expect(time).toHaveAttribute('aria-invalid', 'false')
})

test('custom pickers support keyboard, leap years and cancel on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('/')
  await page.locator('[data-hydrated=true]').waitFor()
  const date = page.locator('#birth-date')
  const time = page.locator('#birth-time')
  const list = (name: string) => page.getByRole('listbox', { name, exact: true })
  const accept = page.getByRole('button', { name: 'Aceptar', exact: true })
  await page.getByRole('button', { name: 'Elegir fecha' }).click()
  await list('Año').pressSequentially('2000')
  await list('Mes').getByRole('option', { name: 'febrero' }).click()
  await list('Día').press('End')
  await accept.click()
  await expect(date).toHaveValue('29/02/2000')
  await page.getByRole('button', { name: 'Elegir fecha' }).click()
  await list('Año').press('ArrowDown')
  await expect(list('Día').getByRole('option')).toHaveCount(28)
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('dialog', { name: 'Elegir fecha' })).toBeHidden()
  await expect(date).toHaveValue('29/02/2000')
  await page.getByRole('button', { name: 'Elegir hora' }).click()
  await list('Horas').press('End')
  await list('Minutos').press('End')
  await accept.click()
  await expect(time).toHaveValue('23:59')
})

test('keeps picker columns independent and shares the place popup glass', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated=true]').waitFor()
  const trigger = page.getByRole('button', { name: 'Elegir hora' })
  await expect(trigger.locator('.iconify')).toHaveCSS('width', '16px')
  await trigger.click()
  const picker = page.locator('.birth-picker')
  const glass = await picker.evaluate((el) => getComputedStyle(el).backgroundColor)
  await expect(picker).toHaveCSS('backdrop-filter', 'blur(9px)')
  const minutes = page.getByRole('listbox', { name: 'Minutos' })
  await minutes.evaluate((el) => (el.scrollTop = 360))
  await expect(minutes).toHaveJSProperty('scrollTop', 360)
  await page.getByRole('listbox', { name: 'Horas' }).getByRole('option', { name: '03' }).click()
  await expect(minutes).toHaveJSProperty('scrollTop', 360)
  await page.keyboard.press('Escape')
  await page.getByRole('combobox', { name: 'Lugar de nacimiento' }).fill('Madrid')
  await expect(page.locator('.place-popup')).toHaveCSS('background-color', glass)
})

test('reserves space outside the options for dropdown scrollbars', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated=true]').waitFor()
  for (const field of ['fecha', 'hora', 'lugar']) {
    if (field === 'lugar')
      await page.getByRole('combobox', { name: 'Lugar de nacimiento' }).fill('San')
    else await page.getByRole('button', { name: 'Elegir ' + field }).click()
    await expect(page.getByRole('option').first()).toBeVisible()
    const gaps = await page
      .locator('.picker-columns [role=listbox],.place-scroll')
      .evaluateAll((lists) =>
        lists.map((list) => {
          const option = list.querySelector('[role=option]')!
          return list.getBoundingClientRect().right - option.getBoundingClientRect().right
        }),
      )
    expect(gaps).toHaveLength(field === 'fecha' ? 3 : field === 'hora' ? 2 : 1)
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(12)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('option').first()).toBeHidden()
  }
})

test('draws distinct glass profiles and keeps the material neutral over a grey panorama', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/horizonte.webp', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="941"><rect width="100%" height="100%" fill="#444"/></svg>',
    }),
  )
  await page.goto('/')
  const title = page.locator('.intro em.glass-ready canvas')
  await expect(title).toBeVisible()
  const button = page.locator('.forward.glass-ready canvas')
  await expect(button).toBeVisible()
  const corners = () =>
    button.evaluate((el) => {
      const canvas = el as HTMLCanvasElement
      const ratio = canvas.width / canvas.clientWidth
      const ctx = canvas.getContext('2d')!
      // The diagonal of the actual rendered corner crosses the three radii
      // at different points. This catches stale pixels after a variant switch.
      return [3, 5, 9].map((distance) => {
        const p = Math.round(ratio * distance)
        return ctx.getImageData(p, p, 1, 1).data[3]! > 127
      })
    })
  const signature = () =>
    title.evaluate((el) => {
      const canvas = el as HTMLCanvasElement
      const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
      let min = 255,
        max = 0,
        total = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] !== 255) continue
        const value = pixels[i]!
        if (pixels[i + 1] !== value || pixels[i + 2] !== value) throw new Error('Tinted reflection')
        min = Math.min(min, value)
        max = Math.max(max, value)
        total += value
      }
      return max - min > 80 ? total : 0
    })
  const seen = new Set<number>()
  for (const [name, expected] of [
    ['Horizonte', [false, true, true]],
    ['Horizonte archivo', [true, true, true]],
    ['Horizonte Vía Láctea', [false, false, true]],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect.poll(corners).toEqual(expected)
    await expect
      .poll(async () => {
        const value = await signature()
        return value > 0 && !seen.has(value)
      })
      .toBe(true)
    seen.add(await signature())
  }
  await page.getByRole('button', { name: 'Horizonte combinado', exact: true }).click()
  await expect.poll(corners).toEqual([false, true, true])
  await expect.poll(signature).toBe([...seen][2])
  await expect(page.getByLabel('Nombre')).toHaveCSS('border-top-width', '0px')
  await expect(page.getByLabel('Nombre')).toHaveCSS('border-bottom-width', '1px')
  await page.getByRole('button', { name: 'Horizonte', exact: true }).click()
  await expect.poll(corners).toEqual([false, true, true])
  await expect.poll(signature).toBe([...seen][0])
  await page.getByRole('button', { name: 'Calcular mi carta' }).click()
  await expect(page.getByLabel('Nombre')).toBeFocused()
})

test('keeps the title and submit action usable without a graphics worker', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'Worker', { value: undefined }))
  await page.goto('/')
  await page.locator('[data-hydrated=true]').waitFor()
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toContainText('Diseño Humano')
  await expect(heading.locator('em')).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)')
  await expect(page.locator('.glass-ready')).toHaveCount(0)
  await page.getByRole('button', { name: 'Calcular mi carta' }).click()
  await expect(page.getByLabel('Nombre')).toBeFocused()
})
