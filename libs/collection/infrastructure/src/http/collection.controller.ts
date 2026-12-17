import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AuthGuard, CurrentUser, type SessionUser } from '@owned/auth';
import {
  AddOwnedBookUseCase,
  AddWantedBookUseCase,
  CheckBookQuery,
  type CheckView,
  ListPendingBooksQuery,
  type PendingBooksView,
  RemoveOwnedBookUseCase,
  RemoveWantedBookUseCase,
} from '@owned/collection-application';
import type { UnknownAny } from '@owned/custom-types';
import { SchemaValidationPipe } from '@owned/schema-validation-pipe';

import {
  type BookRequest,
  BookRequestSchema,
  CheckResponseSchema,
  type EntryParams,
  EntryParamsSchema,
  EntryResponseSchema,
  PendingBooksResponseSchema,
} from './collection.schemas';

@ApiTags('collection v1')
@Controller('v1/collection')
@UseGuards(AuthGuard)
export class CollectionController {
  constructor(
    @Inject(CheckBookQuery)
    private readonly checkBook: CheckBookQuery,
    @Inject(AddOwnedBookUseCase)
    private readonly addOwnedBook: AddOwnedBookUseCase,
    @Inject(AddWantedBookUseCase)
    private readonly addWantedBook: AddWantedBookUseCase,
    @Inject(RemoveOwnedBookUseCase)
    private readonly removeOwnedBook: RemoveOwnedBookUseCase,
    @Inject(RemoveWantedBookUseCase)
    private readonly removeWantedBook: RemoveWantedBookUseCase,
    @Inject(ListPendingBooksQuery)
    private readonly listPendingBooks: ListPendingBooksQuery,
  ) {}

  @Get('check')
  @ApiOperation({ summary: 'Tells whether the user owns or wants a book' })
  @ApiQuery({ name: 'bookId', required: false })
  @ApiQuery({ name: 'isbn', required: false, example: '9788466356961' })
  @ApiOkResponse({ schema: CheckResponseSchema.getSchema() as UnknownAny })
  @ApiUnprocessableEntityResponse({ description: 'It is not an ISBN' })
  check(
    @CurrentUser() user: SessionUser,
    @Query(new SchemaValidationPipe(BookRequestSchema)) { bookId, isbn }: BookRequest,
  ): Promise<CheckView> {
    return this.checkBook.execute({ userId: user.id, bookId, isbn });
  }

  @Get('pending-books')
  @ApiOperation({ summary: 'Lists the books kept with just their ISBN, not identified yet' })
  @ApiOkResponse({ schema: PendingBooksResponseSchema.getSchema() as UnknownAny })
  findPending(@CurrentUser() user: SessionUser): Promise<PendingBooksView> {
    return this.listPendingBooks.execute({ userId: user.id });
  }

  @Post('owned-books')
  @ApiOperation({
    summary: 'Adds a book to the collection, or the edition it lacked, and removes its wishes',
  })
  @ApiBody({ schema: BookRequestSchema.getSchema() as UnknownAny })
  @ApiCreatedResponse({ schema: EntryResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog lacks that book, or that edition of it' })
  @ApiConflictResponse({ description: 'It is already owned, in a known edition' })
  addOwned(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(BookRequestSchema)) { bookId, isbn }: BookRequest,
  ): Promise<{ id: string }> {
    return this.addOwnedBook.execute({ userId: user.id, bookId, isbn });
  }

  @Delete('owned-books/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Removes a book from the collection' })
  @ApiParam({ name: 'id' })
  @ApiNoContentResponse({ description: 'It is no longer there, if it ever was' })
  removeOwned(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(EntryParamsSchema)) { id }: EntryParams,
  ): Promise<void> {
    return this.removeOwnedBook.execute({ userId: user.id, id });
  }

  @Post('wanted-books')
  @ApiOperation({ summary: 'Adds a book to the wish list, in any edition or in a given one' })
  @ApiBody({ schema: BookRequestSchema.getSchema() as UnknownAny })
  @ApiCreatedResponse({ schema: EntryResponseSchema.getSchema() as UnknownAny })
  @ApiNotFoundResponse({ description: 'The catalog lacks that book, or that edition of it' })
  @ApiConflictResponse({ description: 'The user already owns it' })
  addWanted(
    @CurrentUser() user: SessionUser,
    @Body(new SchemaValidationPipe(BookRequestSchema)) { bookId, isbn }: BookRequest,
  ): Promise<{ id: string }> {
    return this.addWantedBook.execute({ userId: user.id, bookId, isbn });
  }

  @Delete('wanted-books/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Removes a book from the wish list' })
  @ApiParam({ name: 'id' })
  @ApiNoContentResponse({ description: 'It is no longer there, if it ever was' })
  removeWanted(
    @CurrentUser() user: SessionUser,
    @Param(new SchemaValidationPipe(EntryParamsSchema)) { id }: EntryParams,
  ): Promise<void> {
    return this.removeWantedBook.execute({ userId: user.id, id });
  }
}
