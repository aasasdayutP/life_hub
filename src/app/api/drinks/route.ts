export const runtime = "nodejs";
export const preferredRegion = "sin1";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import {
  createDrink,
  DrinkError,
  listDrinks,
  readDrinkForm,
} from "@/services/drink.service";

/**
 * @openapi
 * /api/drinks:
 *   get:
 *     tags:
 *       - Drinks
 *     summary: List drinks
 *     description: Requires an active HttpOnly lifehub_session cookie. Returns non-deleted drinks owned by the current user, newest first.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Drinks returned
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
 *                   required: [drinks]
 *                   properties:
 *                     drinks:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Drink'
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

    return apiSuccess({
      drinks: await listDrinks(user.user_id),
    });
  } catch (error) {
    if (error instanceof DrinkError) {
      return apiError(error.message, error.status);
    }

    console.error("GET_DRINKS_ERROR", error);
    return apiError("ดึงรายการเครื่องดื่มไม่สำเร็จ", 500);
  }
}

/**
 * @openapi
 * /api/drinks:
 *   post:
 *     tags:
 *       - Drinks
 *     summary: Create a drink
 *     description: Requires an active HttpOnly lifehub_session cookie. Creates a drink card with an optional image.
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [drink_name, rating]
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
 *     responses:
 *       201:
 *         description: Drink created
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
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return apiError("ยังไม่ได้เข้าสู่ระบบ", 401);
    }

    const input = await readDrinkForm(request);

    return apiSuccess(
      {
        drink: await createDrink(user, input),
      },
      201
    );
  } catch (error) {
    if (error instanceof DrinkError) {
      return apiError(error.message, error.status);
    }

    console.error("CREATE_DRINK_ERROR", error);
    return apiError("เพิ่มเครื่องดื่มไม่สำเร็จ", 500);
  }
}
