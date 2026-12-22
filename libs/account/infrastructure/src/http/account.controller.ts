import { Controller, Get, Header, Inject, Post, Query, Res, UseGuards } from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import {
  CreateRecoveryCodeUseCase,
  ExportPersonalDataQuery,
  GetRecoveryCodeStatusQuery,
  type RecoveryCodeStatusView,
  type RecoveryCodeView,
  toCsv,
} from '@owned/account-application';
import {
  AuthGuard,
  CurrentUser,
  LimitRequests,
  NotInDemoGuard,
  type SessionUser,
} from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type ExportRequest,
  ExportRequestSchema,
  RecoveryCodeResponseSchema,
  RecoveryCodeStatusResponseSchema,
} from './account.schemas';

export const RECOVERY_CODE_LIMIT = { max: 10, windowInSeconds: 60 };
export const EXPORT_LIMIT = { max: 10, windowInSeconds: 60 };
const BYTE_ORDER_MARK = '\uFEFF';

interface FileResponse {
  setHeader(name: string, value: string | number): unknown;
  end(body: Buffer): unknown;
}

@ApiTags('account v1')
@Controller('v1/account')
@UseGuards(AuthGuard)
export class AccountController {
  constructor(
    @Inject(GetRecoveryCodeStatusQuery)
    private readonly getRecoveryCodeStatus: GetRecoveryCodeStatusQuery,
    @Inject(CreateRecoveryCodeUseCase)
    private readonly createRecoveryCode: CreateRecoveryCodeUseCase,
    @Inject(ExportPersonalDataQuery)
    private readonly exportPersonalData: ExportPersonalDataQuery,
  ) {}

  @Get('recovery-code')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tells whether the user has a recovery code, never the code' })
  @ApiOkResponse({ schema: RecoveryCodeStatusResponseSchema.getSchema() as UnknownAny })
  findRecoveryCode(@CurrentUser() user: SessionUser): Promise<RecoveryCodeStatusView> {
    return this.getRecoveryCodeStatus.execute({ userId: user.id });
  }

  @UseGuards(NotInDemoGuard)
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  @Post('recovery-code')
  @LimitRequests({ name: 'recovery-codes', ...RECOVERY_CODE_LIMIT })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Makes a new recovery code, and the one before stops working' })
  @ApiOkResponse({ schema: RecoveryCodeResponseSchema.getSchema() as UnknownAny })
  @ApiTooManyRequestsResponse({ description: 'Too many codes made from the same place' })
  newRecoveryCode(@CurrentUser() user: SessionUser): Promise<RecoveryCodeView> {
    return this.createRecoveryCode.execute({ userId: user.id });
  }

  @Get('export')
  @LimitRequests({ name: 'exports', ...EXPORT_LIMIT })
  @ApiOperation({ summary: 'Gives everything Owned? keeps about the user, as a file' })
  @ApiQuery({ name: 'format', enum: ['json', 'csv'], required: false })
  @ApiProduces('application/json', 'text/csv')
  @ApiOkResponse({ description: 'JSON with everything, or CSV with a row for each book' })
  @ApiTooManyRequestsResponse({ description: 'Too many exports from the same place' })
  async export(
    @CurrentUser() user: SessionUser,
    @Query(new SchemaValidationPipe(ExportRequestSchema)) { format = 'json' }: ExportRequest,
    @Res() response: FileResponse,
  ): Promise<void> {
    const data = await this.exportPersonalData.execute({ userId: user.id });
    const body =
      format === 'csv'
        ? Buffer.from(BYTE_ORDER_MARK + toCsv(data), 'utf8')
        : Buffer.from(JSON.stringify(data, null, 2), 'utf8');
    const name = `owned-${data.account.username.toLowerCase()}-${data.exportedAt.slice(0, 10)}.${format}`;

    response.setHeader(
      'Content-Type',
      `${format === 'csv' ? 'text/csv' : 'application/json'}; charset=utf-8`,
    );
    response.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    response.setHeader('Content-Length', body.length);
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.end(body);
  }
}
