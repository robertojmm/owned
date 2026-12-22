export interface WishListShare {
  token?: string;
}

export interface SharedWish {
  title?: string;
  originalTitle?: string;
  authors: string[];
  coverUrl?: string;
  editions: { isbn?: string; publisher?: string; publishedYear?: number }[];
}

export interface SharedWishList {
  ownerName: string;
  wishes: SharedWish[];
}
