import { apiError, apiSuccess } from "@/lib/http/api-response";
import { catalogService } from "@/server/services/catalog-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const product = await catalogService.getProduct(slug);
  return product
    ? apiSuccess(product)
    : apiError("Không tìm thấy sản phẩm.", 404);
}
