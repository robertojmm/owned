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
  type EditionView,
  FindEditionUseCase,
  SearchBooksQuery,
} from '@owned/catalog-application';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import { BookMatchesResponseSchema, EditionResponseSchema } from './catalog.responses';
import { type SearchBooksRequest, SearchBooksRequestSchema } from './search-books.request';

@ApiTags('catalog v1')
@Controller('v1/catalog')
@UseGuards(AuthGuard)
@ApiServiceUnavailableResponse({ description: 'The provider of metadata is failing: try later' })
export class CatalogController {
  constructor(
    @Inject(FindEditionUseCase)
    private readonly findEdition: FindEditionUseCase,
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
}
