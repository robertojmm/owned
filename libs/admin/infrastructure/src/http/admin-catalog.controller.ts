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
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import {
  type CatalogBookDetailView,
  type CatalogBookView,
  ChooseCoverUseCase,
  CorrectBookUseCase,
  CorrectEditionUseCase,
  type CoverChoicesView,
  GetCatalogBookQuery,
  ListCoverChoicesQuery,
  MergeBooksUseCase,
  type MergeOutcome,
  type PageView,
  RefreshBookUseCase,
  type RefreshedBook,
  RestoreCoverUseCase,
  SearchCatalogQuery,
} from '@owned/admin-application';
import { AuthGuard, CuratorGuard, CurrentUser, type SessionUser } from '@owned/auth';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import { actorOf } from './actor-of';
import {
  type CatalogBookParams,
  CatalogBookParamsSchema,
  CatalogBookResponseSchema,
  CatalogBooksResponseSchema,
  type CatalogEditionParams,
  CatalogEditionParamsSchema,
  type CatalogSearchRequest,
  CatalogSearchRequestSchema,
  type ChooseCoverRequest,
  ChooseCoverRequestSchema,
  type CorrectBookRequest,
  CorrectBookRequestSchema,
  type CorrectEditionRequest,
  CorrectEditionRequestSchema,
  CoverChoicesResponseSchema,
  type MergeBooksRequest,
  MergeBooksRequestSchema,
  MergeOutcomeResponseSchema,
  RefreshedBookResponseSchema,
} from './admin.schemas';

@ApiTags('admin v1')
@Controller('v1/admin')
@UseGuards(AuthGuard, CuratorGuard)
@ApiForbiddenResponse({ description: 'Only for reviewers and administrators' })
export class AdminCatalogController {
  constructor(
    @Inject(SearchCatalogQuery) private readonly searchCatalog: SearchCatalogQuery,
    @Inject(GetCatalogBookQuery) private readonly getCatalogBook: GetCatalogBookQuery,
    @Inject(CorrectBookUseCase) private readonly correctBook: CorrectBookUseCase,
    @Inject(CorrectEditionUseCase) private readonly correctEdition: CorrectEditionUseCase,
    @Inject(MergeBooksUseCase) private readonly mergeBooks: MergeBooksUseCase,
    @Inject(RefreshBookUseCase) private readonly refreshBook: RefreshBookUseCase,
    @Inject(ListCoverChoicesQuery) private readonly listCoverChoices: ListCoverChoicesQuery,
    @Inject(ChooseCoverUseCase) private readonly chooseCover: ChooseCoverUseCase,
    @Inject(RestoreCoverUseCase) private readonly restoreCover: RestoreCoverUseCase,
  ) {}

  @Get('catalog')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Searches the common catalog by title or author' })
  @ApiOkResponse({ schema: CatalogBooksResponseSchema.getSchema() as UnknownAny })
  search(
    @Query(new SchemaValidationPipe(CatalogSearchRequestSchema))
    { q, cover, page }: CatalogSearchRequest,
  ): Promise<PageView<CatalogBookView>> {
    return this.searchCatalog.execute({ search: q, cover, page: page ? Number(page) : 1 });
  }

  @Get('catalog/:bookId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'A common book with its editions and how many readers have it' })
  @ApiOkResponse({ schema: CatalogBookResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Not a book of the common catalog' })
  find(
    @Param(new SchemaValidationPipe(CatalogBookParamsSchema)) { bookId }: CatalogBookParams,
  ): Promise<CatalogBookDetailView> {
    return this.getCatalogBook.execute({ bookId });
  }

  @Put('catalog/:bookId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Corrects the title and authors of a common book' })
  @ApiBody({ schema: CorrectBookRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'Not a book of the common catalog' })
  @ApiUnprocessableEntityResponse({ description: 'No title or no author left' })
  correct(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(CatalogBookParamsSchema)) { bookId }: CatalogBookParams,
    @Body(new SchemaValidationPipe(CorrectBookRequestSchema)) request: CorrectBookRequest,
  ): Promise<void> {
    return this.correctBook.execute({ ...actorOf(user), ...request, bookId });
  }

  @Put('editions/:isbn')
  @HttpCode(204)
  @ApiOperation({ summary: 'Corrects an edition of the common catalog' })
  @ApiBody({ schema: CorrectEditionRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'Not an edition of the common catalog' })
  @ApiUnprocessableEntityResponse({ description: 'No title left' })
  correctEditionOf(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(CatalogEditionParamsSchema)) { isbn }: CatalogEditionParams,
    @Body(new SchemaValidationPipe(CorrectEditionRequestSchema)) request: CorrectEditionRequest,
  ): Promise<void> {
    return this.correctEdition.execute({
      ...actorOf(user),
      ...request,
      language: request.language || undefined,
      isbn,
    });
  }

  @Get('editions/:isbn/covers')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary:
      'The own covers of the other editions of its book, listing them first if not done lately',
  })
  @ApiOkResponse({ schema: CoverChoicesResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Not an edition of the common catalog' })
  coversFor(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(CatalogEditionParamsSchema)) { isbn }: CatalogEditionParams,
  ): Promise<CoverChoicesView> {
    return this.listCoverChoices.execute({ isbn, adminId: user.id });
  }

  @Put('editions/:isbn/cover')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Gives an edition the cover of another one, which the automatic covers never replace',
  })
  @ApiBody({ schema: ChooseCoverRequestSchema.getSchema() as UnknownAny })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'Not an edition of the common catalog' })
  @ApiUnprocessableEntityResponse({ description: 'That edition has no own cover to lend' })
  choose(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(CatalogEditionParamsSchema)) { isbn }: CatalogEditionParams,
    @Body(new SchemaValidationPipe(ChooseCoverRequestSchema)) { lenderIsbn }: ChooseCoverRequest,
  ): Promise<void> {
    return this.chooseCover.execute({ ...actorOf(user), isbn, lenderIsbn });
  }

  @Delete('editions/:isbn/cover')
  @HttpCode(204)
  @ApiOperation({ summary: 'Gives an edition back the cover it had before one was chosen' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'Not an edition of the common catalog' })
  restore(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(CatalogEditionParamsSchema)) { isbn }: CatalogEditionParams,
  ): Promise<void> {
    return this.restoreCover.execute({ ...actorOf(user), isbn });
  }

  @Post('catalog/:bookId/refresh')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Asks Open Library and Wikipedia again about a common book; its editions follow when next opened',
  })
  @ApiOkResponse({ schema: RefreshedBookResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({
    description: 'Not a book of the common catalog that came from Open Library',
  })
  @ApiServiceUnavailableResponse({ description: 'Open Library did not answer: nothing changed' })
  refresh(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(CatalogBookParamsSchema)) { bookId }: CatalogBookParams,
  ): Promise<RefreshedBook> {
    return this.refreshBook.execute({ ...actorOf(user), bookId });
  }

  @Post('catalog/:bookId/merge')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Merges a duplicate into this book: its editions, readers and reviews move here',
  })
  @ApiBody({ schema: MergeBooksRequestSchema.getSchema() as UnknownAny })
  @ApiOkResponse({ schema: MergeOutcomeResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'One of them is not a book of the common catalog' })
  @ApiUnprocessableEntityResponse({ description: 'A book cannot be merged into itself' })
  merge(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(CatalogBookParamsSchema)) { bookId }: CatalogBookParams,
    @Body(new SchemaValidationPipe(MergeBooksRequestSchema)) { goneBookId }: MergeBooksRequest,
  ): Promise<MergeOutcome> {
    return this.mergeBooks.execute({ ...actorOf(user), keptBookId: bookId, goneBookId });
  }
}
