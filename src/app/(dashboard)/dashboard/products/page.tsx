import { getDashboardProducts } from '@/lib/actions'
import { PageHeader } from '@/components/shared/page-header'
import { ProductTable } from '@/components/dashboard/products/product-table'

export default async function ProductsPage() {
  const products = await getDashboardProducts()
  return (
    <div>
      <PageHeader title="Productos" description="Gestiona tu inventario" />
      <ProductTable initialProducts={products.map(p => ({ ...p, price: Number(p.price) }))} />
    </div>
  )
}
