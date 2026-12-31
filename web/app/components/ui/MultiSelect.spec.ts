import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it, vi } from 'vitest'
import MultiSelect from './MultiSelect.vue'

const OPTIONS = [
  { value: 'series', label: 'Série' },
  { value: 'oneshot', label: 'One-shot' },
  { value: 'anthology', label: 'Anthologie' },
]

const mountSelect = (modelValue: string[] = []) =>
  mountSuspended(MultiSelect, {
    props: {
      modelValue,
      options: OPTIONS,
      label: 'Type',
      emptyLabel: 'Tous',
      clearLabel: 'Tout effacer',
      triggerTestId: 'type',
    },
  })

describe('UiMultiSelect', () => {
  it('affiche « Tous » quand rien n’est coché', async () => {
    const wrapper = await mountSelect()

    expect(wrapper.get('[data-testid="type"]').text()).toContain('Tous')
    expect(wrapper.find('[data-testid="multi-select-count"]').exists()).toBe(false)
  })

  it('affiche la première valeur et le nombre des suivantes', async () => {
    const wrapper = await mountSelect(['oneshot', 'series', 'anthology'])

    expect(wrapper.get('[data-testid="type"]').text()).toContain('One-shot')
    expect(wrapper.get('[data-testid="multi-select-count"]').text()).toBe('+2')
  })

  it('ouvre le panneau au-dessus du bouton quand le bas de la fenêtre est trop court', async () => {
    const wrapper = await mountSelect()
    const bottom = window.innerHeight - 10
    vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({
      top: bottom - 40,
      bottom,
    } as DOMRect)

    await wrapper.get('[data-testid="type"]').trigger('click')

    expect(wrapper.get('fieldset').classes()).toContain('multi-select__panel--above')
  })

  it('ouvre et ferme le panneau au clic sur le bouton', async () => {
    const wrapper = await mountSelect()
    const trigger = wrapper.get('[data-testid="type"]')

    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('false')
  })

  it('coche et décoche des valeurs', async () => {
    const wrapper = await mountSelect(['series'])

    await wrapper.get('[data-testid="type-oneshot"]').setValue(true)
    await wrapper.get('[data-testid="type-series"]').setValue(false)

    expect(wrapper.emitted('update:modelValue')).toEqual([[['series', 'oneshot']], [['oneshot']]])
  })

  it('écrit le nombre d’œuvres à côté d’une valeur qui en porte un', async () => {
    const wrapper = await mountSuspended(MultiSelect, {
      props: {
        modelValue: [],
        options: [{ value: 'bd', label: 'BD', count: 31 }],
        label: 'Format',
        emptyLabel: null,
      },
    })

    expect(wrapper.get('.multi-select__option-count').text()).toBe('31')
  })

  it('cherche une valeur sans tenir compte des accents ni de la casse', async () => {
    const wrapper = await mountSuspended(MultiSelect, {
      props: {
        modelValue: [],
        options: OPTIONS,
        label: 'Type',
        emptyLabel: null,
        searchLabel: 'Chercher un type',
      },
    })

    await wrapper.get('input[type="search"]').setValue('SERIE')

    expect(wrapper.findAll('.multi-select__option').map((option) => option.text())).toEqual([
      'Série',
    ])
  })

  it('dit ce que l’appelant donne quand la recherche ne trouve rien', async () => {
    const wrapper = await mountSuspended(MultiSelect, {
      props: {
        modelValue: [],
        options: OPTIONS,
        label: 'Type',
        emptyLabel: null,
        searchLabel: 'Chercher un type',
      },
      slots: { empty: 'Aucun type' },
    })
    expect(wrapper.find('[role="status"]').exists()).toBe(false)

    await wrapper.get('input[type="search"]').setValue('zzz')

    expect(wrapper.get('[role="status"]').text()).toBe('Aucun type')
  })

  it('ne filtre plus quand le champ de recherche disparaît', async () => {
    const wrapper = await mountSuspended(MultiSelect, {
      props: {
        modelValue: [],
        options: OPTIONS,
        label: 'Type',
        emptyLabel: null,
        searchLabel: 'Chercher un type',
      },
    })
    await wrapper.get('input[type="search"]').setValue('serie')

    await wrapper.setProps({ searchLabel: undefined })

    expect(wrapper.findAll('.multi-select__option')).toHaveLength(3)
  })

  it('ne laisse pas cocher une valeur désactivée', async () => {
    const wrapper = await mountSuspended(MultiSelect, {
      props: {
        modelValue: [],
        options: [
          { value: 'series', label: 'Série' },
          { value: 'oneshot', label: 'One-shot', disabled: true },
        ],
        label: 'Type',
        emptyLabel: null,
        triggerTestId: 'type',
      },
    })

    expect(wrapper.get('[data-testid="type-oneshot"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="type-series"]').attributes('disabled')).toBeUndefined()
  })

  it('sans texte pour « rien », le bouton garde son nom et compte les choix', async () => {
    const empty = await mountSuspended(MultiSelect, {
      props: {
        modelValue: [],
        options: OPTIONS,
        label: 'Type',
        emptyLabel: null,
        triggerTestId: 'type',
      },
    })
    const chosen = await mountSuspended(MultiSelect, {
      props: {
        modelValue: ['series', 'oneshot'],
        options: OPTIONS,
        label: 'Type',
        emptyLabel: null,
        triggerTestId: 'type',
      },
    })

    expect(empty.get('[data-testid="type"]').text()).toBe('Type')
    expect(chosen.get('[data-testid="type"]').text()).toBe('Type2')
    expect(empty.find('.multi-select__clear').exists()).toBe(false)
  })

  it('efface tout, sauf quand il n’y a rien à effacer', async () => {
    const empty = await mountSelect()
    expect(empty.get('.multi-select__clear').attributes('disabled')).toBeDefined()

    const wrapper = await mountSelect(['series'])
    await wrapper.get('.multi-select__clear').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[]])
  })
})
