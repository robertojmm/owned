import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Inject,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AuthGuard, CurrentUser, type SessionUser } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import {
  GetReadingGoalQuery,
  type ReadingGoalView,
  SetReadingGoalUseCase,
} from '@owned/reading-application';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type ReadingGoalParams,
  ReadingGoalParamsSchema,
  type ReadingGoalRequest,
  ReadingGoalRequestSchema,
  ReadingGoalResponseSchema,
} from './reading-goals.schemas';

@ApiTags('reading v1')
@Controller('v1/reading/goals')
@UseGuards(AuthGuard)
export class ReadingGoalsController {
  constructor(
    @Inject(GetReadingGoalQuery) private readonly getGoal: GetReadingGoalQuery,
    @Inject(SetReadingGoalUseCase) private readonly setGoal: SetReadingGoalUseCase,
  ) {}

  @Get(':year')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tells the reading goal of a year and how many books are finished' })
  @ApiParam({ name: 'year', example: '2026' })
  @ApiOkResponse({ schema: ReadingGoalResponseSchema.getSchema() as UnknownAny })
  find(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReadingGoalParamsSchema)) { year }: ReadingGoalParams,
  ): Promise<ReadingGoalView> {
    return this.getGoal.execute({ userId: user.id, year: Number(year) });
  }

  @Put(':year')
  @ApiOperation({ summary: 'Sets or changes the reading goal of this year or the next' })
  @ApiParam({ name: 'year', example: '2026' })
  @ApiBody({ schema: ReadingGoalRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: ReadingGoalResponseSchema.getSchema() as UnknownAny })
  @ApiUnprocessableEntityResponse({ description: 'Not a year whose goal can be set' })
  set(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReadingGoalParamsSchema)) { year }: ReadingGoalParams,
    @Body(new SchemaValidationPipe(ReadingGoalRequestSchema)) { target }: ReadingGoalRequest,
  ): Promise<ReadingGoalView> {
    return this.setGoal.execute({ userId: user.id, year: Number(year), target });
  }

  @Delete(':year')
  @ApiOperation({ summary: 'Gives up the reading goal of a year' })
  @ApiParam({ name: 'year', example: '2026' })
  @ApiOkResponse({ schema: ReadingGoalResponseSchema.getSchema() as UnknownAny })
  @ApiUnprocessableEntityResponse({ description: 'Not a year whose goal can be changed' })
  remove(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReadingGoalParamsSchema)) { year }: ReadingGoalParams,
  ): Promise<ReadingGoalView> {
    return this.setGoal.execute({ userId: user.id, year: Number(year) });
  }
}
