export const runtime = "nodejs";
export const preferredRegion = "sin1";
import { apiError } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { isUuid } from "@/lib/request";
import { downloadImage } from "@/lib/storage";
import { DrinkError, findDrink } from "@/services/drink.service";

type RouteContext = {
  params: Promise<{
    drink_uuid: string;
  }>;
};

/**
 * @openapi
 * /api/drinks/{drink_uuid}/image:
 *   get:
 *     tags:
 *       - Drinks
 *     summary: Get a drink image
 *     description: Requires an active HttpOnly lifehub_session cookie. Streams the image of a drink owned by the current user.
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
 *         description: Image bytes
 *         content:
 *           image/jpeg:
 *             schema:
 *               type: string
 *               format: binary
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

    const { image_path } = await findDrink(user.user_id, drink_uuid);

    if (!image_path) {
      return apiError("เครื่องดื่มนี้ไม่มีรูป", 404);
    }

    const image = await downloadImage(image_path);

    // ชื่อไฟล์เปลี่ยนทุกครั้งที่เปลี่ยนรูป (?v=) จึงให้ browser ของผู้ใช้เก็บไว้ได้นาน
    return new Response(image, {
      headers: {
        "Content-Type": image.type || "application/octet-stream",
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof DrinkError) {
      return apiError(error.message, error.status);
    }

    console.error("GET_DRINK_IMAGE_ERROR", error);
    return apiError("โหลดรูปไม่สำเร็จ", 500);
  }
}
