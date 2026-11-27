import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { AppError } from "../errors/AppError.js";
import { ERROR_CODES } from "../errors/errorDictionary.js";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);

const UPLOAD_DIRS = Object.freeze({
  users: path.resolve(process.cwd(), "uploads", "users"),
  receipts: path.resolve(process.cwd(), "uploads", "receipts"),
});

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sanitizeBaseName(originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const base = path.basename(originalName, ext);
  const safeBase = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 50);

  return safeBase || "archivo";
}

function createStorage(folderKey) {
  const destinationDir = UPLOAD_DIRS[folderKey];
  if (!destinationDir) {
    throw new Error(`[Multer Config] Carpeta de subida inválida: "${folderKey}"`);
  }

  return multer.diskStorage({
    destination(_req, _file, cb) {
      try {
        ensureDir(destinationDir);
        cb(null, destinationDir);
      } catch (err) {
        cb(
          new AppError(ERROR_CODES.INTERNAL_ERROR, "Error al preparar la carpeta de subida", {
            cause: err.message,
          })
        );
      }
    },
    filename(_req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeName = sanitizeBaseName(file.originalname);
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${safeName}-${uniqueSuffix}${ext}`);
    },
  });
}

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const mimeOk = ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase());
  const extOk = ALLOWED_EXTENSIONS.has(ext);

  if (!mimeOk || !extOk) {
    return cb(
      new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Tipo de archivo no permitido. Solo se aceptan JPG, JPEG, PNG, WEBP o PDF",
        {
          field: "file",
          mimeType: file.mimetype,
          extension: ext,
        }
      ),
      false
    );
  }

  return cb(null, true);
}

const baseUploadOptions = {
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
};

export const userDocumentUpload = multer({
  storage: createStorage("users"),
  ...baseUploadOptions,
});

export const receiptUpload = multer({
  storage: createStorage("receipts"),
  ...baseUploadOptions,
});

export function runUpload(uploadMiddleware) {
  return (req, res, next) => {
    uploadMiddleware(req, res, (err) => {
      if (!err) {
        return next();
      }

      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            new AppError(
              ERROR_CODES.VALIDATION_ERROR,
              `El archivo supera el tamaño máximo permitido de ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB`,
              { field: err.field || "file", code: err.code }
            )
          );
        }

        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return next(
            new AppError(
              ERROR_CODES.VALIDATION_ERROR,
              `Campo de archivo inesperado. Se esperaba el campo "${err.field || "file"}"`,
              { field: err.field, code: err.code }
            )
          );
        }

        return next(
          new AppError(ERROR_CODES.VALIDATION_ERROR, `Error en la carga del archivo: ${err.message}`, {
            field: err.field || "file",
            code: err.code,
          })
        );
      }

      return next(err);
    });
  };
}