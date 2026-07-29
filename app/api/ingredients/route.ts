import { apiSuccess } from "@/lib/http/api-response";
import { catalogService } from "@/server/services/catalog-service";

export async function GET() {
  return apiSuccess(await catalogService.listIngredients());
}
