import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Put,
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
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AuthGuard, CurrentUser, NotInDemoGuard, type SessionUser } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import {
  type BookReaders,
  type BookReviewsView,
  GetBookReadersQuery,
  GetBookReviewsQuery,
  GetReadingStatsQuery,
  ListReadingsQuery,
  RateBookUseCase,
  type ReadingHistoryView,
  type ReadingStatsView,
  RemoveRatingUseCase,
  RemoveReadingUseCase,
  RemoveReviewUseCase,
  type ReviewView,
  SaveReadingUseCase,
  WriteReviewUseCase,
} from '@owned/reading-application';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type BookParams,
  BookParamsSchema,
  BookReadersResponseSchema,
  BookReviewsResponseSchema,
  type RatingRequest,
  RatingRequestSchema,
  ReadingHistoriesResponseSchema,
  ReadingHistoryResponseSchema,
  type ReadingParams,
  ReadingParamsSchema,
  type ReadingRequest,
  ReadingRequestSchema,
  ReadingStatsResponseSchema,
  type ReviewRequest,
  ReviewRequestSchema,
  ReviewResponseSchema,
} from './reading.schemas';

@ApiTags('reading v1')
@Controller('v1/reading/books')
@UseGuards(AuthGuard)
export class ReadingController {
  constructor(
    @Inject(ListReadingsQuery)
    private readonly listReadings: ListReadingsQuery,
    @Inject(GetReadingStatsQuery)
    private readonly getReadingStats: GetReadingStatsQuery,
    @Inject(SaveReadingUseCase)
    private readonly saveReading: SaveReadingUseCase,
    @Inject(RemoveReadingUseCase)
    private readonly removeReading: RemoveReadingUseCase,
    @Inject(RateBookUseCase)
    private readonly rateBook: RateBookUseCase,
    @Inject(RemoveRatingUseCase)
    private readonly removeRating: RemoveRatingUseCase,
    @Inject(GetBookReadersQuery)
    private readonly getBookReaders: GetBookReadersQuery,
    @Inject(GetBookReviewsQuery)
    private readonly getBookReviews: GetBookReviewsQuery,
    @Inject(WriteReviewUseCase)
    private readonly writeReview: WriteReviewUseCase,
    @Inject(RemoveReviewUseCase)
    private readonly removeReview: RemoveReviewUseCase,
  ) {}

  @Get(':bookId/readers')
  @ApiOperation({
    summary: 'Names the readers with a public profile who read or are reading a book',
  })
  @ApiParam({ name: 'bookId' })
  @ApiOkResponse({ schema: BookReadersResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog lacks that book' })
  readers(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { bookId }: BookParams,
  ): Promise<BookReaders> {
    return this.getBookReaders.execute({ viewerId: user.id, bookId });
  }

  @Get(':bookId/reviews')
  @ApiOperation({ summary: 'Lists the reviews of a book, and the one of the user' })
  @ApiParam({ name: 'bookId' })
  @ApiOkResponse({ schema: BookReviewsResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog lacks that book' })
  reviews(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { bookId }: BookParams,
  ): Promise<BookReviewsView> {
    return this.getBookReviews.execute({ viewerId: user.id, bookId });
  }

  @UseGuards(NotInDemoGuard)
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  @Put(':bookId/review')
  @ApiOperation({ summary: 'Writes the review of a book the user has read, or changes it' })
  @ApiParam({ name: 'bookId' })
  @ApiBody({ schema: ReviewRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: ReviewResponseSchema.getSchema() as UnknownAny })
  @ApiConflictResponse({ description: 'The user does not own the book' })
  @ApiUnprocessableEntityResponse({ description: 'Not read yet, or the text is empty or too long' })
  review(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { bookId }: BookParams,
    @Body(new SchemaValidationPipe(ReviewRequestSchema)) review: ReviewRequest,
  ): Promise<ReviewView> {
    return this.writeReview.execute({ ...review, userId: user.id, bookId });
  }

  @Delete(':bookId/review')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Removes the review of a book' })
  @ApiParam({ name: 'bookId' })
  @ApiNoContentResponse({ description: 'It is no longer there, if it ever was' })
  unreview(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { bookId }: BookParams,
  ): Promise<void> {
    return this.removeReview.execute({ userId: user.id, bookId });
  }

  @Get()
  @ApiOperation({ summary: 'Lists the readings and ratings of the books that the user owns' })
  @ApiOkResponse({ schema: ReadingHistoriesResponseSchema.getSchema() as UnknownAny })
  list(@CurrentUser() user: SessionUser): Promise<ReadingHistoryView[]> {
    return this.listReadings.execute({ userId: user.id });
  }

  @Get(':bookId/stats')
  @ApiOperation({ summary: 'Tells what all the readers think of a book, without naming them' })
  @ApiParam({ name: 'bookId' })
  @ApiOkResponse({ schema: ReadingStatsResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog lacks that book' })
  getStats(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { bookId }: BookParams,
  ): Promise<ReadingStatsView> {
    return this.getReadingStats.execute({ userId: user.id, bookId });
  }

  @Put(':bookId/readings/:id')
  @ApiOperation({ summary: 'Adds a reading of an owned book, or changes it' })
  @ApiParam({ name: 'bookId' })
  @ApiParam({ name: 'id', description: 'Chosen by whoever adds it' })
  @ApiBody({ schema: ReadingRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: ReadingHistoryResponseSchema.getSchema() as UnknownAny })
  @ApiConflictResponse({ description: 'The user does not own the book' })
  @ApiUnprocessableEntityResponse({
    description: 'The dates are impossible, or there is another reading in progress',
  })
  save(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReadingParamsSchema)) { bookId, id }: ReadingParams,
    @Body(new SchemaValidationPipe(ReadingRequestSchema)) reading: ReadingRequest,
  ): Promise<ReadingHistoryView> {
    return this.saveReading.execute({ ...reading, userId: user.id, bookId, id });
  }

  @Delete(':bookId/readings/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Removes a reading, along with the rating when no finished one is left',
  })
  @ApiParam({ name: 'bookId' })
  @ApiParam({ name: 'id' })
  @ApiNoContentResponse({ description: 'It is no longer there, if it ever was' })
  remove(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReadingParamsSchema)) { bookId, id }: ReadingParams,
  ): Promise<void> {
    return this.removeReading.execute({ userId: user.id, bookId, id });
  }

  @Put(':bookId/rating')
  @ApiOperation({ summary: 'Rates an owned book, whatever its edition' })
  @ApiParam({ name: 'bookId' })
  @ApiBody({ schema: RatingRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: ReadingHistoryResponseSchema.getSchema() as UnknownAny })
  @ApiConflictResponse({ description: 'The user does not own the book' })
  @ApiUnprocessableEntityResponse({ description: 'The user has not read it yet' })
  rate(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { bookId }: BookParams,
    @Body(new SchemaValidationPipe(RatingRequestSchema)) { rating }: RatingRequest,
  ): Promise<ReadingHistoryView> {
    return this.rateBook.execute({ userId: user.id, bookId, rating });
  }

  @Delete(':bookId/rating')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Removes the rating of a book' })
  @ApiParam({ name: 'bookId' })
  @ApiNoContentResponse({ description: 'It is no longer there, if it ever was' })
  unrate(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { bookId }: BookParams,
  ): Promise<void> {
    return this.removeRating.execute({ userId: user.id, bookId });
  }
}
