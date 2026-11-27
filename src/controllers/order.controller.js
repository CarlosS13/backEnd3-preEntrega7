import orderService from "../services/order.service.js";
import { HTTP_STATUS } from "../utils/constants.js";

class OrderController {
  async uploadReceipt(req, res, next) {
    try {
      const result = await orderService.uploadReceipt(
        req.params.id,
        req.file,
        req.body?.documentType
      );
      res.status(HTTP_STATUS.CREATED).json({ data: result });
    } catch (error) {
      next(error);
    }
  }
}

export default new OrderController();