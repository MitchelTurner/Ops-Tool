import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { createReadStream, existsSync, mkdirSync, promises as fs } from 'fs';
import { extname, join, resolve } from 'path';
import { randomBytes } from 'crypto';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDocumentDto } from './documents.dto';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const MAX_FILE_SIZE = 15 * 1024 * 1024;

@Injectable()
export class DocumentsService {
  private readonly uploadsDir = join(process.cwd(), 'uploads');

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {
    if (!existsSync(this.uploadsDir)) {
      mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  async list(orgId: string) {
    const documents = await this.prisma.document.findMany({
      where: { orgId },
      orderBy: [{ category: 'asc' }, { expiresAt: 'asc' }],
    });
    return documents.map((document) => this.toPublicDocument(document));
  }

  async getById(orgId: string, id: string) {
    const document = await this.prisma.document.findFirst({ where: { id, orgId } });
    if (!document) throw new NotFoundException('Document not found.');
    return this.toPublicDocument(document);
  }

  async create(orgId: string, userId: string, dto: CreateDocumentDto, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('A document file is required.');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File exceeds the 15MB size limit.');
    }
    if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
    }

    const ext = extname(file.originalname).replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
    const randomHex = randomBytes(16).toString('hex');
    const safeName = ext ? `${randomHex}.${ext}` : randomHex;
    const targetPath = join(this.uploadsDir, safeName);
    await fs.writeFile(targetPath, file.buffer);

    const document = await this.prisma.document.create({
      data: {
        orgId,
        category: dto.category,
        name: dto.name,
        description: dto.description,
        fileUrl: `uploads/${safeName}`,
        fileSize: file.size,
        mimeType: file.mimetype,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      },
    });

    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.CREATE,
      entityType: 'Document',
      entityId: document.id,
      summary: `Uploaded document ${dto.name}`,
    });

    return this.toPublicDocument(document);
  }

  async download(orgId: string, id: string) {
    const document = await this.prisma.document.findFirst({ where: { id, orgId } });
    if (!document) throw new NotFoundException('Document not found.');

    const fileName = document.fileUrl.replace(/^uploads\//, '');
    const fullPath = resolve(this.uploadsDir, fileName);
    if (!fullPath.startsWith(resolve(this.uploadsDir)) || !existsSync(fullPath)) {
      throw new NotFoundException('File not found on disk.');
    }

    return {
      stream: new StreamableFile(createReadStream(fullPath)),
      mimeType: document.mimeType || 'application/octet-stream',
      name: document.name,
    };
  }

  async delete(orgId: string, userId: string, id: string) {
    const document = await this.prisma.document.findFirst({ where: { id, orgId } });
    if (!document) throw new NotFoundException('Document not found.');

    const fileName = document.fileUrl.replace(/^uploads\//, '');
    const fullPath = resolve(this.uploadsDir, fileName);
    if (fullPath.startsWith(resolve(this.uploadsDir)) && existsSync(fullPath)) {
      await fs.unlink(fullPath);
    }

    await this.prisma.document.delete({ where: { id } });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.DELETE,
      entityType: 'Document',
      entityId: id,
      summary: `Deleted document ${document.name}`,
    });
    return { success: true };
  }

  toPublicDocument<T extends { id: string; fileUrl: string }>(document: T) {
    return {
      ...document,
      fileUrl: `/api/documents/${document.id}/download`,
      downloadUrl: `/api/documents/${document.id}/download`,
    };
  }
}
