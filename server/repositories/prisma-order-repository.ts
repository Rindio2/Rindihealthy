import type { PrismaClient } from "@prisma/client";
import { recipeToOrderSnapshot } from "@/features/orders/snapshot";
import type { OrderRecord } from "@/types/order";

export class PrismaOrderRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(order: OrderRecord) {
    await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderCode: order.orderCode,
          customerName: order.customerName,
          email: order.email,
          phone: order.phone,
          shippingAddressSnapshot: order.shippingAddressSnapshot,
          subtotal: order.totals.subtotal,
          discount: order.totals.discount,
          shippingFee: order.totals.shippingFee,
          total: order.totals.total,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          deliveryType: order.items.some(
            (item) => item.deliveryType === "SUBSCRIPTION",
          )
            ? "SUBSCRIPTION"
            : "ONCE",
          deliveryDate: new Date(order.deliveryDate),
          items: {
            create: order.items.map((item) => ({
              nameSnapshot: item.recipeName,
              recipeSnapshot: recipeToOrderSnapshot(item),
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              totalPrice: item.unitPrice * item.quantity,
            })),
          },
          payments: {
            create: {
              provider:
                order.paymentMethod === "COD" ? "mock-cod" : "mock-bank",
              transactionCode: `${order.orderCode}-PAY`,
              amount: order.totals.total,
              status: "PENDING",
            },
          },
        },
      });
      return created;
    });
    return order;
  }
}
