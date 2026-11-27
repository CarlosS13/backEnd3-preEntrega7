import { Router } from "express";
import userController from "../controllers/user.controller.js";
import { userDocumentUpload, runUpload } from "../config/multer.js";

const router = Router();

router.get("/", (req, res, next) => userController.getAll(req, res, next));
router.get("/:id", (req, res, next) => userController.getById(req, res, next));
router.post("/", (req, res, next) => userController.create(req, res, next));
router.patch("/:id/role", (req, res, next) =>
  userController.updateRole(req, res, next)
);

/**
 * @openapi
 * /api/users/{id}/documents:
 *   post:
 *     summary: Subir documento asociado a un usuario
 *     tags:
 *       - Users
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
 *               - documentType
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               documentType:
 *                 type: string
 *                 enum: [DNI, PASSPORT, LICENSE, PROOF_OF_ADDRESS]
 *     responses:
 *       201:
 *         description: Documento subido y registrado
 *       400:
 *         description: Archivo faltante, tipo no permitido, tamaño excedido o tipo de documento inválido
 *       404:
 *         description: Usuario no encontrado
 */
router.post(
  "/:id/documents",
  runUpload(userDocumentUpload.single("file")),
  (req, res, next) => userController.uploadDocument(req, res, next)
);

export default router;