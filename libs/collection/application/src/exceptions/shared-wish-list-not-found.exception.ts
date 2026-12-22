import { NotFoundException } from '@owned/domain-driven-design-application';

export class SharedWishListNotFoundException extends NotFoundException {
  constructor() {
    super('Shared wish list', 'the link is not shared, or no longer');
  }
}
