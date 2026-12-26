import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export interface CartItem {
  key: string // outfitId + variantId + size
  outfitId: string
  reference: string
  name: string
  description: string
  variantName: string
  photo: string
  size: string
  unitPrice: number | null
  currency: string
  qty: number
}

interface CartContextValue {
  items: CartItem[]
  count: number
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  addItem: (item: Omit<CartItem, 'key' | 'qty'>) => void
  updateQty: (key: string, delta: number) => void
  removeItem: (key: string) => void
  clearCart: () => void
}

const CART_KEY = 'famousoutfits_cart_v1'

const CartContext = createContext<CartContextValue>({
  items: [],
  count: 0,
  isOpen: false,
  openCart: () => {},
  closeCart: () => {},
  addItem: () => {},
  updateQty: () => {},
  removeItem: () => {},
  clearCart: () => {},
})

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items))
    } catch { /* ignore */ }
  }, [items])

  const addItem = (incoming: Omit<CartItem, 'key' | 'qty'>) => {
    const key = `${incoming.outfitId}::${incoming.variantName}::${incoming.size}`
    setItems((current) => {
      const existing = current.find((item) => item.key === key)
      if (existing) {
        return current.map((item) =>
          item.key === key ? { ...item, qty: item.qty + 1 } : item,
        )
      }
      return [...current, { ...incoming, key, qty: 1 }]
    })
  }

  const updateQty = (key: string, delta: number) => {
    setItems((current) =>
      current
        .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0),
    )
  }

  const removeItem = (key: string) => {
    setItems((current) => current.filter((item) => item.key !== key))
  }

  const clearCart = () => setItems([])

  const count = items.reduce((sum, item) => sum + item.qty, 0)

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
