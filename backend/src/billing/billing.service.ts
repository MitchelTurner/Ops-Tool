import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCheckoutDto } from './billing.dto';

@Injectable()
export class BillingService {
  private readonly stripe?: Stripe;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (secretKey) {
      this.stripe = new Stripe(secretKey, { apiVersion: '2024-06-20' });
    }
  }

  async createCheckout(orgId: string, dto: CreateCheckoutDto) {
    if (!this.stripe) {
      throw new BadRequestException('Stripe is not configured.');
    }

    const organization = await this.prisma.organization.findUniqueOrThrow({ where: { id: orgId } });
    let customerId = organization.stripeCustomerId;

    if (!customerId) {
      const customer = await this.stripe.customers.create({ name: organization.name, metadata: { orgId } });
      customerId = customer.id;
      await this.prisma.organization.update({
        where: { id: orgId },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: dto.priceId, quantity: 1 }],
      success_url: `${this.configService.get('FRONTEND_URL', 'http://localhost:5173')}/?billing=success`,
      cancel_url: `${this.configService.get('FRONTEND_URL', 'http://localhost:5173')}/?billing=cancelled`,
      metadata: { orgId },
    });

    return { url: session.url };
  }

  async handleWebhook(signature: string | string[] | undefined, rawBody: Buffer) {
    if (!this.stripe) {
      throw new BadRequestException('Stripe is not configured.');
    }
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret || !signature || Array.isArray(signature)) {
      throw new BadRequestException('Invalid Stripe webhook configuration.');
    }

    const event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const orgId = session.metadata?.orgId;
      if (orgId) {
        await this.prisma.organization.update({
          where: { id: orgId },
          data: {
            stripeCustomerId: typeof session.customer === 'string' ? session.customer : undefined,
            stripeSubId: typeof session.subscription === 'string' ? session.subscription : undefined,
          },
        });
      }
    }

    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription;
      await this.prisma.organization.updateMany({
        where: { stripeSubId: subscription.id },
        data: { stripeSubId: null },
      });
    }

    return { received: true };
  }

  async createPortal(orgId: string) {
    if (!this.stripe) {
      throw new BadRequestException('Stripe is not configured.');
    }

    const organization = await this.prisma.organization.findUniqueOrThrow({ where: { id: orgId } });
    if (!organization.stripeCustomerId) {
      throw new BadRequestException('No Stripe customer found for this organization.');
    }

    const session = await this.stripe.billingPortal.sessions.create({
      customer: organization.stripeCustomerId,
      return_url: `${this.configService.get('FRONTEND_URL', 'http://localhost:5173')}/settings/billing`,
    });

    return { url: session.url };
  }
}
