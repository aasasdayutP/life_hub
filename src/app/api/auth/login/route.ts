export const runtime = "nodejs";
export const preferredRegion = "sin1";

import { apiError, apiSuccess } from "@/lib/api-response";
import { getClientIp, getString, readJsonObject } from "@/lib/request";
import { loginUser } from "@/services/auth.service";

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Login with username or email and password
 *     description: Authenticates a user and sets the HttpOnly lifehub_session JWE cookie. The JWE payload contains session_id, user_id, and user_uuid only.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - identifier
 *               - password
 *             properties:
 *               identifier:
 *                 type: string
 *                 description: Email or username, case-insensitive.
 *                 example: email@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: password123
 *               remember_me:
 *                 type: boolean
 *                 default: false
 *                 description: true keeps the session for 30 days. Otherwise it lasts 1 day and the cookie is cleared when the browser closes.
 *           examples:
 *             login:
 *               summary: Login request
 *               value:
 *                 identifier: email@example.com
 *                 password: password123
 *     responses:
 *       200:
 *         description: Login successful. The lifehub_session cookie is set by the response.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - success
 *                 - data
 *               properties:
 *                 success:
 *                   type: boolean
 *                   enum: [true]
 *                 data:
 *                   type: object
 *                   required:
 *                     - user
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/AuthLoginUser'
 *             examples:
 *               success:
 *                 summary: Successful login response
 *                 value:
 *                   success: true
 *                   data:
 *                     user:
 *                       user_id: 1
 *                       user_uuid: 6f1f01b4-3a8b-49a1-b8e0-5d68001f6ef1
 *                       user_name: captain
 *                       display_name: Captain
 *                       email: email@example.com
 *                       role_id: 1
 *       400:
 *         description: Invalid JSON body or missing identifier/password
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             examples:
 *               invalidJson:
 *                 summary: Invalid JSON
 *                 value:
 *                   success: false
 *                   message: รูปแบบ JSON ไม่ถูกต้อง
 *               missingCredentials:
 *                 summary: Missing credentials
 *                 value:
 *                   success: false
 *                   message: กรอก Username หรืออีเมล และรหัสผ่าน
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             examples:
 *               invalidCredentials:
 *                 summary: Invalid credentials response
 *                 value:
 *                   success: false
 *                   message: Username อีเมล หรือรหัสผ่านไม่ถูกต้อง
 *       429:
 *         description: Too many failed attempts. Locked for 15 minutes after 5 failures per account and IP.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             examples:
 *               locked:
 *                 summary: Login locked response
 *                 value:
 *                   success: false
 *                   message: ล็อกอินผิดเกินกำหนด กรุณาลองใหม่ใน 15 นาที
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             examples:
 *               serverError:
 *                 summary: Internal error response
 *                 value:
 *                   success: false
 *                   message: เข้าสู่ระบบไม่สำเร็จ
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonObject(request);

    if (!body) {
      return apiError("รูปแบบ JSON ไม่ถูกต้อง", 400);
    }

    const result = await loginUser({
      identifier: getString(body, "identifier"),
      password: getString(body, "password"),
      ip: getClientIp(request),
      remember_me: body.remember_me === true,
    });

    if (!result.success) {
      return apiError(result.message, result.status);
    }

    return apiSuccess({
      user: result.user,
    });
  } catch (error) {
    console.error("LOGIN_ERROR", error);
    return apiError("เข้าสู่ระบบไม่สำเร็จ", 500);
  }
}
