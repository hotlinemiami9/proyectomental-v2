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
  await page.getByLabel('Ciudad de nacimiento').fill('Madrid')
  await expect(page.locator('#birth-date')).toHaveValue('15/05/1990')
  await expect(page.locator('#birth-time')).toHaveValue('14:30')
  await page
    .getByRole('button', { name: /Madrid/ })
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
    'Horizonte anterior',
    'Horizonte Vía Láctea',
  ]) {
    const choice = page.getByRole('button', { name, exact: true })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('compares Horizonte forms and heading fonts with collapsible navigation', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.evaluate(() => {
    localStorage.setItem('pm.horizonTypography', 'cormorant')
    localStorage.setItem('pm.horizonBodyTypography', 'fraunces')
  })
  await page.reload()
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.getByRole('button', { name: 'Horizonte', exact: true }).click()
  await page.getByLabel('Nombre').fill('Ejemplo')
  const heading = page.getByRole('heading', { name: 'Datos de nacimiento' })
  const font = page.getByLabel('Títulos', { exact: true })
  await expect(heading).toHaveCSS('font-family', /Spectral/)
  await expect(page.getByLabel('Nombre')).toHaveCSS('font-family', /Geist/)
  await expect(page.getByLabel('Texto', { exact: true })).toHaveCount(0)
  await expect(font.locator('option[value="alegreya"]')).toHaveCount(0)
  await expect(font.locator('option[value="gentium-book-plus"]')).toHaveCount(0)
  await expect(font.locator('option[value="tinos"]')).toHaveCount(0)
  await expect(font.locator('option[value="libre-caslon-display"]')).toHaveCount(0)
  await expect(font.locator('option[value="vesper-libre"]')).toHaveText(
    'Vesper Libre · Lucero vespertino',
  )
  await expect(font.locator('option[value="spectral"]')).toHaveText('Spectral · Espectral')
  await expect(font.locator('option[value="vollkorn"]')).toHaveText('Vollkorn · Grano integral')
  await font.selectOption('vollkorn')
  await expect(heading).toHaveCSS('font-family', /Vollkorn/)
  await expect(page.getByLabel('Nombre')).toHaveCSS('font-family', /Geist/)
  await expect(page.getByLabel('Nombre')).toHaveCSS('border-radius', '10px')
  await expect(page.locator('#birth')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.getByRole('button', { name: 'Horizonte archivo', exact: true }).click()
  await expect(heading).toHaveCSS('font-family', /Vollkorn/)
  await expect(page.getByLabel('Nombre')).toHaveCSS('font-family', /Geist/)
  await expect(page.locator('#birth')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await font.selectOption('fraunces')
  await expect(heading).toHaveCSS('font-family', /Fraunces/)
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
    await expect(font).toBeHidden()
    expect(await layoutBounds()).toEqual(expandedBounds)
    await expect(page.getByRole('link', { name: 'Mis cartas' })).toBeVisible()
    await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
    await page.getByRole('button', { name: 'Ampliar navegación' }).click()
    await expect(font).toHaveValue('fraunces')
    expect(await layoutBounds()).toEqual(expandedBounds)
  }
  await page.reload()
  await expect(font).toHaveValue('fraunces')
  await expect(page.getByLabel('Nombre')).toHaveCSS('font-family', /Geist/)
  await expect(
    page.getByRole('button', { name: 'Horizonte archivo', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('keeps the same header height when Horizonte shows font controls', async ({ page }) => {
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
    await expect(page.getByLabel('Títulos', { exact: true })).toBeVisible()
    expect(await headerBounds()).toEqual(baseline)
    const picker = (await page.locator('.typography-picker').boundingBox())!
    const title = (await page.locator('.intro h1').boundingBox())!
    expect(picker.y + picker.height).toBeLessThan(title.y)
  }
  await page.setViewportSize({ width: 320, height: 900 })
  await page.getByRole('link', { name: 'Mis cartas' }).click()
  const libraryTitle = page.getByRole('heading', { name: 'Mis cartas', exact: true })
  await expect(libraryTitle).toBeVisible()
  const picker = (await page.locator('.typography-picker').boundingBox())!
  expect(picker.y + picker.height).toBeLessThan((await libraryTitle.boundingBox())!.y)
})

test('animates only the star highlights and respects reduced motion', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const plane = page.locator('.star-plane')
  const sky = plane.locator('img')
  await expect(sky).toHaveAttribute('src', '/horizonte.webp')
  const light = plane.locator('i').first()
  await expect(light).toHaveCSS('animation-name', 'scintillate')
  await expect(plane.locator('i').nth(1)).not.toHaveCSS(
    'animation-duration',
    await light.evaluate((el) => getComputedStyle(el).animationDuration),
  )
  const lowestStarY = await plane
    .locator('i')
    .evaluateAll((lights) =>
      Math.max(...lights.map((light) => parseFloat((light as HTMLElement).style.top))),
    )
  expect(lowestStarY).toBeLessThan(68)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(light).toHaveCSS('animation-name', 'none')
  await page.getByRole('link', { name: 'Mis cartas' }).click()
  await page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }).click()
  await expect(sky).toHaveAttribute('src', '/horizonte.webp')
  await expect(light).toHaveCSS('animation-name', 'none')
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
  await expect(page.getByLabel('Nombre')).toHaveAccessibleDescription(
    'Escribe el nombre que aparecerá en la carta.',
  )
  await page.getByLabel('Nombre').fill('Ejemplo')
  await page.getByLabel('Fecha').fill('15/05/1990')
  await page.getByLabel('Hora (24h)', { exact: true }).fill('14:30')
  await submit.click()
  const city = page.getByRole('searchbox', { name: 'Ciudad de nacimiento' })
  await expect(city).toBeFocused()
  await expect(city).toHaveAccessibleDescription('Selecciona una ciudad de la lista.')
  await city.fill('Teguise')
  await page
    .getByRole('button', { name: /Teguise/ })
    .first()
    .click()
  const changeCity = page.getByRole('button', { name: 'Cambiar lugar' })
  await expect(changeCity).toBeFocused()
  await changeCity.click()
  await expect(city).toBeFocused()
  await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
})

test('compares the four forms without losing birth data', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-hydrated="true"]').waitFor()
  await page.getByRole('button', { name: 'Horizonte', exact: true }).click()
  await page.getByLabel('Nombre').fill('Ejemplo')
  await page.getByLabel('Fecha').fill('15/05/1990')
  await page.getByLabel('Hora (24h)', { exact: true }).fill('14:30')
  const city = page.getByRole('searchbox', { name: 'Ciudad de nacimiento' })
  await city.fill('Teguise')
  await page
    .getByRole('button', { name: /Teguise/ })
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
  await expect(name).toHaveCSS('border-radius', '0px')
  await expect(name).toHaveCSS('border-top-width', '0px')
  await expect(name).toHaveCSS('border-bottom-width', '1px')
  const middleBackground = await name.evaluate((input) => getComputedStyle(input).backgroundColor)
  await page.getByRole('button', { name: 'Horizonte anterior', exact: true }).click()
  await expect(name).toHaveCSS('border-radius', '0px')
  await expect(name).not.toHaveCSS('background-color', middleBackground)
  expect(await page.locator('#birth').boundingBox()).toEqual(formBounds)
  await page.getByRole('button', { name: 'Horizonte Vía Láctea', exact: true }).click()
  await expect(page.locator('#birth')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(name).toHaveCSS('border-radius', '10px')
  await expect(page.getByLabel('Nombre')).toHaveValue('Ejemplo')
  await expect(page.getByLabel('Fecha')).toHaveValue('15/05/1990')
  await expect(page.getByLabel('Hora (24h)', { exact: true })).toHaveValue('14:30')
  await expect(page.getByRole('button', { name: 'Cambiar lugar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Calcular mi carta' })).toBeVisible()
})
