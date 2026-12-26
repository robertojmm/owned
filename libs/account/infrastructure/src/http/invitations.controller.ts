import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import {
  CheckInvitationQuery,
  type ClientHeaders,
  CreateInvitationUseCase,
  GetInvitationAllowanceQuery,
  type InvitationAllowanceView,
  type InvitationView,
  SignUpWithInvitationUseCase,
} from '@owned/account-application';
import {
  AuthGuard,
  CurrentUser,
  isAdmin,
  LimitRequests,
  NotInDemoGuard,
  type SessionUser,
} from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type CheckInvitationRequest,
  CheckInvitationRequestSchema,
  InvitationAllowanceResponseSchema,
  InvitationResponseSchema,
  InvitationStatusResponseSchema,
  type SignUpWithInvitationRequest,
  SignUpWithInvitationRequestSchema,
} from './account.schemas';

export const INVITATION_LIMIT = { max: 10, windowInSeconds: 60 * 60 };
export const INVITATION_CHECK_LIMIT = { max: 30, windowInSeconds: 60 };
export const INVITED_SIGN_UP_LIMIT = { max: 10, windowInSeconds: 15 * 60 };
const IP_HEADERS = ['x-real-ip', 'x-forwarded-for'];

interface ClientRequest {
  headers: Record<string, string | string[] | undefined>;
}

interface CookieResponse {
  append(name: string, value: string[]): void;
}

@ApiTags('invitations v1')
@Controller('v1/invitations')
export class InvitationsController {
  constructor(
    @Inject(CreateInvitationUseCase)
    private readonly createInvitation: CreateInvitationUseCase,
    @Inject(GetInvitationAllowanceQuery)
    private readonly getAllowance: GetInvitationAllowanceQuery,
    @Inject(CheckInvitationQuery)
    private readonly checkInvitation: CheckInvitationQuery,
    @Inject(SignUpWithInvitationUseCase)
    private readonly signUpWithInvitation: SignUpWithInvitationUseCase,
  ) {}

  @Post()
  @UseGuards(AuthGuard, NotInDemoGuard)
  @LimitRequests({ name: 'invitations', ...INVITATION_LIMIT })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Makes an invitation that creates one account and lasts 7 days' })
  @ApiCreatedResponse({ schema: InvitationResponseSchema.getSchema() as UnknownAny })
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  @ApiConflictResponse({ description: 'Too many invitations waiting' })
  @ApiTooManyRequestsResponse({ description: 'Too many invitations made from the same place' })
  create(@CurrentUser() user: SessionUser): Promise<InvitationView> {
    return this.createInvitation.execute({ userId: user.id, isAdmin: isAdmin(user) });
  }

  @Get('allowance')
  @UseGuards(AuthGuard)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'How many invitations of the user are waiting, and how many can be' })
  @ApiOkResponse({ schema: InvitationAllowanceResponseSchema.getSchema() as UnknownAny })
  allowance(@CurrentUser() user: SessionUser): Promise<InvitationAllowanceView> {
    return this.getAllowance.execute({ userId: user.id, isAdmin: isAdmin(user) });
  }

  @Post('check')
  @HttpCode(HttpStatus.OK)
  @LimitRequests({ name: 'invitation-checks', ...INVITATION_CHECK_LIMIT })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tells whether an invitation can still create an account' })
  @ApiBody({ schema: CheckInvitationRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: InvitationStatusResponseSchema.getSchema() as UnknownAny })
  check(
    @Body(new SchemaValidationPipe(CheckInvitationRequestSchema)) { code }: CheckInvitationRequest,
  ): Promise<{ isOpen: boolean }> {
    return this.checkInvitation.execute({ code });
  }

  @Post('sign-up')
  @LimitRequests({ name: 'invited-sign-ups', ...INVITED_SIGN_UP_LIMIT })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Creates an account with an invitation, and signs in with it' })
  @ApiBody({ schema: SignUpWithInvitationRequestSchema.getSchema() as UnknownAny })
  @ApiCreatedResponse({ description: 'Signed in: the session cookies come with it' })
  @ApiConflictResponse({ description: 'The invitation is closed, or the username is taken' })
  @ApiUnprocessableEntityResponse({ description: 'The username or the password are not valid' })
  @ApiTooManyRequestsResponse({ description: 'Too many accounts from the same place' })
  async signUp(
    @Body(new SchemaValidationPipe(SignUpWithInvitationRequestSchema))
    request: SignUpWithInvitationRequest,
    @Req() { headers }: ClientRequest,
    @Res({ passthrough: true }) response: CookieResponse,
  ): Promise<void> {
    const { cookies } = await this.signUpWithInvitation.execute({
      ...request,
      client: clientOf(headers),
    });

    response.append('Set-Cookie', cookies);
  }
}

function clientOf(headers: ClientRequest['headers']): ClientHeaders {
  return Object.fromEntries(
    IP_HEADERS.map(name => {
      const value = headers[name];

      return [name, Array.isArray(value) ? value.join(', ') : value];
    }),
  );
}
