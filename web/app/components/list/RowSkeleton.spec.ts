import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import ListRowSkeleton from './RowSkeleton.vue'

describe('ListRowSkeleton', () => {
  it('reprend les emplacements d’une ligne : couverture, titre, statut, deux compteurs, note, bouton', async () => {
    const wrapper = await mountSuspended(ListRowSkeleton)

    expect(wrapper.findAll('.skeleton--cover')).toHaveLength(1)
    // Status button and edit button.
    expect(wrapper.findAll('.skeleton--button')).toHaveLength(2)
    expect(wrapper.findAll('.row-skeleton__counter')).toHaveLength(2)
  })

  it('n’a pas de bouton « Modifier » en lecture seule', async () => {
    const wrapper = await mountSuspended(ListRowSkeleton, { props: { isReadOnly: true } })

    expect(wrapper.findAll('.skeleton--button')).toHaveLength(1)
  })

  it('ne contient ni texte, ni lien, ni bouton', async () => {
    const wrapper = await mountSuspended(ListRowSkeleton)

    expect(wrapper.text()).toBe('')
    expect(wrapper.find('a, button').exists()).toBe(false)
  })
})
