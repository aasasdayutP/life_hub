export const runtime = "nodejs";
export const preferredRegion = "sin1";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { isUuid, readJsonObject } from "@/lib/request";
import {
  hideCategory,
  updateCategory,
  WalletError,
} from "@/services/wallet.service";

type RouteContext = {
  params: Promise<{
    category_uuid: string;
  }>;
};

/**
 * @openapi
 * /api/wallet/categories/{category_uuid}:
 *   patch:
 *     tags:
 *       - Money
 *     summary: Update a category
 *     description: Requires an active HttpOnly lifehub_session cookie. Changes the name or icon. entry_type cannot be changed.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: category_uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WalletCategoryInput'
 *     responses:
 *       200:
 *         description: Category updated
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
 *       404:
 *         description: Not found for the current user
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
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return apiError("ยังไม่ได้เข้าสู่ระบบ", 401);
    }

    const { category_uuid } = await params;

    if (!isUuid(category_uuid)) {
      return apiError("ไม่พบหมวดนี้", 404);
    }

    const body = await readJsonObject(request);

    if (!body) {
      return apiError("รูปแบบข้อมูลไม่ถูกต้อง", 400);
    }

    return apiSuccess({
      category: await updateCategory(user.user_id, category_uuid, body),
    });
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("UPDATE_WALLET_CATEGORY_ERROR", error);
    return apiError("แก้ไขหมวดไม่สำเร็จ", 500);
  }
}

/**
 * @openapi
 * /api/wallet/categories/{category_uuid}:
 *   delete:
 *     tags:
 *       - Money
 *     summary: Hide a category
 *     description: Requires an active HttpOnly lifehub_session cookie. Existing entries keep the category.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: category_uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Category hidden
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
 *                   nullable: true
 *                   example: null
 *       401:
 *         description: Missing, invalid, expired, or revoked session
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       404:
 *         description: Not found for the current user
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
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return apiError("ยังไม่ได้เข้าสู่ระบบ", 401);
    }

    const { category_uuid } = await params;

    if (!isUuid(category_uuid)) {
      return apiError("ไม่พบหมวดนี้", 404);
    }

    await hideCategory(user.user_id, category_uuid);

    return apiSuccess(null);
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("DELETE_WALLET_CATEGORY_ERROR", error);
    return apiError("ซ่อนหมวดไม่สำเร็จ", 500);
  }
}
