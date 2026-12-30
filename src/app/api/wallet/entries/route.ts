export const runtime = "nodejs";
export const preferredRegion = "sin1";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { readJsonObject } from "@/lib/request";
import {
  createEntry,
  listEntries,
  WalletError,
} from "@/services/wallet.service";

/**
 * @openapi
 * /api/wallet/entries:
 *   get:
 *     tags:
 *       - Money
 *     summary: List income and expense entries
 *     description: Requires an active HttpOnly lifehub_session cookie. Returns entries of the current user in a date range of up to 366 days, newest first.
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: from
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: to
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Entries returned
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
 *                   required: [entries]
 *                   properties:
 *                     entries:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/WalletEntry'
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
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return apiError("ยังไม่ได้เข้าสู่ระบบ", 401);
    }

    const { searchParams } = new URL(request.url);

    return apiSuccess({
      entries: await listEntries(
        user.user_id,
        searchParams.get("from"),
        searchParams.get("to")
      ),
    });
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("GET_WALLET_ENTRIES_ERROR", error);
    return apiError("ดึงรายการไม่สำเร็จ", 500);
  }
}

/**
 * @openapi
 * /api/wallet/entries:
 *   post:
 *     tags:
 *       - Money
 *     summary: Create an entry
 *     description: Requires an active HttpOnly lifehub_session cookie. The category decides whether the entry is income or expense.
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/WalletEntryInput'
 *     responses:
 *       201:
 *         description: Entry created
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

    return apiSuccess({ entry: await createEntry(user.user_id, body) }, 201);
  } catch (error) {
    if (error instanceof WalletError) {
      return apiError(error.message, error.status);
    }

    console.error("CREATE_WALLET_ENTRY_ERROR", error);
    return apiError("บันทึกรายการไม่สำเร็จ", 500);
  }
}
