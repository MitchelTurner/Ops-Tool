import { Body, Controller, Delete, Get, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { CreateDocumentDto } from './documents.dto';
import { DocumentsService } from './documents.service';

@ApiTags('documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get()
  @ApiOperation({ summary: 'List documents' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.list(user.orgId);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a document record' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDocumentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.documentsService.create(user.orgId, dto, file);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific document' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.documentsService.getById(user.orgId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a document' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.documentsService.delete(user.orgId, id);
  }
}
