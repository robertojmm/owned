import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import {
  AcceptSuggestionUseCase,
  CheckSharingQuery,
  CountPendingSuggestionsQuery,
  ListMySuggestionsQuery,
  ListSuggestionsQuery,
  type MySuggestionView,
  type PageView,
  ProposeBookUseCase,
  RejectSuggestionUseCase,
  type SharingView,
  SuggestChangeUseCase,
  type SuggestionView,
  WithdrawSuggestionUseCase,
} from '@owned/admin-application';
import {
  AuthGuard,
  CuratorGuard,
  CurrentUser,
  LimitRequests,
  NotInDemoGuard,
  type SessionUser,
} from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import { actorOf } from './actor-of';
import {
  type AcceptSuggestionRequest,
  AcceptSuggestionRequestSchema,
  type MySuggestionsRequest,
  MySuggestionsRequestSchema,
  MySuggestionsResponseSchema,
  PendingSuggestionsResponseSchema,
  type ProposeBookRequest,
  ProposeBookRequestSchema,
  type RejectSuggestionRequest,
  RejectSuggestionRequestSchema,
  type ReviewPageRequest,
  ReviewPageRequestSchema,
  type SharingRequest,
  SharingRequestSchema,
  SharingResponseSchema,
  type SuggestChangeRequest,
  SuggestChangeRequestSchema,
  SuggestionCreatedResponseSchema,
  type SuggestionParams,
  SuggestionParamsSchema,
  SuggestionsResponseSchema,
} from './curation.schemas';

const SUGGESTION_LIMIT = { max: 30, windowInSeconds: 60 * 60 };

@Controller('v1/curation')
@UseGuards(AuthGuard)
export class CurationController {
  constructor(
    @Inject(SuggestChangeUseCase) private readonly suggestChange: SuggestChangeUseCase,
    @Inject(WithdrawSuggestionUseCase)
    private readonly withdrawSuggestion: WithdrawSuggestionUseCase,
    @Inject(ListMySuggestionsQuery) private readonly listMySuggestions: ListMySuggestionsQuery,
    @Inject(ListSuggestionsQuery) private readonly listSuggestions: ListSuggestionsQuery,
    @Inject(CountPendingSuggestionsQuery)
    private readonly countPendingSuggestions: CountPendingSuggestionsQuery,
    @Inject(AcceptSuggestionUseCase) private readonly acceptSuggestion: AcceptSuggestionUseCase,
    @Inject(RejectSuggestionUseCase) private readonly rejectSuggestion: RejectSuggestionUseCase,
    @Inject(ProposeBookUseCase) private readonly proposeBook: ProposeBookUseCase,
    @Inject(CheckSharingQuery) private readonly checkSharing: CheckSharingQuery,
  ) {}

  @Get('suggestions')
  @ApiTags('curation v1')
  @UseGuards(NotInDemoGuard)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The suggestions of the reader that still wait, for a book' })
  @ApiOkResponse({ schema: MySuggestionsResponseSchema.getSchema() as UnknownAny })
  mine(
    @CurrentUser() user: SessionUser,
    @Query(new SchemaValidationPipe(MySuggestionsRequestSchema)) { bookId }: MySuggestionsRequest,
  ): Promise<MySuggestionView[]> {
    return this.listMySuggestions.execute({ userId: user.id, bookId });
  }

  @Post('suggestions')
  @ApiTags('curation v1')
  @UseGuards(NotInDemoGuard)
  @LimitRequests({ name: 'suggestions', ...SUGGESTION_LIMIT })
  @ApiOperation({
    summary: 'Suggests a change to a common book or edition, replacing the one that waits',
  })
  @ApiBody({ schema: SuggestChangeRequestSchema.getSchema() as UnknownAny })
  @ApiCreatedResponse({ schema: SuggestionCreatedResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Not a book or edition of the common catalog' })
  @ApiConflictResponse({ description: 'Too many suggestions wait already' })
  @ApiUnprocessableEntityResponse({ description: 'It changes nothing, or leaves no title' })
  suggest(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(SuggestChangeRequestSchema)) request: SuggestChangeRequest,
  ): Promise<{ id: string }> {
    return this.suggestChange.execute({
      ...request,
      userId: user.id,
      ...(request.edition && {
        edition: { ...request.edition, language: request.edition.language || undefined },
      }),
    });
  }

  @Get('proposals/check')
  @ApiTags('curation v1')
  @UseGuards(NotInDemoGuard)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Whether a book the reader added by hand can be proposed for the common catalog',
  })
  @ApiOkResponse({ schema: SharingResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Not a book the reader added by hand' })
  sharing(
    @CurrentUser() user: SessionUser,
    @Query(new SchemaValidationPipe(SharingRequestSchema)) { bookId }: SharingRequest,
  ): Promise<SharingView> {
    return this.checkSharing.execute({ userId: user.id, bookId });
  }

  @Post('proposals')
  @ApiTags('curation v1')
  @UseGuards(NotInDemoGuard)
  @LimitRequests({ name: 'suggestions', ...SUGGESTION_LIMIT })
  @ApiOperation({
    summary: 'Proposes a book the reader added by hand for the common catalog',
  })
  @ApiBody({ schema: ProposeBookRequestSchema.getSchema() as UnknownAny })
  @ApiCreatedResponse({ schema: SuggestionCreatedResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Not a book the reader added by hand' })
  @ApiConflictResponse({
    description: 'The common catalog already has one of its editions, or too many wait',
  })
  propose(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(ProposeBookRequestSchema)) request: ProposeBookRequest,
  ): Promise<{ id: string }> {
    return this.proposeBook.execute({ ...request, userId: user.id });
  }

  @Delete('suggestions/:suggestionId')
  @ApiTags('curation v1')
  @UseGuards(NotInDemoGuard)
  @HttpCode(204)
  @ApiOperation({ summary: 'Withdraws a suggestion of the reader that still waits' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  withdraw(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(SuggestionParamsSchema)) { suggestionId }: SuggestionParams,
  ): Promise<void> {
    return this.withdrawSuggestion.execute({ userId: user.id, suggestionId });
  }

  @Get('review')
  @ApiTags('curation v1')
  @UseGuards(CuratorGuard)
  @Header('Cache-Control', 'no-store')
  @ApiForbiddenResponse({ description: 'Only for reviewers and administrators' })
  @ApiOperation({ summary: 'The suggestions that wait, the oldest first, with what is there now' })
  @ApiOkResponse({ schema: SuggestionsResponseSchema.getSchema() as UnknownAny })
  review(
    @Query(new SchemaValidationPipe(ReviewPageRequestSchema)) { page }: ReviewPageRequest,
  ): Promise<PageView<SuggestionView>> {
    return this.listSuggestions.execute({ page: page ? Number(page) : 1 });
  }

  @Get('review/pending')
  @ApiTags('curation v1')
  @UseGuards(CuratorGuard)
  @Header('Cache-Control', 'no-store')
  @ApiForbiddenResponse({ description: 'Only for reviewers and administrators' })
  @ApiOperation({ summary: 'How many suggestions wait' })
  @ApiOkResponse({ schema: PendingSuggestionsResponseSchema.getSchema() as UnknownAny })
  async pending(): Promise<{ count: number }> {
    return { count: await this.countPendingSuggestions.execute() };
  }

  @Post('review/:suggestionId/accept')
  @ApiTags('curation v1')
  @UseGuards(CuratorGuard)
  @HttpCode(204)
  @ApiForbiddenResponse({ description: 'Only for reviewers and administrators' })
  @ApiOperation({ summary: 'Applies a suggestion, as it came or as the reviewer left it' })
  @ApiBody({ schema: AcceptSuggestionRequestSchema.getSchema() as UnknownAny, required: false })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'The common catalog has one of the editions to share' })
  @ApiUnprocessableEntityResponse({ description: 'No title or no author left' })
  accept(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(SuggestionParamsSchema)) { suggestionId }: SuggestionParams,
    @Body(new SchemaValidationPipe(AcceptSuggestionRequestSchema)) request: AcceptSuggestionRequest,
  ): Promise<void> {
    return this.acceptSuggestion.execute({
      ...actorOf(user),
      suggestionId,
      ...(request.book && { book: request.book }),
      ...(request.edition && {
        edition: { ...request.edition, language: request.edition.language || undefined },
      }),
      ...(request.editions && {
        editions: request.editions.map(edition => ({
          ...edition,
          language: edition.language || undefined,
        })),
      }),
    });
  }

  @Post('review/:suggestionId/reject')
  @ApiTags('curation v1')
  @UseGuards(CuratorGuard)
  @HttpCode(204)
  @ApiForbiddenResponse({ description: 'Only for reviewers and administrators' })
  @ApiOperation({ summary: 'Turns a suggestion down, telling its author why if there is a reason' })
  @ApiBody({ schema: RejectSuggestionRequestSchema.getSchema() as UnknownAny, required: false })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  reject(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(SuggestionParamsSchema)) { suggestionId }: SuggestionParams,
    @Body(new SchemaValidationPipe(RejectSuggestionRequestSchema)) {
      reason,
    }: RejectSuggestionRequest,
  ): Promise<void> {
    return this.rejectSuggestion.execute({ ...actorOf(user), suggestionId, reason });
  }
}
