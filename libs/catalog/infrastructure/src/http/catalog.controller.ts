import { Body, Controller, Get, Inject, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AuthGuard, CurrentUser, canInCatalog, type SessionUser } from '@owned/auth';
import {
  AddManualBookUseCase,
  type BookResult,
  type BookView,
  type EditionOption,
  type EditionView,
  FindBookUseCase,
  FindEditionUseCase,
  GetBookQuery,
  ListEditionsUseCase,
  SearchBooksQuery,
} from '@owned/catalog-application';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import { type AddManualBookRequest, AddManualBookRequestSchema } from './add-manual-book.request';
import {
  AddedBookResponseSchema,
  BookMatchesResponseSchema,
  BookResponseSchema,
  EditionOptionsResponseSchema,
  EditionResponseSchema,
} from './catalog.responses';
import {
  type BookParams,
  BookParamsSchema,
  type ListEditionsRequest,
  ListEditionsRequestSchema,
} from './list-editions.request';
import { type SearchBooksRequest, SearchBooksRequestSchema } from './search-books.request';

@ApiTags('catalog v1')
@Controller('v1/catalog')
@UseGuards(AuthGuard)
@ApiServiceUnavailableResponse({ description: 'The provider of metadata is failing: try later' })
export class CatalogController {
  constructor(
    @Inject(FindEditionUseCase)
    private readonly findEdition: FindEditionUseCase,
    @Inject(FindBookUseCase)
    private readonly findBook: FindBookUseCase,
    @Inject(ListEditionsUseCase)
    private readonly listEditions: ListEditionsUseCase,
    @Inject(SearchBooksQuery)
    private readonly searchBooks: SearchBooksQuery,
    @Inject(GetBookQuery)
    private readonly getBook: GetBookQuery,
    @Inject(AddManualBookUseCase)
    private readonly addManualBook: AddManualBookUseCase,
  ) {}

  @Get('editions/:isbn')
  @ApiOperation({ summary: 'Finds an edition by its ISBN' })
  @ApiParam({ name: 'isbn', example: '9788466356961' })
  @ApiOkResponse({ schema: EditionResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Nobody knows this ISBN: add the book by hand' })
  @ApiUnprocessableEntityResponse({ description: 'It is not an ISBN' })
  find(@CurrentUser() user: SessionUser, @Param('isbn') isbn: string): Promise<EditionView> {
    return this.findEdition.execute({ isbn, userId: user.id });
  }

  @Get('books')
  @ApiOperation({ summary: 'Searches books by title or author' })
  @ApiQuery({ name: 'text', example: 'el mesías de dune' })
  @ApiQuery({ name: 'language', example: 'es' })
  @ApiOkResponse({ schema: BookMatchesResponseSchema.getSchema() as UnknownAny })
  search(
    @CurrentUser() user: SessionUser,
    @Query(new SchemaValidationPipe(SearchBooksRequestSchema))
    { text, language }: SearchBooksRequest,
  ): Promise<BookResult[]> {
    return this.searchBooks.execute({ text, language, userId: user.id });
  }

  @Post('books')
  @ApiOperation({
    summary: 'Adds a book by hand: for its reader only, or for everybody when an admin adds it',
  })
  @ApiBody({ schema: AddManualBookRequestSchema.getSchema() as UnknownAny })
  @ApiCreatedResponse({ schema: AddedBookResponseSchema.getSchema() as UnknownAny })
  @ApiConflictResponse({ description: 'The catalog already knows that ISBN' })
  @ApiUnprocessableEntityResponse({ description: 'It is not an ISBN' })
  add(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(AddManualBookRequestSchema)) book: AddManualBookRequest,
  ): Promise<{ id: string }> {
    return this.addManualBook.execute({
      ...book,
      userId: user.id,
      isShared: canInCatalog(user, 'share'),
    });
  }

  @Get('books/by-source/:provider/:bookId')
  @ApiOperation({ summary: 'Finds a book by its id in the provider it comes from' })
  @ApiParam({ name: 'provider', example: 'open-library' })
  @ApiParam({ name: 'bookId', example: 'OL893461W' })
  @ApiOkResponse({ schema: BookResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The provider does not have it' })
  findBySource(
    @Param('provider') provider: string,
    @Param('bookId') bookId: string,
  ): Promise<BookView> {
    return this.findBook.execute({ provider, bookId });
  }

  @Get('books/:id')
  @ApiOperation({ summary: 'Finds a book by its id in the catalog' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ schema: BookResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog does not have that book' })
  findById(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { id }: BookParams,
  ): Promise<BookView> {
    return this.getBook.execute({ id, userId: user.id });
  }

  @Get('books/:id/editions')
  @ApiOperation({ summary: 'Lists the editions of a book, first those in a language' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'language', example: 'es' })
  @ApiOkResponse({ schema: EditionOptionsResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog does not have that book' })
  findEditions(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(BookParamsSchema)) { id }: BookParams,
    @Query(new SchemaValidationPipe(ListEditionsRequestSchema)) { language }: ListEditionsRequest,
  ): Promise<EditionOption[]> {
    return this.listEditions.execute({ bookId: id, language, userId: user.id });
  }
}
