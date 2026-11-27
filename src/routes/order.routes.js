import { Router } from "express";
import orderController from "../controllers/order.controller.js";
import { receiptUpload, runUpload } from "../config/multer.js";

const router = Router();

/**
 * @openapi
 * /api/orders/{id}/receipt:
 *   post:
 *     summary: Subir comprobante asociado a un pedido
 *     tags:
 *       - Orders
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               documentType:
 *                 type: string
 *                 enum: [PAYMENT_RECEIPT, DELIVERY_RECEIPT, INVOICE]
 *     responses:
 *       201:
 *         description: Comprobante subido y asociado al pedido
 *       400:
 *         description: Archivo faltante, tipo no permitido o tamaño excedido
 *       404:
 *         description: Pedido no encontrado
 */
router.post(
  "/:id/receipt",
  runUpload(receiptUpload.single("file")),
  (req, res, next) => orderController.uploadReceipt(req, res, next)
);

export default router;