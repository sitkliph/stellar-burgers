import type { TIngredient } from '@utils-types';

export const bunData = {
  _id: 'bun-1',
  name: 'Булка',
  type: 'bun',
  proteins: 10,
  fat: 5,
  carbohydrates: 30,
  calories: 205,
  price: 100,
  image: '/bun.png',
  image_large: '/bun-large.png',
  image_mobile: '/bun-mobile.png',
};

export const ingredientData = {
  _id: 'ingredient-1',
  name: 'Говяжий метеорит (отбивная)',
  type: 'main',
  proteins: 100,
  fat: 15,
  carbohydrates: 320,
  calories: 2105,
  price: 1000,
  image: '/ingredient.png',
  image_large: '/ingredient-large.png',
  image_mobile: '/ingredient-mobile.png',
};

export const ingredientsData: TIngredient[] = [bunData, ingredientData];
