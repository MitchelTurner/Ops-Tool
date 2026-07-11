import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuditAction, Organization, Plan, Prisma, User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { AcceptInviteDto, LoginDto, RefreshDto, RegisterDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditLog: AuditLogService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existingUser) {
      throw new ConflictException('An account with that email already exists.');
    }

    const organization = await this.createOrganization(dto.orgName);
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.userName,
        role: UserRole.OWNER,
        orgId: organization.id,
      },
    });

    await this.auditLog.create({
      orgId: organization.id,
      userId: user.id,
      action: AuditAction.CREATE,
      entityType: 'Organization',
      entityId: organization.id,
      summary: `Organization ${organization.name} registered`,
    });

    return this.buildAuthResponse(user, organization);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { organization: true },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    await this.auditLog.create({
      orgId: user.orgId,
      userId: user.id,
      action: AuditAction.LOGIN,
      entityType: 'User',
      entityId: user.id,
      summary: `User ${user.email} logged in`,
    });

    return this.buildAuthResponse(user, user.organization);
  }

  async refresh(dto: RefreshDto) {
    const tokenHash = this.hashToken(dto.refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true, organization: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.buildAuthResponse(stored.user, stored.organization);
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return { success: true };
    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async acceptInvite(dto: AcceptInviteDto) {
    const tokenHash = this.hashToken(dto.token);
    const invite = await this.prisma.orgInvite.findUnique({
      where: { tokenHash },
      include: { organization: true },
    });

    if (!invite || invite.status !== 'PENDING' || invite.expiresAt < new Date()) {
      throw new UnauthorizedException('Invite is invalid or expired.');
    }

    const existingUser = await this.prisma.user.findUnique({ where: { email: invite.email.toLowerCase() } });
    if (existingUser) {
      throw new ConflictException('An account with that email already exists.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: invite.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        role: invite.role,
        orgId: invite.orgId,
      },
    });

    await this.prisma.orgInvite.update({
      where: { id: invite.id },
      data: { status: 'ACCEPTED', acceptedAt: new Date() },
    });

    await this.auditLog.create({
      orgId: invite.orgId,
      userId: user.id,
      action: AuditAction.INVITE,
      entityType: 'User',
      entityId: user.id,
      summary: `Invite accepted by ${user.email}`,
    });

    return this.buildAuthResponse(user, invite.organization);
  }

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { organization: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }

  private async createOrganization(orgName: string) {
    const baseSlug =
      orgName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 48) || 'organization';

    let slug = baseSlug;
    let suffix = 1;

    while (await this.prisma.organization.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    return this.prisma.organization.create({
      data: {
        name: orgName,
        slug,
        plan: Plan.FREE,
        checklistTemplates: {
          create: [
            {
              name: 'Standard Pre-Flight',
              phase: 'PRE',
              isDefault: true,
              items: [
                { id: 'weather', label: 'Weather conditions reviewed and acceptable', required: true },
                { id: 'airspace', label: 'Airspace authorization / NOTAMs checked', required: true },
                { id: 'aircraft', label: 'Aircraft pre-flight inspection completed', required: true },
                { id: 'battery', label: 'Battery charge and health verified', required: true },
                { id: 'remote_id', label: 'Remote ID broadcasting confirmed', required: true },
                { id: 'authorization', label: 'Active waiver/COA/Part 108 authorization verified', required: false },
                { id: 'pilot_currency', label: 'Pilot currency and medical verified', required: true },
                { id: 'emergency', label: 'Emergency procedures briefed', required: true },
              ] as Prisma.InputJsonValue,
            },
            {
              name: 'Standard Post-Flight',
              phase: 'POST',
              isDefault: true,
              items: [
                { id: 'landing', label: 'Safe landing and recovery completed', required: true },
                { id: 'damage', label: 'Aircraft inspected for damage', required: true },
                { id: 'log', label: 'Flight log data recorded', required: true },
                { id: 'incident', label: 'Any anomalies or incidents documented', required: true },
                { id: 'battery_store', label: 'Batteries safely stored / cooled', required: false },
              ] as Prisma.InputJsonValue,
            },
          ],
        },
      },
    });
  }

  private async buildAuthResponse(user: User, organization: Organization) {
    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orgId: organization.id,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = randomBytes(48).toString('hex');
    const refreshDays = Number(this.configService.get('REFRESH_TOKEN_DAYS', 30));
    await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hashToken(refreshToken),
        userId: user.id,
        orgId: organization.id,
        expiresAt: new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000),
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        orgId: organization.id,
      },
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        plan: organization.plan,
      },
    };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
}
