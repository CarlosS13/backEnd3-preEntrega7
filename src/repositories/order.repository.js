import { Order } from "../models/Order.js";

class OrderRepository {
  async findAll() {
    return Order.find()
      .populate("customer", "name email role")
      .sort({ createdAt: -1 })
      .lean();
  }

  async findById(id) {
    return Order.findById(id).lean();
  }

  async attachReceipt(orderId, receiptMetadata) {
    return Order.findByIdAndUpdate(
      orderId,
      { $set: { receipt: receiptMetadata } },
      { new: true, runValidators: true }
    ).lean();
  }

  async insertMany(ordersData) {
    return Order.insertMany(ordersData, { ordered: true });
  }
}

export default new OrderRepository();