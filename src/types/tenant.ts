export interface TenantConfig {
  id: string
  name: string
  slug: string
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  fontFamily: string
  isOnboarded: boolean
  stripeConnectAccountId: string | null
}

export interface CartItem {
  productId: string
  name: string
  price: number
  qty: number
  image: string | null
}

export interface TimeSlot {
  startTime: string
  endTime: string
}
