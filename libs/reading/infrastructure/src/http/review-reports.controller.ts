import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import {
  AuthGuard,
  CurrentUser,
  LimitRequests,
  NotInDemoGuard,
  type SessionUser,
} from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { ReportReviewUseCase } from '@owned/reading-application';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type ReviewReportParams,
  ReviewReportParamsSchema,
  type ReviewReportRequest,
  ReviewReportRequestSchema,
} from './reading.schemas';

export const REVIEW_REPORT_LIMIT = { max: 20, windowInSeconds: 3600 };

@ApiTags('reading v1')
@Controller('v1/reading/reviews')
@UseGuards(AuthGuard, NotInDemoGuard)
export class ReviewReportsController {
  constructor(@Inject(ReportReviewUseCase) private readonly reportReview: ReportReviewUseCase) {}

  @Post(':reviewId/reports')
  @HttpCode(HttpStatus.NO_CONTENT)
  @LimitRequests({ name: 'review-reports', ...REVIEW_REPORT_LIMIT })
  @ApiOperation({ summary: 'Tells the admins about a review, without telling its author who did' })
  @ApiBody({ schema: ReviewReportRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse({ description: 'Reported, or it already was by this reader' })
  @ApiNotFoundResponse({ description: 'No such review for this reader to see' })
  @ApiUnprocessableEntityResponse({ description: 'It is the review of the reader' })
  @ApiForbiddenResponse({ description: 'Not for demo accounts' })
  @ApiTooManyRequestsResponse({ description: 'Too many reports from the same place' })
  report(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(ReviewReportParamsSchema)) { reviewId }: ReviewReportParams,
    @Body(new SchemaValidationPipe(ReviewReportRequestSchema)) request: ReviewReportRequest,
  ): Promise<void> {
    return this.reportReview.execute({ ...request, reporterId: user.id, reviewId });
  }
}
