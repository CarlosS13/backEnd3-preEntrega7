import fs from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { expect } from "chai";
import app from "../src/app.js";
import "./setup.js";

describe("Carga de archivos (documentos de usuario y comprobantes)", function () {
  this.timeout(10000);

  let createdUserId;
  let createdOrderId;
  const createdFilePaths = [];

  beforeEach(async () => {
    const email = `upload.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@shipnow-e2e-test.com`;
    const userRes = await request(app).post("/api/users").send({
      name: "Usuario Uploads E2E",
      email,
      role: "USER",
    });
    createdUserId = userRes.body.data._id;

    const orderDoc = await mongoose.connection.collection("orders").insertOne({
      code: `ORD-TEST-${Date.now()}`,
      customer: new mongoose.Types.ObjectId(createdUserId),
      items: [],
      totalAmount: 1500,
      status: "PENDING",
      priority: "NORMAL",
      shippingAddress: "Av. Colón 100, Córdoba",
      receipt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    createdOrderId = orderDoc.insertedId.toString();
  });

  afterEach(async () => {
    if (createdOrderId && mongoose.connection.readyState === 1) {
      await mongoose.connection
        .collection("orders")
        .deleteOne({ _id: new mongoose.Types.ObjectId(createdOrderId) });
    }
    for (const filePath of createdFilePaths.splice(0)) {
      await fs.unlink(filePath).catch(() => {});
    }
  });

  it("POST /api/users/:id/documents sube un documento válido y guarda metadatos en el usuario", async () => {
    const res = await request(app)
      .post(`/api/users/${createdUserId}/documents`)
      .field("documentType", "DNI")
      .attach("file", Buffer.from("%PDF-1.4 contenido de prueba"), "dni.pdf");

    expect(res.status).to.equal(201);
    expect(res.body.data.document).to.include({
      originalName: "dni.pdf",
      mimeType: "application/pdf",
      documentType: "DNI",
    });
    expect(res.body.data.document.path).to.be.a("string");
    createdFilePaths.push(res.body.data.document.path);
  });

  it("POST /api/users/:id/documents sin archivo devuelve 400", async () => {
    const res = await request(app)
      .post(`/api/users/${createdUserId}/documents`)
      .field("documentType", "DNI");

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("success", false);
  });

  it("POST /api/users/:id/documents con tipo de documento inválido devuelve 400", async () => {
    const res = await request(app)
      .post(`/api/users/${createdUserId}/documents`)
      .field("documentType", "TIPO_INVALIDO")
      .attach("file", Buffer.from("%PDF-1.4 contenido"), "doc.pdf");

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("success", false);
  });

  it("POST /api/orders/:id/receipt sube comprobante en pedido existente y devuelve 404 si el pedido no existe", async () => {
    const okRes = await request(app)
      .post(`/api/orders/${createdOrderId}/receipt`)
      .field("documentType", "PAYMENT_RECEIPT")
      .attach("file", Buffer.from("%PDF-1.4 comprobante"), "comprobante.pdf");

    expect(okRes.status).to.equal(201);
    expect(okRes.body.data.receipt).to.include({
      originalName: "comprobante.pdf",
      documentType: "PAYMENT_RECEIPT",
    });
    createdFilePaths.push(okRes.body.data.receipt.path);

    const notFoundRes = await request(app)
      .post("/api/orders/65f1a2b3c4d5e6f7a8b9c0d1/receipt")
      .field("documentType", "PAYMENT_RECEIPT")
      .attach("file", Buffer.from("%PDF-1.4 comprobante"), "comprobante2.pdf");

    expect(notFoundRes.status).to.equal(404);
    expect(notFoundRes.body).to.have.property("success", false);
    expect(notFoundRes.body.error).to.have.property("code", "ORDER_NOT_FOUND");
  });
});