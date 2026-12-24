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
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import {
  BanReaderUseCase,
  CloseReaderSessionsUseCase,
  CountPendingReportsQuery,
  DismissReportsUseCase,
  GetOverviewQuery,
  ListReadersQuery,
  ListReportedReviewsQuery,
  ListReviewsQuery,
  type OverviewView,
  type PageView,
  type ReaderView,
  RemoveReaderUseCase,
  type ReportedReviewView,
  type ReviewView,
  SetReviewerUseCase,
  TakeDownReviewUseCase,
  UnbanReaderUseCase,
} from '@owned/admin-application';
import { AdminGuard, AuthGuard, CurrentUser, type SessionUser } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import { actorOf } from './actor-of';
import {
  OverviewResponseSchema,
  type PageRequestQuery,
  PageRequestSchema,
  PendingReportsResponseSchema,
  type ReaderParams,
  ReaderParamsSchema,
  type ReadersRequest,
  ReadersRequestSchema,
  ReadersResponseSchema,
  type ReasonRequest,
  ReasonRequestSchema,
  type RemoveReaderRequest,
  RemoveReaderRequestSchema,
  type ReportedReviewParams,
  ReportedReviewParamsSchema,
  ReportedReviewsResponseSchema,
  type ReviewParams,
  ReviewParamsSchema,
  ReviewsResponseSchema,
  type TakeDownRequest,
  TakeDownRequestSchema,
} from './admin.schemas';

@ApiTags('admin v1')
@Controller('v1/admin')
@UseGuards(AuthGuard, AdminGuard)
@ApiForbiddenResponse({ description: 'Only for administrators' })
export class AdminController {
  constructor(
    @Inject(GetOverviewQuery) private readonly getOverview: GetOverviewQuery,
    @Inject(ListReadersQuery) private readonly listReaders: ListReadersQuery,
    @Inject(ListReviewsQuery) private readonly listReviews: ListReviewsQuery,
    @Inject(BanReaderUseCase) private readonly banReader: BanReaderUseCase,
    @Inject(UnbanReaderUseCase) private readonly unbanReader: UnbanReaderUseCase,
    @Inject(SetReviewerUseCase) private readonly setReviewer: SetReviewerUseCase,
    @Inject(CloseReaderSessionsUseCase)
    private readonly closeReaderSessions: CloseReaderSessionsUseCase,
    @Inject(RemoveReaderUseCase) private readonly removeReader: RemoveReaderUseCase,
    @Inject(TakeDownReviewUseCase) private readonly takeDownReview: TakeDownReviewUseCase,
    @Inject(ListReportedReviewsQuery)
    private readonly listReportedReviews: ListReportedReviewsQuery,
    @Inject(CountPendingReportsQuery)
    private readonly countPendingReports: CountPendingReportsQuery,
    @Inject(DismissReportsUseCase) private readonly dismissReports: DismissReportsUseCase,
  ) {}

  @Get('reports')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Reviews with pending reports, the latest reported first' })
  @ApiOkResponse({ schema: ReportedReviewsResponseSchema.getSchema() as UnknownAny })
  reports(
    @Query(new SchemaValidationPipe(PageRequestSchema)) { page }: PageRequestQuery,
  ): Promise<PageView<ReportedReviewView>> {
    return this.listReportedReviews.execute({ page: page ? Number(page) : 1 });
  }

  @Get('reports/pending')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'How many reviews wait for an admin to look at their reports' })
  @ApiOkResponse({ schema: PendingReportsResponseSchema.getSchema() as UnknownAny })
  pendingReports(): Promise<{ count: number }> {
    return this.countPendingReports.execute();
  }

  @Delete('reports/:reviewId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Keeps a reported review and closes its pending reports' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'The review has no pending reports' })
  dismiss(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReportedReviewParamsSchema)) { reviewId }: ReportedReviewParams,
  ): Promise<void> {
    return this.dismissReports.execute({ ...actorOf(user), reviewId });
  }

  @Get('overview')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Figures of Owned?, never what anyone keeps in their library' })
  @ApiOkResponse({ schema: OverviewResponseSchema.getSchema() as UnknownAny })
  overview(): Promise<OverviewView> {
    return this.getOverview.execute();
  }

  @Get('readers')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Readers, newest first, without demo accounts' })
  @ApiOkResponse({ schema: ReadersResponseSchema.getSchema() as UnknownAny })
  readers(
    @Query(new SchemaValidationPipe(ReadersRequestSchema)) { q, page }: ReadersRequest,
  ): Promise<PageView<ReaderView>> {
    return this.listReaders.execute({ search: q, page: page ? Number(page) : 1 });
  }

  @Post('readers/:userId/ban')
  @HttpCode(204)
  @ApiOperation({ summary: 'Bans a reader with no end date and closes their sessions' })
  @ApiBody({ schema: ReasonRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Administrators cannot be banned' })
  ban(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { userId }: ReaderParams,
    @Body(new SchemaValidationPipe(ReasonRequestSchema)) { reason }: ReasonRequest,
  ): Promise<void> {
    return this.banReader.execute({ ...actorOf(user), userId, reason });
  }

  @Delete('readers/:userId/ban')
  @HttpCode(204)
  @ApiOperation({ summary: 'Lets a banned reader sign in again' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  unban(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { userId }: ReaderParams,
  ): Promise<void> {
    return this.unbanReader.execute({ ...actorOf(user), userId });
  }

  @Put('readers/:userId/reviewer')
  @HttpCode(204)
  @ApiOperation({ summary: 'Makes a reader a reviewer of the catalog' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Administrators are managed elsewhere' })
  @ApiUnprocessableEntityResponse({ description: 'A demo cannot be a reviewer' })
  makeReviewer(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { userId }: ReaderParams,
  ): Promise<void> {
    return this.setReviewer.execute({ ...actorOf(user), userId, isReviewer: true });
  }

  @Delete('readers/:userId/reviewer')
  @HttpCode(204)
  @ApiOperation({ summary: 'Takes the reviewer role back and signs them out' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  unmakeReviewer(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { userId }: ReaderParams,
  ): Promise<void> {
    return this.setReviewer.execute({ ...actorOf(user), userId, isReviewer: false });
  }

  @Delete('readers/:userId/sessions')
  @HttpCode(204)
  @ApiOperation({ summary: 'Signs a reader out of every device' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  closeSessions(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { userId }: ReaderParams,
  ): Promise<void> {
    return this.closeReaderSessions.execute({ ...actorOf(user), userId });
  }

  @Delete('readers/:userId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Deletes a reader and everything they keep, for good' })
  @ApiBody({ schema: RemoveReaderRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Administrators cannot be deleted' })
  @ApiUnprocessableEntityResponse({ description: 'The username typed does not match' })
  remove(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReaderParamsSchema)) { userId }: ReaderParams,
    @Body(new SchemaValidationPipe(RemoveReaderRequestSchema))
    { username, reason }: RemoveReaderRequest,
  ): Promise<void> {
    return this.removeReader.execute({ ...actorOf(user), userId, confirmation: username, reason });
  }

  @Get('reviews')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The latest reviews of every reader' })
  @ApiOkResponse({ schema: ReviewsResponseSchema.getSchema() as UnknownAny })
  reviews(
    @Query(new SchemaValidationPipe(PageRequestSchema)) { page }: PageRequestQuery,
  ): Promise<PageView<ReviewView>> {
    return this.listReviews.execute({ page: page ? Number(page) : 1 });
  }

  @Delete('reviews/:userId/:bookId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Takes down a review' })
  @ApiBody({ schema: TakeDownRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  takeDown(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReviewParamsSchema)) { userId, bookId }: ReviewParams,
    @Body(new SchemaValidationPipe(TakeDownRequestSchema)) { rule, reason }: TakeDownRequest,
  ): Promise<void> {
    return this.takeDownReview.execute({ ...actorOf(user), userId, bookId, rule, reason });
  }
}
