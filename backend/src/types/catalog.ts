export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  liquidColor: string;
  spiceLevel: number;
  accent: string;
  ingredients: string[];
  featured: boolean;
  isActive: boolean;
};

export type Ingredient = {
  id: string;
  slug: string;
  name: string;
  description: string;
  benefits?: string[];
  additionalPrice: number;
  imageUrl: string;
  accent: string;
  isActive: boolean;
};

export type Review = {
  id: string;
  userId?: string;
  userName: string;
  rating: number;
  content: string;
  recipeName: string;
  isVerified: boolean;
  createdAt: string;
};
