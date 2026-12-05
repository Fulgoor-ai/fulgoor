// Itens de navegação do shell (docs/PRODUCT-DECISIONS.md, "Menu").
export interface NavItem {
  label: string
  to: string
  icon: `lucide:${string}`
}

/** Menu lateral (abaixo de 1024 px). */
export const menuItems: NavItem[] = [
  { label: 'Nova conversa', to: '/', icon: 'lucide:message-circle-plus' },
  { label: 'Minhas conversas', to: '/conversas', icon: 'lucide:messages-square' },
  { label: 'Meu kit', to: '/kit', icon: 'lucide:package' },
  { label: 'Como funciona', to: '/#como-funciona', icon: 'lucide:circle-help' },
  { label: 'Ajuda', to: '/ajuda', icon: 'lucide:life-buoy' },
]

/** Links do header a partir de 1024 px. */
export const headerLinks: Array<Pick<NavItem, 'label' | 'to'>> = [
  { label: 'Como funciona', to: '/#como-funciona' },
  { label: 'Minhas conversas', to: '/conversas' },
]
