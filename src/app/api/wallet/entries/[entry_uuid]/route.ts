export const runtime = "nodejs";
export const preferredRegion = "sin1";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { isUuid, readJsonObject } from "@/lib/request";
import {
  deleteEntry,
  updateEntry,
  WalletError,
} from "@/services/wallet.service";

type RouteContext = {
  params: Promise<{
    entry_uuid: string;
  }>;
};

/**
 * @openapi
 * /api/wallet/entries/{entry_uuid}:
 *   patch:
 *     tags:
 *       - Money
 *     summary: Update an entry
 *     description: Requires an active HttpOnly lifehub_session cookie. Updates only the provided fields.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: entry_uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WalletEntryInput'
 *     responses:
 *       200:
 *         description: Entry updated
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
 *                   required: [entry]
 *                   properties:
 *                     entry:
 *                       $ref: '#/components/schemas/WalletEntry'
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

    const { entry_uuid } = await params;

    if (!isUuid(entry_uuid)) {
      return apiError("ไม่พบรายการนี้", 404);
    }

    const body = await readJsonObject(request);

    if (!body) {
      return apiError("รูปแบบข้อมูลไม่ถูกต้อง", 400);
    }

    return apiSuccess({
      entry: await updateEntry(user.user_id, entry_uuid, body),
    });
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("UPDATE_WALLET_ENTRY_ERROR", error);
    return apiError("แก้ไขรายการไม่สำเร็จ", 500);
  }
}

/**
 * @openapi
 * /api/wallet/entries/{entry_uuid}:
 *   delete:
 *     tags:
 *       - Money
 *     summary: Delete an entry
 *     description: Requires an active HttpOnly lifehub_session cookie. Soft-deletes the entry.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: entry_uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Entry deleted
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

    const { entry_uuid } = await params;

    if (!isUuid(entry_uuid)) {
      return apiError("ไม่พบรายการนี้", 404);
    }

    await deleteEntry(user.user_id, entry_uuid);

    return apiSuccess(null);
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("DELETE_WALLET_ENTRY_ERROR", error);
    return apiError("ลบรายการไม่สำเร็จ", 500);
  }
}
