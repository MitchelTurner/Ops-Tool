import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { existsSync, mkdirSync, promises as fs } from 'fs';
import { extname, join, resolve } from 'path';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDocumentDto } from './documents.dto';

@Injectable()
export class DocumentsService {
  private readonly uploadsDir = join(process.cwd(), 'uploads');

  constructor(private readonly prisma: PrismaService) {
    if (!existsSync(this.uploadsDir)) {
      mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  list(orgId: string) {
    return this.prisma.document.findMany({
      where: { orgId },
      orderBy: [{ category: 'asc' }, { expiresAt: 'asc' }],
    });
  }

  async getById(orgId: string, id: string) {
    const document = await this.prisma.document.findFirst({ where: { id, orgId } });
    if (!document) throw new NotFoundException('Document not found.');
    return document;
  }

  async create(orgId: string, dto: CreateDocumentDto, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('A document file is required.');
    }

    // Generate a fully random filename so no user-controlled input ever touches
    // the filesystem path. The original filename is stored only in the DB record.
    const ext = extname(file.originalname).replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
    const randomHex = randomBytes(16).toString('hex');
    const safeName = ext ? `${randomHex}.${ext}` : randomHex;
    const targetPath = join(this.uploadsDir, safeName);
    await fs.writeFile(targetPath, file.buffer);

    return this.prisma.document.create({
      data: {
        orgId,
        category: dto.category,
        name: dto.name,
        description: dto.description,
        fileUrl: `/uploads/${safeName}`,
        fileSize: file.size,
        mimeType: file.mimetype,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      },
    });
  }

  async delete(orgId: string, id: string) {
    const document = await this.getById(orgId, id);
    const fileName = extname(document.fileUrl) ? document.fileUrl.split('/').pop() : undefined;
    if (fileName) {
      const fullPath = resolve(this.uploadsDir, fileName);
      if (fullPath.startsWith(resolve(this.uploadsDir) + '/') && existsSync(fullPath)) {
        await fs.unlink(fullPath);
      }
    }
    await this.prisma.document.delete({ where: { id } });
    return { success: true };
  }
}
