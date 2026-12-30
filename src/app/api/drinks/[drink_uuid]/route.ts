export const runtime = "nodejs";
export const preferredRegion = "sin1";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { isUuid } from "@/lib/request";
import {
  deleteDrink,
  DrinkError,
  getDrink,
  readDrinkForm,
  updateDrink,
} from "@/services/drink.service";

type RouteContext = {
  params: Promise<{
    drink_uuid: string;
  }>;
};

/**
 * @openapi
 * /api/drinks/{drink_uuid}:
 *   get:
 *     tags:
 *       - Drinks
 *     summary: Get a drink
 *     description: Requires an active HttpOnly lifehub_session cookie. Returns one drink owned by the current user.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: drink_uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Drink returned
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
 *                   required: [drink]
 *                   properties:
 *                     drink:
 *                       $ref: '#/components/schemas/Drink'
 *       401:
 *         description: Missing, invalid, expired, or revoked session
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       404:
 *         description: Drink not found for the current user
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
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return apiError("ยังไม่ได้เข้าสู่ระบบ", 401);
    }

    const { drink_uuid } = await params;

    if (!isUuid(drink_uuid)) {
      return apiError("ไม่พบเครื่องดื่มนี้", 404);
    }

    return apiSuccess({
      drink: await getDrink(user.user_id, drink_uuid),
    });
  } catch (error) {
    if (error instanceof DrinkError) {
      return apiError(error.message, error.status);
    }

    console.error("GET_DRINK_ERROR", error);
    return apiError("ดึงข้อมูลเครื่องดื่มไม่สำเร็จ", 500);
  }
}

/**
 * @openapi
 * /api/drinks/{drink_uuid}:
 *   patch:
 *     tags:
 *       - Drinks
 *     summary: Update a drink
 *     description: Requires an active HttpOnly lifehub_session cookie. Updates only the provided fields. A new image replaces the old one.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: drink_uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               drink_name:
 *                 type: string
 *                 maxLength: 255
 *               brand:
 *                 type: string
 *                 maxLength: 100
 *               drink_type:
 *                 type: string
 *                 maxLength: 100
 *               abv:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *                 description: Alcohol by volume (%)
 *               price:
 *                 type: number
 *                 minimum: 0
 *                 description: Price in baht
 *               place:
 *                 type: string
 *                 maxLength: 255
 *               tags:
 *                 type: string
 *                 description: JSON array of up to 20 tags, 30 characters each
 *                 example: '["bitter","citrus"]'
 *               description:
 *                 type: string
 *                 maxLength: 5000
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 description: 5 = S, 4 = A, 3 = B, 2 = C, 1 = D
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: JPG, PNG or WebP, up to 4 MB
 *               remove_image:
 *                 type: boolean
 *                 description: true removes the current image
 *     responses:
 *       200:
 *         description: Drink updated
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
 *                   required: [drink]
 *                   properties:
 *                     drink:
 *                       $ref: '#/components/schemas/Drink'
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
 *         description: Drink not found for the current user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       413:
 *         description: Image larger than 4 MB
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
 *       502:
 *         description: Image upload failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       503:
 *         description: Image storage is not configured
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

    const { drink_uuid } = await params;

    if (!isUuid(drink_uuid)) {
      return apiError("ไม่พบเครื่องดื่มนี้", 404);
    }

    const input = await readDrinkForm(request);

    return apiSuccess({
      drink: await updateDrink(user, drink_uuid, input),
    });
  } catch (error) {
    if (error instanceof DrinkError) {
      return apiError(error.message, error.status);
    }

    console.error("UPDATE_DRINK_ERROR", error);
    return apiError("แก้ไขเครื่องดื่มไม่สำเร็จ", 500);
  }
}

/**
 * @openapi
 * /api/drinks/{drink_uuid}:
 *   delete:
 *     tags:
 *       - Drinks
 *     summary: Delete a drink
 *     description: Requires an active HttpOnly lifehub_session cookie. Soft-deletes the drink and removes its image from storage.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: drink_uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Drink deleted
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
 *                   required: [message]
 *                   properties:
 *                     message:
 *                       type: string
 *       401:
 *         description: Missing, invalid, expired, or revoked session
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       404:
 *         description: Drink not found for the current user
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

    const { drink_uuid } = await params;

    if (!isUuid(drink_uuid)) {
      return apiError("ไม่พบเครื่องดื่มนี้", 404);
    }

    await deleteDrink(user, drink_uuid);

    return apiSuccess({
      message: "ลบเครื่องดื่มแล้ว",
    });
  } catch (error) {
    if (error instanceof DrinkError) {
      return apiError(error.message, error.status);
    }

    console.error("DELETE_DRINK_ERROR", error);
    return apiError("ลบเครื่องดื่มไม่สำเร็จ", 500);
  }
}
