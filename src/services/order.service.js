import fs from "node:fs/promises";
import orderRepository from "../repositories/order.repository.js";
import { NotFoundError, ValidationError, AppError } from "../errors/AppError.js";
import { ERROR_CODES } from "../errors/errorDictionary.js";
import logger from "../config/logger.js";

const ALLOWED_RECEIPT_TYPES = new Set(["PAYMENT_RECEIPT", "DELIVERY_RECEIPT", "INVOICE"]);

class OrderService {
  async getOrderById(id) {
    const order = await orderRepository.findById(id);
    if (!order) {
      logger.warning(`Pedido no encontrado con id=${id}`);
      throw new NotFoundError(ERROR_CODES.ORDER_NOT_FOUND, "Pedido no encontrado");
    }
    return order;
  }

  async uploadReceipt(orderId, file, rawDocType) {
    const documentType = rawDocType
      ? String(rawDocType).trim().toUpperCase()
      : "PAYMENT_RECEIPT";

    if (!ALLOWED_RECEIPT_TYPES.has(documentType)) {
      if (file?.path) await fs.unlink(file.path).catch(() => {});
      logger.warning(
        `Tipo de comprobante inválido para pedido id=${orderId}: documentType=${rawDocType}`
      );
      throw new ValidationError(
        `Tipo de comprobante inválido. Valores permitidos: ${Array.from(ALLOWED_RECEIPT_TYPES).join(", ")}`,
        { field: "documentType" }
      );
    }

    if (!file) {
      logger.warning(`Intento de subir comprobante sin archivo para pedido id=${orderId}`);
      throw new ValidationError("Debe adjuntar un archivo en el campo 'file'", {
        field: "file",
      });
    }

    await this.getOrderById(orderId);

    const metadata = {
      originalName: file.originalname,
      fileName: file.filename,
      path: file.path,
      mimeType: file.mimetype,
      size: file.size,
      documentType,
      uploadedAt: new Date(),
    };

    try {
      const updatedOrder = await orderRepository.attachReceipt(orderId, metadata);
      logger.info(
        `Comprobante asociado al pedido id=${orderId} (${file.filename}, tipo=${documentType})`
      );
      return { order: updatedOrder, receipt: metadata };
    } catch (error) {
      if (file?.path) await fs.unlink(file.path).catch(() => {});
      logger.error(`Error al guardar comprobante para pedido id=${orderId}: ${error.message}`);
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        "Error al guardar los metadatos del comprobante",
        { reason: error.message }
      );
    }
  }
}

export default new OrderService();