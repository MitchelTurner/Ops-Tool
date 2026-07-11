import { Body, Controller, Get, Headers, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { BillingService } from './billing.service';
import { CreateCheckoutDto } from './billing.dto';

@ApiTags('billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('plans')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List available billing plans' })
  plans() {
    return this.billingService.getPlans();
  }

  @Post('checkout')
  @ApiBearerAuth()
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Create a Stripe checkout session' })
  checkout(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCheckoutDto) {
    return this.billingService.createCheckout(user.orgId, dto);
  }

  @Post('webhook')
  @Public()
  @ApiOperation({ summary: 'Stripe webhook endpoint' })
  webhook(
    @Headers('stripe-signature') signature: string | string[] | undefined,
    @Req() request: Request & { rawBody?: Buffer },
  ) {
    return this.billingService.handleWebhook(signature, request.rawBody || Buffer.from(''));
  }

  @Get('portal')
  @ApiBearerAuth()
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Create a Stripe customer portal session' })
  portal(@CurrentUser() user: AuthenticatedUser) {
    return this.billingService.createPortal(user.orgId);
  }
}
