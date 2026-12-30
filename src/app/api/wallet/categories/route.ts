export const runtime = "nodejs";
export const preferredRegion = "sin1";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { readJsonObject } from "@/lib/request";
import {
  createCategory,
  listCategories,
  WalletError,
} from "@/services/wallet.service";

/**
 * @openapi
 * /api/wallet/categories:
 *   get:
 *     tags:
 *       - Money
 *     summary: List categories
 *     description: Requires an active HttpOnly lifehub_session cookie. Creates the default categories on first use.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Categories returned
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [success, data]
 *               properties:
 *                 success:
 *                   type: boolean
 *                   enum: [true]
 *                 data:
 *                   type: object
 *                   required: [categories]
 *                   properties:
 *                     categories:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/WalletCategory'
 *       401:
 *         description: Missing, invalid, expired, or revoked session
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */
export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return apiError("ยังไม่ได้เข้าสู่ระบบ", 401);
    }

    return apiSuccess({ categories: await listCategories(user.user_id) });
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("GET_WALLET_CATEGORIES_ERROR", error);
    return apiError("ดึงหมวดไม่สำเร็จ", 500);
  }
}

/**
 * @openapi
 * /api/wallet/categories:
 *   post:
 *     tags:
 *       - Money
 *     summary: Create a category
 *     description: Requires an active HttpOnly lifehub_session cookie. Reusing the name of a hidden category restores it.
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WalletCategoryInput'
 *     responses:
 *       201:
 *         description: Category created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [success, data]
 *               properties:
 *                 success:
 *                   type: boolean
 *                   enum: [true]
 *                 data:
 *                   type: object
 *                   required: [category]
 *                   properties:
 *                     category:
 *                       $ref: '#/components/schemas/WalletCategory'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       401:
 *         description: Missing, invalid, expired, or revoked session
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       409:
 *         description: Category name already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return apiError("ยังไม่ได้เข้าสู่ระบบ", 401);
    }

    const body = await readJsonObject(request);

    if (!body) {
      return apiError("รูปแบบข้อมูลไม่ถูกต้อง", 400);
    }

    return apiSuccess(
      { category: await createCategory(user.user_id, body) },
      201
    );
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("CREATE_WALLET_CATEGORY_ERROR", error);
    return apiError("เพิ่มหมวดไม่สำเร็จ", 500);
  }
}
