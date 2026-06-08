import { PrismaClient } from '@prisma/client';

const prismaClientSingleton = () => {
  return new PrismaClient();
};

declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

// Single database client instance
export const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') {
  globalThis.prismaGlobal = prisma;
}

/**
 * Creates a tenant-isolated database client wrapper.
 * Every query triggered through this client automatically appends the businessId restriction.
 * 
 * @param businessId Unique UUID of the tenant business
 */
export function getTenantPrisma(businessId: string) {
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          // Identify which models require strict multi-tenant isolation
          const isolatedModels = [
            'Product',
            'Service',
            'Availability',
            'Booking',
            'Order',
            'CustomerProfile',
          ];

          if (!isolatedModels.includes(model)) {
            return query(args);
          }

          const typedArgs = (args || {}) as any;

          // 1. Injected filters for Reads
          if (['findFirst', 'findMany', 'count', 'aggregate', 'groupBy'].includes(operation)) {
            typedArgs.where = {
              ...typedArgs.where,
              businessId,
            };
          }

          // 2. Automatic partitioning on Creates
          if (['create', 'createMany'].includes(operation)) {
            if (typedArgs.data) {
              if (Array.isArray(typedArgs.data)) {
                typedArgs.data = typedArgs.data.map((item: any) => ({
                  ...item,
                  businessId,
                }));
              } else {
                typedArgs.data.businessId = businessId;
              }
            }
          }

          // 3. Forced scoping on mutations
          if (['update', 'updateMany', 'upsert', 'delete', 'deleteMany'].includes(operation)) {
            typedArgs.where = {
              ...typedArgs.where,
              businessId,
            };
          }

          return query(typedArgs);
        },
      },
    },
  });
}
export type TenantPrismaClient = ReturnType<typeof getTenantPrisma>;
