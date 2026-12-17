import { Controller, Get, Inject, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AuthGuard } from '@owned/auth';
import {
  type BookMatch,
  type BookView,
  type EditionOption,
  type EditionView,
  FindBookUseCase,
  FindEditionUseCase,
  ListEditionsUseCase,
  SearchBooksQuery,
} from '@owned/catalog-application';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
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
  ) {}

  @Get('editions/:isbn')
  @ApiOperation({ summary: 'Finds an edition by its ISBN' })
  @ApiParam({ name: 'isbn', example: '9788466356961' })
  @ApiOkResponse({ schema: EditionResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'Nobody knows this ISBN: add the book by hand' })
  @ApiUnprocessableEntityResponse({ description: 'It is not an ISBN' })
  find(@Param('isbn') isbn: string): Promise<EditionView> {
    return this.findEdition.execute({ isbn });
  }

  @Get('books')
  @ApiOperation({ summary: 'Searches books by title or author' })
  @ApiQuery({ name: 'text', example: 'el mesías de dune' })
  @ApiQuery({ name: 'language', example: 'es' })
  @ApiOkResponse({ schema: BookMatchesResponseSchema.getSchema() as UnknownAny })
  search(
    @Query(new SchemaValidationPipe(SearchBooksRequestSchema))
    { text, language }: SearchBooksRequest,
  ): Promise<BookMatch[]> {
    return this.searchBooks.execute({ text, language });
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

  @Get('books/:id/editions')
  @ApiOperation({ summary: 'Lists the editions of a book, first those in a language' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'language', example: 'es' })
  @ApiOkResponse({ schema: EditionOptionsResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog does not have that book' })
  findEditions(
    @Param(new SchemaValidationPipe(BookParamsSchema)) { id }: BookParams,
    @Query(new SchemaValidationPipe(ListEditionsRequestSchema)) { language }: ListEditionsRequest,
  ): Promise<EditionOption[]> {
    return this.listEditions.execute({ bookId: id, language });
  }
}
