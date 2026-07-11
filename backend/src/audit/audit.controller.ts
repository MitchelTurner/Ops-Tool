import { Body, Controller, Post, Res, StreamableFile } from '@nestjs/common';
import { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { AuditExportDto } from './audit.dto';
import { AuditService } from './audit.service';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Post('export')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiProduces('application/pdf')
  @ApiOperation({ summary: 'Generate an FAA-style audit package PDF' })
  async exportReport(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AuditExportDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const buffer = await this.auditService.exportAuditPackage(user.orgId, user.sub, dto);
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader('Content-Disposition', 'attachment; filename="audit-package.pdf"');
    return new StreamableFile(buffer);
  }
}
