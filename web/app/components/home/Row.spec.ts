import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import HomeRow from './Row.vue'

const mountRow = (props: Record<string, unknown> = {}) =>
  mountSuspended(HomeRow, {
    props: { title: 'Ajoutées au catalogue', ...props },
    slots: { default: '<li class="item">Une œuvre</li>' },
  })

/** Gives the list a width and a content wider than it, then tells the row to measure again. */
async function makeScrollable(wrapper: Awaited<ReturnType<typeof mountRow>>) {
  const list = wrapper.get('ul').element
  Object.defineProperty(list, 'clientWidth', { value: 300, configurable: true })
  Object.defineProperty(list, 'scrollWidth', { value: 900, configurable: true })
  window.dispatchEvent(new Event('resize'))
  await nextTick()
  return list
}

describe('HomeRow', () => {
  it('nomme la section par son titre et y range les éléments', async () => {
    const wrapper = await mountRow()

    const heading = wrapper.get('h2')
    expect(heading.text()).toBe('Ajoutées au catalogue')
    expect(wrapper.get('section').attributes('aria-labelledby')).toBe(heading.attributes('id'))
    expect(wrapper.findAll('ul > .item')).toHaveLength(1)
  })

  it('grise ses flèches, sans lien, quand tout tient dans la rangée', async () => {
    const wrapper = await mountRow()

    expect(wrapper.find('a').exists()).toBe(false)
    const buttons = wrapper.findAll('button')
    expect(buttons).toHaveLength(2)
    expect(buttons.map((button) => button.attributes('aria-disabled'))).toEqual(['true', 'true'])
  })

  it('grise la flèche du côté où il n’y a plus rien à voir', async () => {
    const wrapper = await mountRow()
    const list = await makeScrollable(wrapper)
    const greyed = () =>
      wrapper.findAll('button').map((button) => button.attributes('aria-disabled') === 'true')
    const scrollTo = async (left: number) => {
      Object.defineProperty(list, 'scrollLeft', { value: left, configurable: true })
      await wrapper.get('ul').trigger('scroll')
    }

    expect(greyed()).toEqual([true, false])
    await scrollTo(300)
    expect(greyed()).toEqual([false, false])
    // La position atteinte peut s'arrêter à une fraction de pixel du bout.
    await scrollTo(599.5)
    expect(greyed()).toEqual([false, true])
  })

  it('montre le lien de la section avec son nom complet', async () => {
    const wrapper = await mountRow({
      link: { to: '/search', label: 'Tout voir', name: 'Tout voir : Ajoutées au catalogue' },
    })

    const link = wrapper.get('a')
    expect(link.attributes('href')).toBe('/search')
    expect(link.text()).toBe('Tout voir')
    expect(link.attributes('aria-label')).toBe('Tout voir : Ajoutées au catalogue')
  })

  it('montre des flèches qui font défiler quand la rangée déborde', async () => {
    const wrapper = await mountRow()
    const list = await makeScrollable(wrapper)
    const moves: number[] = []
    list.scrollBy = ((options: ScrollToOptions) => moves.push(options.left ?? 0)) as never

    const [previous, next] = wrapper.findAll('button')
    expect(previous!.attributes('aria-label')).toBe('Précédent : Ajoutées au catalogue')
    expect(next!.attributes('aria-label')).toBe('Suivant : Ajoutées au catalogue')
    await next!.trigger('click')
    await previous!.trigger('click')

    expect(moves).toEqual([240, -240])
  })
})
